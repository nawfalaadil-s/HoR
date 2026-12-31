# Developer: Nawfal Aadil S (Co-Founder)
"""Supabase REST, GoTrue Auth Admin, and local User bridge service."""

from __future__ import annotations

import json
import logging
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import uuid
from typing import Any, Optional

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.cache import cache
from app.core.config import settings
from app.models.user import SupabaseIdentity, User

logger = logging.getLogger("cassie.security")

_SECURITY_CACHE_TTL = 30


_PLACEHOLDER_PREFIXES = ("replace-with-", "your_", "your-", "sk-your", "changeme", "placeholder", "<")


def is_real_config_value(value: str) -> bool:
    cleaned = (value or "").strip()
    if not cleaned:
        return False
    lower = cleaned.lower()
    if lower.startswith(_PLACEHOLDER_PREFIXES):
        return False
    return not any(
        marker in lower
        for marker in ("your_project_id", "your-project-id", "your-openai", "your-supabase", "changeme")
    )


def is_supabase_admin_configured() -> bool:
    return is_real_config_value(settings.SUPABASE_URL) and is_real_config_value(settings.SUPABASE_SERVICE_ROLE_KEY)


def supabase_rest(
    method: str,
    path: str,
    body: Any = None,
    extra_headers: Optional[dict[str, str]] = None,
    timeout: int = 5,
) -> tuple[Optional[int], Any]:
    """Execute an authenticated service-role request against Supabase PostgREST."""
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not supabase_url or not service_key:
        return None, None

    url = f"{supabase_url}/rest/v1/{path.lstrip('/')}"
    if urllib.parse.urlparse(url).scheme not in {"https", "http"}:
        raise ValueError("Unsupported Supabase URL scheme")
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }
    if extra_headers:
        headers.update(extra_headers)

    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # nosec B310 - scheme validated above
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else [])
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        logger.error("Supabase REST %s %s failed: HTTP %s %s", method, path, exc.code, detail)
        return exc.code, {"error": detail}
    except Exception as exc:
        logger.error("Supabase REST %s %s failed: %s", method, path, exc)
        return None, None


def supabase_auth_admin(
    method: str,
    path: str,
    body: Any = None,
    timeout: int = 8,
) -> tuple[Optional[int], Any]:
    """Execute a service-role request against Supabase GoTrue Admin API."""
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not supabase_url or not service_key:
        return None, None

    url = f"{supabase_url}/auth/v1/admin/{path.lstrip('/')}"
    if urllib.parse.urlparse(url).scheme not in {"https", "http"}:
        raise ValueError("Unsupported Supabase Auth Admin URL scheme")
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # nosec B310 - scheme validated above
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        logger.error("Supabase Auth Admin %s %s failed: HTTP %s %s", method, path, exc.code, detail)
        return exc.code, {"error": detail}
    except Exception as exc:
        logger.error("Supabase Auth Admin %s %s failed: %s", method, path, exc)
        return None, None


def supabase_storage(
    method: str,
    path: str,
    body: Any = None,
    timeout: int = 5,
) -> tuple[Optional[int], Any]:
    """Execute a service-role request against Supabase Storage API."""
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not supabase_url or not service_key:
        return None, None

    url = f"{supabase_url}/storage/v1/{path.lstrip('/')}"
    if urllib.parse.urlparse(url).scheme not in {"https", "http"}:
        raise ValueError("Unsupported Supabase Storage URL scheme")
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # nosec B310 - scheme validated above
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        logger.error("Supabase Storage %s %s failed: HTTP %s %s", method, path, exc.code, detail)
        return exc.code, {"error": detail}
    except Exception as exc:
        logger.error("Supabase Storage %s %s failed: %s", method, path, exc)
        return None, None


def fetch_supabase_profile_security(supabase_user_id: str) -> Optional[dict[str, Any]]:
    """Return cached security flags for a Supabase user from public.profiles."""
    if not supabase_user_id or not is_supabase_admin_configured():
        return None

    cache_key = f"sb_profile_sec:{supabase_user_id}"
    cached = cache.get(cache_key)
    if isinstance(cached, dict):
        return cached

    encoded_id = urllib.parse.quote(str(supabase_user_id), safe="")
    status, rows = supabase_rest(
        "GET",
        f"profiles?user_id=eq.{encoded_id}&select=user_id,is_banned,is_admin,is_moderator,ban_reason",
    )
    if status == 200 and isinstance(rows, list) and rows:
        row = rows[0]
        result = {
            "is_banned": bool(row.get("is_banned", False)),
            "is_admin": bool(row.get("is_admin", False)),
            "is_moderator": bool(row.get("is_moderator", False)),
            "ban_reason": row.get("ban_reason"),
        }
        cache.set(cache_key, result, timeout=_SECURITY_CACHE_TTL)
        return result
    return None


def invalidate_supabase_security_cache(supabase_user_id: str) -> None:
    if supabase_user_id:
        cache.delete(f"sb_profile_sec:{supabase_user_id}")


def uuid_or_none(value: Any) -> Optional[uuid.UUID]:
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError, AttributeError):
        return None


_RESERVED_HANDLES = frozenset({
    "admin", "administrator", "moderator", "mod", "staff", "support",
    "system", "official", "cassie", "houseofravana", "ravana",
    "root", "superuser", "security", "privacy", "terms", "about",
    "login", "signup", "settings", "api", "help", "null", "undefined",
})


def _unique_username(db: Session, base: str) -> str:
    nfkc = unicodedata.normalize("NFKC", str(base or ""))
    cleaned = "".join(ch for ch in nfkc if ch.isascii() and (ch.isalnum() or ch == "_")).strip("_")[:30]
    if len(cleaned) < 3 or not cleaned[0].isalpha() or cleaned.casefold() in _RESERVED_HANDLES:
        cleaned = "member_" + uuid.uuid4().hex[:8]

    candidate = cleaned
    suffix = 1
    while (
        candidate.casefold() in _RESERVED_HANDLES
        or db.scalar(select(User.id).where(func.lower(User.username) == candidate.casefold())) is not None
    ):
        tail = f"_{suffix}"
        candidate = f"{cleaned[:30 - len(tail)]}{tail}"
        suffix += 1
    return candidate


def user_for_supabase_claims(db: Session, claims: dict[str, Any]) -> tuple[User, uuid.UUID]:
    """Resolve or provision a local User bridged to a verified Supabase UUID."""
    token_role = claims.get("role")
    if token_role and token_role not in {"authenticated", "service_role"}:
        raise ValueError("Supabase token role is not authenticated")

    supabase_user_id = uuid_or_none(claims.get("sub"))
    if not supabase_user_id:
        raise ValueError("Supabase token missing UUID subject")

    metadata = claims.get("user_metadata") or claims.get("app_metadata") or {}
    email = claims.get("email") or metadata.get("email") or ""
    if email:
        if claims.get("email_verified") is False or (
            isinstance(metadata, dict) and metadata.get("email_verified") is False
        ):
            raise ValueError("Email address must be verified before accessing the API")
    preferred_username = metadata.get("username") or metadata.get("preferred_username") or email.split("@")[0]

    identity = db.scalar(
        select(SupabaseIdentity)
        .options(joinedload(SupabaseIdentity.user))
        .where(SupabaseIdentity.supabase_user_id == supabase_user_id)
    )
    if identity is not None:
        if email and identity.email != email:
            identity.email = email
            db.commit()
            db.refresh(identity)
        return identity.user, supabase_user_id

    username = _unique_username(db, preferred_username or f"supabase_{supabase_user_id.hex[:12]}")
    user = User(username=username, email=email, password_hash="!", is_active=True)
    try:
        db.add(user)
        db.flush()
        identity = SupabaseIdentity(
            supabase_user_id=supabase_user_id,
            user_id=user.id,
            email=email,
            meta=metadata if isinstance(metadata, dict) else {},
        )
        db.add(identity)
        db.commit()
        db.refresh(user)
        return user, supabase_user_id
    except IntegrityError:
        db.rollback()
        identity = db.scalar(
            select(SupabaseIdentity)
            .options(joinedload(SupabaseIdentity.user))
            .where(SupabaseIdentity.supabase_user_id == supabase_user_id)
        )
        if identity is not None:
            return identity.user, supabase_user_id
        raise


def resolve_user_identifier(db: Session, user_id: Any) -> Optional[User]:
    """Resolve either a Supabase UUID string or integer local User.id."""
    sb_uid = uuid_or_none(user_id)
    if sb_uid is not None:
        identity = db.scalar(
            select(SupabaseIdentity)
            .options(joinedload(SupabaseIdentity.user))
            .where(SupabaseIdentity.supabase_user_id == sb_uid)
        )
        return identity.user if identity else None

    try:
        numeric_id = int(user_id)
    except (ValueError, TypeError):
        return None
    return db.get(User, numeric_id)


def supabase_storage_upload_bytes(
    bucket: str,
    object_path: str,
    payload: bytes,
    content_type: str,
    timeout: int = 10,
) -> Optional[str]:
    """Upload validated media bytes to Supabase Storage and return public/object URL."""
    if not is_supabase_admin_configured():
        return None
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY
    safe_bucket = urllib.parse.quote(bucket.strip("/"), safe="")
    safe_path = "/".join(urllib.parse.quote(seg, safe="") for seg in object_path.strip("/").split("/") if seg)
    url = f"{supabase_url}/storage/v1/object/{safe_bucket}/{safe_path}"
    if urllib.parse.urlparse(url).scheme not in {"https", "http"}:
        raise ValueError("Unsupported Supabase Storage URL scheme")

    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": content_type,
            "x-upsert": "true",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # nosec B310
            if 200 <= resp.status < 300:
                return f"{supabase_url}/storage/v1/object/public/{safe_bucket}/{safe_path}"
    except Exception as exc:
        logger.warning("Supabase Storage upload failed (%s/%s): %s", safe_bucket, safe_path, exc)
    return None


def broadcast_supabase_realtime(topic: str, event: str, payload: dict[str, Any], timeout: int = 2) -> bool:
    """Broadcast a real-time event via Supabase Realtime HTTP API (non-fatal if offline)."""
    if settings.TESTING or not is_supabase_admin_configured():
        return False
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY
    url = f"{supabase_url}/realtime/v1/api/broadcast"
    if urllib.parse.urlparse(url).scheme not in {"https", "http"}:
        return False

    body = json.dumps({"messages": [{"topic": topic, "event": event, "payload": payload}]}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # nosec B310
            return 200 <= resp.status < 300
    except Exception as exc:
        logger.debug("Supabase Realtime broadcast skipped (%s/%s): %s", topic, event, exc)
        return False

"""Shared Supabase REST and Auth Admin client helpers for the Django backend."""

import json
import logging
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Optional

from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger("cassie.security")

_SECURITY_CACHE_TTL = 30  # seconds; invalidated immediately on ban/unban/role update


def is_supabase_admin_configured() -> bool:
    return bool(getattr(settings, "SUPABASE_URL", "") and getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", ""))


def supabase_rest(
    method: str,
    path: str,
    body: Any = None,
    extra_headers: Optional[dict[str, str]] = None,
    timeout: int = 5,
) -> tuple[Optional[int], Any]:
    """Execute an authenticated service-role request against Supabase PostgREST."""
    supabase_url = getattr(settings, "SUPABASE_URL", "").rstrip("/")
    service_key = getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", "")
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
    supabase_url = getattr(settings, "SUPABASE_URL", "").rstrip("/")
    service_key = getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", "")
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

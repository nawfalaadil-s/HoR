# Developer: Nawfal Aadil S (Co-Founder)
"""JWT authentication, password hashing/validation, RBAC, and input sanitization."""

from __future__ import annotations

import base64
import hashlib
import hmac
import logging
import os
import re
import unicodedata
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Dict, List, Optional

import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.cache import cache
from app.core.config import settings
from app.db.session import get_db
from app.models.memory import CouncilMember
from app.models.user import SupabaseIdentity, User
from app.services.supabase_service import (
    fetch_supabase_profile_security,
    resolve_user_identifier,
    user_for_supabase_claims,
)

logger = logging.getLogger("cassie.security")

_COMMON_PASSWORDS = frozenset({
    "password", "password123", "123456", "12345678", "123456789", "qwerty",
    "abc123", "letmein", "admin", "welcome", "monkey", "dragon", "iloveyou",
})

_RESERVED_USERNAMES = frozenset({
    "admin", "administrator", "moderator", "mod", "staff", "support",
    "system", "official", "cassie", "houseofravana", "ravana",
    "root", "superuser", "security", "privacy", "terms", "about",
    "login", "signup", "settings", "api", "help", "null", "undefined",
    "home", "explore", "messages", "notifications", "profile", "dashboard",
    "games", "leaderboard", "achievements", "follow", "following",
})

_USERNAME_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9_]{1,28}[a-zA-Z0-9]$")


def validate_and_normalize_username(username: Any, *, allow_reserved: bool = False) -> str:
    """Normalize via Unicode NFKC, validate ASCII pattern without truncation, and block reserved handles."""
    if not isinstance(username, str):
        raise ValueError("Username must be a text string")
    stripped = username.strip()
    if stripped != username:
        raise ValueError("Username must not start or end with whitespace")
    normalized = unicodedata.normalize("NFKC", stripped)
    if normalized != stripped:
        raise ValueError("Username contains invalid Unicode formatting characters")
    if len(normalized) < 3 or len(normalized) > 30:
        raise ValueError("Username must be between 3 and 30 characters")
    if not _USERNAME_RE.match(normalized):
        raise ValueError(
            "Username must use ASCII letters, numbers, and underscores, start with a letter, and end with a letter or digit"
        )
    if not allow_reserved and normalized.casefold() in _RESERVED_USERNAMES:
        raise ValueError("This username is reserved")
    return normalized


def hash_password(password: str, iterations: int = 310_000) -> str:
    """Hash password with PBKDF2-HMAC-SHA256 and a random 16-byte salt."""
    salt = base64.b64encode(os.urandom(16)).decode("ascii")
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), iterations)
    digest = base64.b64encode(dk).decode("ascii")
    return f"pbkdf2_sha256${iterations}${salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored PBKDF2-SHA256 hash."""
    if not stored_hash or stored_hash.startswith("!"):
        return False
    try:
        alg, iter_str, salt, expected = stored_hash.split("$", 3)
        if alg != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), int(iter_str))
        candidate = base64.b64encode(dk).decode("ascii")
        return hmac.compare_digest(candidate, expected)
    except Exception:
        return False


def validate_password_strength(password: str, username: str = "", email: str = "") -> None:
    """Validate password complexity matching Django's default password validators."""
    errors: list[str] = []
    if len(password) < 8:
        errors.append("This password is too short. It must contain at least 8 characters.")
    if password.isdigit():
        errors.append("This password is entirely numeric.")
    if password.lower() in _COMMON_PASSWORDS:
        errors.append("This password is too common.")
    if username and len(username) >= 3 and username.lower() in password.lower():
        errors.append("The password is too similar to the username.")
    if email:
        local = email.split("@", 1)[0]
        if len(local) >= 3 and local.lower() in password.lower():
            errors.append("The password is too similar to the email address.")
    if errors:
        raise ValueError("; ".join(errors))


def get_client_ip(request: Request) -> str:
    """Resolve client IP safely without trusting spoofable X-Forwarded-For headers."""
    remote_addr = request.client.host if request.client else "unknown"
    trusted_proxies = settings.TRUSTED_PROXY_COUNT
    if trusted_proxies <= 0:
        return remote_addr

    forwarded_for = request.headers.get("x-forwarded-for", "")
    if not forwarded_for:
        return remote_addr

    hops = [part.strip() for part in forwarded_for.split(",") if part.strip()]
    if not hops:
        return remote_addr

    index = max(0, len(hops) - trusted_proxies)
    return hops[index]


def is_user_banned(db: Session, user: Optional[User], auth_payload: Optional[Dict[str, Any]] = None) -> bool:
    """Check server-side ban state across local User and linked Supabase profile."""
    if user is None:
        return False
    if not user.is_active:
        return True

    supabase_uid = auth_payload.get("supabase_user_id") if isinstance(auth_payload, dict) else None
    if not supabase_uid:
        identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == user.id))
        if identity is not None:
            if isinstance(identity.meta, dict) and identity.meta.get("is_banned"):
                return True
            supabase_uid = str(identity.supabase_user_id)

    if supabase_uid:
        sb_sec = fetch_supabase_profile_security(str(supabase_uid))
        if sb_sec and sb_sec.get("is_banned"):
            return True

    return False


class JWTManager:
    """Manages local HS256 JWT tokens and Supabase ES256/HS256 token verification."""

    _jwks_client: Optional[jwt.PyJWKClient] = None

    @staticmethod
    def _get_supabase_jwks_client() -> Optional[jwt.PyJWKClient]:
        if JWTManager._jwks_client is not None:
            return JWTManager._jwks_client

        jwks_url = settings.SUPABASE_JWKS_URL
        if not jwks_url:
            return None

        try:
            JWTManager._jwks_client = jwt.PyJWKClient(
                jwks_url,
                cache_keys=True,
                cache_jwk_set=True,
                lifespan=3600,
            )
        except Exception as exc:
            logger.warning("Could not initialise Supabase JWKS client: %s", exc)
            JWTManager._jwks_client = None
        return JWTManager._jwks_client

    @staticmethod
    def _now() -> datetime:
        return datetime.now(timezone.utc)

    @staticmethod
    def _expiry(delta_seconds: int) -> int:
        return int((JWTManager._now() + timedelta(seconds=delta_seconds)).timestamp())

    @staticmethod
    def create_access_token(
        user_id: int,
        username: str,
        roles: Optional[List[str]] = None,
        extra_claims: Optional[Dict[str, Any]] = None,
    ) -> str:
        payload: Dict[str, Any] = {
            "user_id": user_id,
            "username": username,
            "roles": roles or ["user"],
            "type": "access",
            "exp": JWTManager._expiry(settings.JWT_ACCESS_TOKEN_EXPIRY),
            "iat": int(JWTManager._now().timestamp()),
            "jti": str(uuid.uuid4()),
        }
        if extra_claims:
            payload.update(extra_claims)
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    @staticmethod
    def create_refresh_token(user_id: int, session_id: Optional[str] = None) -> str:
        payload = {
            "user_id": user_id,
            "type": "refresh",
            "session_id": session_id,
            "exp": JWTManager._expiry(settings.JWT_REFRESH_TOKEN_EXPIRY),
            "iat": int(JWTManager._now().timestamp()),
            "jti": str(uuid.uuid4()),
        }
        token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
        token_id = payload["jti"]
        ttl = settings.JWT_REFRESH_TOKEN_EXPIRY
        cache.set(
            f"refresh:{token_id}",
            {"user_id": user_id, "session_id": session_id, "created_at": int(JWTManager._now().timestamp())},
            timeout=ttl,
        )
        token_ids = cache.get(f"refresh_tokens:user:{user_id}") or []
        cache.set(f"refresh_tokens:user:{user_id}", [*token_ids, token_id], timeout=ttl)
        return token

    @staticmethod
    def validate_token(token: str) -> Optional[Dict[str, Any]]:
        try:
            payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
            jti = payload.get("jti")
            if jti and cache.get(f"jwt:revoked:{jti}"):
                logger.warning("Token revoked")
                return None
            return payload
        except jwt.ExpiredSignatureError:
            logger.warning("Token expired")
            return None
        except jwt.InvalidTokenError as exc:
            logger.warning("Invalid token: %s", exc)
            return None

    @staticmethod
    def validate_supabase_token(token: str) -> Optional[Dict[str, Any]]:
        jwks_client = JWTManager._get_supabase_jwks_client()
        if jwks_client is not None:
            try:
                signing_key = jwks_client.get_signing_key_from_jwt(token)
                return jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=["ES256"],
                    audience=settings.SUPABASE_JWT_AUDIENCE,
                    leeway=settings.SUPABASE_JWT_LEEWAY,
                )
            except jwt.ExpiredSignatureError:
                logger.warning("Supabase token expired")
                return None
            except jwt.InvalidAudienceError:
                logger.warning("Invalid Supabase token audience")
                return None
            except jwt.PyJWKClientError:
                pass
            except jwt.InvalidTokenError as exc:
                logger.warning("Invalid Supabase token: %s", exc)
                return None

        secret = settings.SUPABASE_JWT_SECRET
        if not secret:
            return None

        try:
            return jwt.decode(
                token,
                secret,
                algorithms=[settings.SUPABASE_JWT_ALGORITHM],
                audience=settings.SUPABASE_JWT_AUDIENCE,
                leeway=settings.SUPABASE_JWT_LEEWAY,
            )
        except jwt.ExpiredSignatureError:
            logger.warning("Supabase token expired")
            return None
        except jwt.InvalidAudienceError:
            logger.warning("Invalid Supabase token audience")
            return None
        except jwt.InvalidTokenError as exc:
            logger.warning("Invalid Supabase token: %s", exc)
            return None

    @staticmethod
    def refresh_access_token(db: Session, refresh_token: str) -> Optional[Dict[str, Any]]:
        payload = JWTManager.validate_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            return None

        token_id = payload.get("jti")
        token_meta = cache.get(f"refresh:{token_id}") if token_id else None
        if not token_meta:
            return None

        user = db.scalar(select(User).options(joinedload(User.groups)).where(User.id == payload["user_id"]))
        if user is None:
            return None

        if is_user_banned(db, user):
            JWTManager.revoke_user_tokens(user.id)
            return None

        roles = AuthorizationManager.get_user_roles(db, user)
        new_access_token = JWTManager.create_access_token(user.id, user.username, roles)
        new_refresh_token = JWTManager.create_refresh_token(user.id, payload.get("session_id"))
        JWTManager.revoke_refresh_token(refresh_token)

        return {
            "access_token": new_access_token,
            "refresh_token": new_refresh_token,
            "expires_in": settings.JWT_ACCESS_TOKEN_EXPIRY,
            "token_type": "bearer",
        }

    @staticmethod
    def revoke_access_token(token: str) -> None:
        payload = JWTManager.validate_token(token)
        if not payload:
            return
        token_id = payload.get("jti")
        exp = payload.get("exp")
        if token_id:
            ttl = max(1, int(exp - JWTManager._now().timestamp())) if exp else settings.JWT_ACCESS_TOKEN_EXPIRY
            cache.set(f"jwt:revoked:{token_id}", True, timeout=ttl)

    @staticmethod
    def revoke_refresh_token(token: str) -> None:
        payload = JWTManager.validate_token(token)
        if not payload:
            return
        token_id = payload.get("jti")
        if token_id:
            cache.delete(f"refresh:{token_id}")

    @staticmethod
    def revoke_user_tokens(user_id: int) -> None:
        token_ids = cache.get(f"refresh_tokens:user:{user_id}") or []
        for token_id in token_ids:
            cache.delete(f"refresh:{token_id}")
        cache.delete(f"refresh_tokens:user:{user_id}")


def authenticate_bearer_token(db: Session, token: str) -> Optional[tuple[User, Dict[str, Any]]]:
    payload = JWTManager.validate_token(token)
    if payload:
        if payload.get("type") != "access":
            return None
        user = db.scalar(select(User).options(joinedload(User.groups)).where(User.id == payload["user_id"]))
        if user is None:
            return None
        return user, payload

    payload = JWTManager.validate_supabase_token(token)
    if not payload:
        return None

    try:
        user, supabase_user_id = user_for_supabase_claims(db, payload)
    except ValueError:
        return None

    bridged_payload = {
        **payload,
        "user_id": user.id,
        "supabase_user_id": str(supabase_user_id),
        "type": "supabase_access",
    }
    return user, bridged_payload


class AuthorizationManager:
    """Role-based access control (user, moderator, council, admin, superadmin)."""

    ROLE_HIERARCHY = {
        "user": 0,
        "moderator": 1,
        "council": 1,
        "admin": 2,
        "superadmin": 3,
    }

    ROLE_PERMISSIONS = {
        "user": [
            "view_own_profile",
            "edit_own_profile",
            "create_content",
            "view_content",
            "like_content",
            "comment_content",
            "send_messages",
            "join_guilds",
            "create_quests",
            "view_relationships",
        ],
        "moderator": [
            "view_own_profile",
            "edit_own_profile",
            "create_content",
            "view_content",
            "like_content",
            "comment_content",
            "send_messages",
            "join_guilds",
            "create_quests",
            "view_relationships",
            "moderate_content",
            "view_reports",
            "manage_reports",
            "ban_users",
            "view_analytics",
        ],
        "council": [
            "view_own_profile",
            "edit_own_profile",
            "create_content",
            "view_content",
            "like_content",
            "comment_content",
            "send_messages",
            "join_guilds",
            "create_quests",
            "view_relationships",
            "manage_seasons",
            "manage_world_events",
            "manage_world_states",
            "manage_kingdom_achievements",
            "manage_council",
        ],
        "admin": [
            "view_own_profile",
            "edit_own_profile",
            "create_content",
            "view_content",
            "like_content",
            "comment_content",
            "send_messages",
            "join_guilds",
            "create_quests",
            "view_relationships",
            "moderate_content",
            "view_reports",
            "manage_reports",
            "ban_users",
            "view_analytics",
            "manage_users",
            "manage_roles",
            "manage_guilds",
            "manage_events",
            "manage_seasons",
            "manage_world_events",
            "manage_world_states",
            "manage_kingdom_achievements",
            "manage_kingdom",
            "evolve_kingdom",
            "manage_council",
            "manage_settings",
            "view_admin_panel",
        ],
        "superadmin": ["*"],
    }

    @classmethod
    def get_user_roles(
        cls, db: Session, user: Optional[User], auth_payload: Optional[Dict[str, Any]] = None
    ) -> List[str]:
        if user is None:
            return []

        roles = {g.name for g in user.groups}
        if user.is_superuser:
            roles.add("superadmin")
        elif user.is_staff:
            roles.add("admin")

        has_council = db.scalar(
            select(CouncilMember.id).where(CouncilMember.user_id == user.id, CouncilMember.is_active.is_(True))
        )
        if has_council is not None:
            roles.add("council")

        supabase_uid = auth_payload.get("supabase_user_id") if isinstance(auth_payload, dict) else None
        if not supabase_uid:
            identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == user.id))
            if identity is not None:
                supabase_uid = str(identity.supabase_user_id)

        if supabase_uid:
            sb_sec = fetch_supabase_profile_security(str(supabase_uid))
            if sb_sec:
                if sb_sec.get("is_admin"):
                    roles.add("admin")
                if sb_sec.get("is_moderator"):
                    roles.add("moderator")

        if not roles:
            roles.add("user")
        return sorted(roles)

    @classmethod
    def has_permission(
        cls, db: Session, user: Optional[User], permission: str, auth_payload: Optional[Dict[str, Any]] = None
    ) -> bool:
        if user is None:
            return False
        user_roles = cls.get_user_roles(db, user, auth_payload)
        if "superadmin" in user_roles:
            return True
        for role in user_roles:
            perms = cls.ROLE_PERMISSIONS.get(role, [])
            if "*" in perms or permission in perms:
                return True
        return False

    @classmethod
    def has_role(
        cls, db: Session, user: Optional[User], role: str, auth_payload: Optional[Dict[str, Any]] = None
    ) -> bool:
        roles = cls.get_user_roles(db, user, auth_payload)
        return "superadmin" in roles or role in roles

    @classmethod
    def has_any_role(
        cls, db: Session, user: Optional[User], allowed_roles: tuple[str, ...], auth_payload: Optional[Dict[str, Any]] = None
    ) -> bool:
        roles = cls.get_user_roles(db, user, auth_payload)
        if "superadmin" in roles:
            return True
        return any(role in roles for role in allowed_roles)


class InputSanitizer:
    """Sanitizes user input to prevent injection attacks."""

    @staticmethod
    def sanitize_string(value: Any, max_length: int = 1000) -> str:
        if not isinstance(value, str):
            value = str(value)
        value = value.replace("\x00", "")
        value = value[:max_length]
        value = "".join(char for char in value if char.isprintable() or char in ["\n", "\t"])
        return value.strip()

    @staticmethod
    def sanitize_email(email: str) -> str:
        return str(email).strip().lower()[:254]

    @staticmethod
    def sanitize_username(username: str) -> str:
        cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", str(username))
        return cleaned[:30]

    @staticmethod
    def sanitize_uuid(value: str) -> Optional[str]:
        uuid_pattern = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I)
        if isinstance(value, str) and uuid_pattern.match(value):
            return value.lower()
        return None

    @staticmethod
    def sanitize_integer(value: Any, min_val: Optional[int] = None, max_val: Optional[int] = None) -> Optional[int]:
        try:
            int_val = int(value)
        except (ValueError, TypeError):
            return None
        if min_val is not None and int_val < min_val:
            return None
        if max_val is not None and int_val > max_val:
            return None
        return int_val

    @staticmethod
    def sanitize_json(data: Any, max_length: int = 1000) -> Any:
        if isinstance(data, str):
            return InputSanitizer.sanitize_string(data, max_length=max_length)
        if isinstance(data, dict):
            return {key: InputSanitizer.sanitize_json(value, max_length=max_length) for key, value in data.items()}
        if isinstance(data, list):
            return [InputSanitizer.sanitize_json(item, max_length=max_length) for item in data]
        return data


# ── FastAPI Auth & IDOR Dependencies ──────────────────────────────────────────

def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Authenticate Bearer JWT (local HS256 or Supabase JWKS/HS256) and enforce ban checks."""
    auth_header = request.headers.get("authorization", "")
    if not auth_header:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authorization header")

    token = auth_header[7:].strip()
    auth_result = authenticate_bearer_token(db, token)
    if not auth_result:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    user, payload = auth_result
    if is_user_banned(db, user, payload):
        logger.warning("Blocked banned user %s accessing %s", user.id, request.url.path)
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account suspended")

    request.state.user = user
    request.state.auth_payload = payload
    return user


def get_optional_user(request: Request, db: Session = Depends(get_db)) -> Optional[User]:
    auth_header = request.headers.get("authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    auth_result = authenticate_bearer_token(db, auth_header[7:].strip())
    if not auth_result:
        return None
    user, payload = auth_result
    if is_user_banned(db, user, payload):
        return None
    request.state.user = user
    request.state.auth_payload = payload
    return user


def require_role(required_role: str) -> Callable:
    def _dep(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        payload = getattr(request.state, "auth_payload", None)
        user_roles = AuthorizationManager.get_user_roles(db, user, payload)
        if required_role in ("moderator", "council"):
            allowed = any(r in user_roles for r in (required_role, "admin", "superadmin"))
        else:
            required_level = AuthorizationManager.ROLE_HIERARCHY.get(required_role, 0)
            user_level = max((AuthorizationManager.ROLE_HIERARCHY.get(r, 0) for r in user_roles), default=0)
            allowed = user_level >= required_level

        if not allowed:
            logger.warning(
                "Role denied: %s (roles: %s) attempted %s requiring %s",
                user.username,
                user_roles,
                request.url.path,
                required_role,
            )
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return user

    return _dep


def require_any_role(*allowed_roles: str) -> Callable:
    def _dep(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        payload = getattr(request.state, "auth_payload", None)
        if not AuthorizationManager.has_any_role(db, user, allowed_roles, payload):
            logger.warning("Role denied: %s attempted %s requiring one of %s", user.username, request.url.path, allowed_roles)
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return user

    return _dep


def require_permission(permission: str) -> Callable:
    def _dep(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        payload = getattr(request.state, "auth_payload", None)
        if not AuthorizationManager.has_permission(db, user, permission, payload):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied")
        return user

    return _dep


def require_admin_mfa(request: Request, user: User = Depends(get_current_user)) -> User:
    """Fail-closed AAL2 MFA enforcement for administrative endpoints across all auth paths."""
    if settings.REQUIRE_ADMIN_MFA:
        payload = getattr(request.state, "auth_payload", None) or {}
        if payload.get("aal") != "aal2":
            logger.warning("Admin MFA required for %s on %s", user.username, request.url.path)
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin MFA verification required")
    return user


def assert_account_owner(
    db: Session,
    current_user: User,
    target_identifier: Any,
    auth_payload: Optional[Dict[str, Any]] = None,
) -> User:
    """Enforce IDOR protection: target user must match caller unless caller is admin/superadmin."""
    if current_user.is_superuser or AuthorizationManager.has_role(db, current_user, "admin", auth_payload):
        resolved = resolve_user_identifier(db, target_identifier)
        if resolved is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return resolved

    owner = resolve_user_identifier(db, target_identifier)
    if owner is None or owner.id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return owner


def assert_record_owner(
    db: Session,
    current_user: User,
    record: Any,
    owner_fields: tuple[str, ...],
    auth_payload: Optional[Dict[str, Any]] = None,
) -> None:
    """Enforce record-level IDOR protection across single or shared owner fields."""
    if current_user.is_superuser or AuthorizationManager.has_role(db, current_user, "admin", auth_payload):
        return
    owners = []
    for field in owner_fields:
        val = getattr(record, f"{field}_id", None)
        if val is None and hasattr(record, field):
            rel = getattr(record, field)
            val = getattr(rel, "id", rel)
        if val is not None:
            owners.append(val)
    if current_user.id not in owners:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

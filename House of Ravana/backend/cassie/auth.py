"""
Authentication and Authorization utilities for House of Ravana.
Provides JWT token management, role-based access control, and API protection.
"""

import logging
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any, Dict, List, Optional

import jwt
from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.http import HttpRequest, JsonResponse

from .models import CouncilMember, SupabaseIdentity
from .supabase_client import fetch_supabase_profile_security
from .user_bridge import django_user_for_supabase_claims

logger = logging.getLogger("cassie.security")


def get_client_ip(request: HttpRequest) -> str:
    """Resolve client IP safely without trusting spoofable X-Forwarded-For headers."""
    remote_addr = request.META.get("REMOTE_ADDR", "unknown") or "unknown"
    trusted_proxies = getattr(settings, "TRUSTED_PROXY_COUNT", 0)
    if trusted_proxies <= 0:
        return remote_addr

    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if not forwarded_for:
        return remote_addr

    hops = [part.strip() for part in forwarded_for.split(",") if part.strip()]
    if not hops:
        return remote_addr

    # With N trusted proxies in front of Django, the client IP is N hops from the right.
    index = max(0, len(hops) - trusted_proxies)
    return hops[index]


def cache_rate_limit(key: str, max_requests: int, window_seconds: int) -> bool:
    """Sliding-window rate check stored in Django cache (shared across workers when Redis is configured)."""
    now = time.time()
    timestamps = cache.get(key)
    if not isinstance(timestamps, list):
        timestamps = []
    recent = [ts for ts in timestamps if isinstance(ts, (int, float)) and now - ts < window_seconds]
    if len(recent) >= max_requests:
        cache.set(key, recent, timeout=window_seconds)
        return True
    recent.append(now)
    cache.set(key, recent, timeout=window_seconds)
    return False


def is_user_banned(user: User, auth_payload: Optional[Dict[str, Any]] = None) -> bool:
    """Check server-side ban state across Django User and linked Supabase profile."""
    if not user or not getattr(user, "is_authenticated", False):
        return False
    if not user.is_active:
        return True

    supabase_uid = None
    if isinstance(auth_payload, dict):
        supabase_uid = auth_payload.get("supabase_user_id")
    if not supabase_uid:
        identity = SupabaseIdentity.objects.filter(user_id=user.pk).only("supabase_user_id", "metadata").first()
        if identity:
            if isinstance(identity.metadata, dict) and identity.metadata.get("is_banned"):
                return True
            supabase_uid = str(identity.supabase_user_id)

    if supabase_uid:
        sb_sec = fetch_supabase_profile_security(str(supabase_uid))
        if sb_sec and sb_sec.get("is_banned"):
            return True

    return False


class JWTManager:
    """Manages JWT token creation, validation, refresh, and revocation."""

    # Cached PyJWKClient for Supabase ES256 public-key validation (module-wide).
    _jwks_client = None

    @staticmethod
    def _get_supabase_jwks_client() -> Optional["jwt.PyJWKClient"]:
        if JWTManager._jwks_client is not None:
            return JWTManager._jwks_client

        jwks_url = getattr(settings, "SUPABASE_JWKS_URL", "")
        if not jwks_url:
            logger.warning("Supabase JWKS URL not configured; Supabase token validation unavailable")
            return None

        try:
            # Cache the fetched JWK set for 1 hour so key rotation is honoured
            # without a network round-trip on every request.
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
    def create_access_token(user_id: int, username: str, roles: Optional[List[str]] = None) -> str:
        payload = {
            "user_id": user_id,
            "username": username,
            "roles": roles or ["user"],
            "type": "access",
            "exp": JWTManager._expiry(getattr(settings, "JWT_ACCESS_TOKEN_EXPIRY", 3600)),
            "iat": int(JWTManager._now().timestamp()),
            "jti": str(uuid.uuid4()),
        }
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    @staticmethod
    def create_refresh_token(user_id: int, session_id: Optional[str] = None) -> str:
        payload = {
            "user_id": user_id,
            "type": "refresh",
            "session_id": session_id,
            "exp": JWTManager._expiry(getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400)),
            "iat": int(JWTManager._now().timestamp()),
            "jti": str(uuid.uuid4()),
        }
        token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
        token_id = payload["jti"]
        cache.set(
            f"refresh:{token_id}",
            {"user_id": user_id, "session_id": session_id, "created_at": int(JWTManager._now().timestamp())},
            timeout=getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400),
        )
        token_ids = cache.get(f"refresh_tokens:user:{user_id}") or []
        cache.set(f"refresh_tokens:user:{user_id}", [*token_ids, token_id], timeout=getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400))
        return token

    @staticmethod
    def validate_token(token: str) -> Optional[Dict[str, Any]]:
        try:
            return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        except jwt.ExpiredSignatureError:
            logger.warning("Token expired")
            return None
        except jwt.InvalidTokenError as exc:
            logger.warning("Invalid token: %s", exc)
            return None

    @staticmethod
    def validate_supabase_token(token: str) -> Optional[Dict[str, Any]]:
        """Validate a Supabase-issued access token.

        Primary path: asymmetric ES256 validation against the project's public
        JWKS (production-compatible, no shared secret required). Falls back to
        the legacy HS256 shared-secret path only when JWKS validation is not
        possible/configured.
        """
        jwks_client = JWTManager._get_supabase_jwks_client()
        if jwks_client is not None:
            try:
                signing_key = jwks_client.get_signing_key_from_jwt(token)
                return jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=["ES256"],
                    audience=getattr(settings, "SUPABASE_JWT_AUDIENCE", "authenticated"),
                    # Tolerate small clock skew between this server and the
                    # Supabase auth service (observed ~15s locally).
                    leeway=getattr(settings, "SUPABASE_JWT_LEEWAY", 30),
                )
            except jwt.ExpiredSignatureError:
                logger.warning("Supabase token expired")
                return None
            except jwt.InvalidAudienceError:
                logger.warning("Invalid Supabase token audience")
                return None
            except jwt.PyJWKClientError:
                # Key not found in the JWKS (e.g. legacy HS256 token) -
                # fall through to the shared-secret path below.
                pass
            except jwt.InvalidTokenError as exc:
                logger.warning("Invalid Supabase token: %s", exc)
                return None

        secret = getattr(settings, "SUPABASE_JWT_SECRET", "")
        if not secret:
            return None

        try:
            return jwt.decode(
                token,
                secret,
                algorithms=[getattr(settings, "SUPABASE_JWT_ALGORITHM", "HS256")],
                audience=getattr(settings, "SUPABASE_JWT_AUDIENCE", "authenticated"),
                leeway=getattr(settings, "SUPABASE_JWT_LEEWAY", 30),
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
    def refresh_access_token(refresh_token: str) -> Optional[Dict[str, Any]]:
        payload = JWTManager.validate_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            return None

        token_id = payload.get("jti")
        token_meta = cache.get(f"refresh:{token_id}") if token_id else None
        if not token_meta:
            return None

        try:
            user = User.objects.get(id=payload["user_id"])
        except User.DoesNotExist:
            return None

        if is_user_banned(user):
            JWTManager.revoke_user_tokens(user.id)
            return None

        roles = AuthorizationManager.get_user_roles(user)
        new_access_token = JWTManager.create_access_token(user.id, user.username, roles)
        new_refresh_token = JWTManager.create_refresh_token(user.id, payload.get("session_id"))
        JWTManager.revoke_refresh_token(refresh_token)

        return {
            "access_token": new_access_token,
            "refresh_token": new_refresh_token,
            "expires_in": getattr(settings, "JWT_ACCESS_TOKEN_EXPIRY", 3600),
            "token_type": "bearer",
        }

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


def authenticate_bearer_token(token: str) -> Optional[tuple[User, Dict[str, Any]]]:
    payload = JWTManager.validate_token(token)
    if payload:
        if payload.get("type") != "access":
            return None
        try:
            return User.objects.get(id=payload["user_id"]), payload
        except User.DoesNotExist:
            return None

    payload = JWTManager.validate_supabase_token(token)
    if not payload:
        return None

    try:
        user, supabase_user_id = django_user_for_supabase_claims(payload)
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
    """Manages role-based access control and permissions."""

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
    def get_user_roles(cls, user: User, request: Optional[HttpRequest] = None) -> List[str]:
        if not user or not user.is_authenticated:
            return []

        roles = set(user.groups.values_list("name", flat=True))
        if user.is_superuser:
            roles.add("superadmin")
        elif user.is_staff:
            roles.add("admin")

        # Resolve council membership from Django ORM (separate from admin).
        if CouncilMember.objects.filter(user_id=user.pk, is_active=True).exists():
            roles.add("council")

        # Sync Supabase admin/moderator flags when linked (server-side lookup only).
        supabase_uid = None
        if request is not None:
            payload = getattr(request, "auth_payload", None) or {}
            supabase_uid = payload.get("supabase_user_id")
        if not supabase_uid:
            identity = SupabaseIdentity.objects.filter(user_id=user.pk).only("supabase_user_id").first()
            if identity:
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
    def has_permission(cls, user: User, permission: str, request: Optional[HttpRequest] = None) -> bool:
        if not user or not user.is_authenticated:
            return False

        user_roles = cls.get_user_roles(user, request)
        if "superadmin" in user_roles:
            return True

        for role in user_roles:
            permissions = cls.ROLE_PERMISSIONS.get(role, [])
            if "*" in permissions or permission in permissions:
                return True

        return False

    @classmethod
    def has_role(cls, user: User, role: str, request: Optional[HttpRequest] = None) -> bool:
        roles = cls.get_user_roles(user, request)
        return "superadmin" in roles or role in roles

    @classmethod
    def has_any_role(cls, user: User, allowed_roles: tuple[str, ...], request: Optional[HttpRequest] = None) -> bool:
        roles = cls.get_user_roles(user, request)
        if "superadmin" in roles:
            return True
        return any(role in roles for role in allowed_roles)

    @classmethod
    def get_highest_role(cls, user: User, request: Optional[HttpRequest] = None) -> Optional[str]:
        if not user or not user.is_authenticated:
            return None

        user_roles = cls.get_user_roles(user, request)
        if not user_roles:
            return "user"

        return max(user_roles, key=lambda role: cls.ROLE_HIERARCHY.get(role, 0))

    @classmethod
    def require_permission(cls, permission: str):
        def decorator(view_func):
            @wraps(view_func)
            def wrapper(request: HttpRequest, *args, **kwargs):
                if not getattr(request, "user", None) or not request.user.is_authenticated:
                    return JsonResponse({"error": "Authentication required"}, status=401)
                if not cls.has_permission(request.user, permission, request):
                    logger.warning("Permission denied: %s attempted to access %s requiring %s", request.user.username, request.path, permission)
                    return JsonResponse({"error": "Permission denied"}, status=403)
                return view_func(request, *args, **kwargs)

            return wrapper

        return decorator

    @classmethod
    def require_role(cls, required_role: str):
        def decorator(view_func):
            @wraps(view_func)
            def wrapper(request: HttpRequest, *args, **kwargs):
                if not getattr(request, "user", None) or not request.user.is_authenticated:
                    return JsonResponse({"error": "Authentication required"}, status=401)

                user_roles = cls.get_user_roles(request.user, request)
                if required_role in ("moderator", "council"):
                    # Keep moderator and council strictly separated: only exact role, admin, or superadmin qualifies.
                    allowed = any(r in user_roles for r in (required_role, "admin", "superadmin"))
                else:
                    required_level = cls.ROLE_HIERARCHY.get(required_role, 0)
                    user_level = max((cls.ROLE_HIERARCHY.get(r, 0) for r in user_roles), default=0)
                    allowed = user_level >= required_level

                if not allowed:
                    logger.warning("Role denied: %s (roles: %s) attempted to access %s requiring %s", request.user.username, user_roles, request.path, required_role)
                    return JsonResponse({"error": "Insufficient permissions"}, status=403)

                return view_func(request, *args, **kwargs)

            return wrapper

        return decorator

    @classmethod
    def require_any_role(cls, *allowed_roles: str):
        def decorator(view_func):
            @wraps(view_func)
            def wrapper(request: HttpRequest, *args, **kwargs):
                if not getattr(request, "user", None) or not request.user.is_authenticated:
                    return JsonResponse({"error": "Authentication required"}, status=401)
                if not cls.has_any_role(request.user, allowed_roles, request):
                    logger.warning("Role denied: %s attempted to access %s requiring one of %s", request.user.username, request.path, allowed_roles)
                    return JsonResponse({"error": "Insufficient permissions"}, status=403)
                return view_func(request, *args, **kwargs)

            return wrapper

        return decorator

    @classmethod
    def require_admin_mfa(cls, view_func):
        """Require verified AAL2 MFA on Supabase-authenticated admin calls when enabled."""
        @wraps(view_func)
        def wrapper(request: HttpRequest, *args, **kwargs):
            if getattr(settings, "REQUIRE_ADMIN_MFA", False):
                payload = getattr(request, "auth_payload", None) or {}
                if payload.get("type") == "supabase_access" and payload.get("aal") != "aal2":
                    logger.warning("Admin MFA required for %s on %s", request.user.username, request.path)
                    return JsonResponse({"error": "Admin MFA verification required"}, status=403)
            return view_func(request, *args, **kwargs)

        return wrapper


def authenticate_api(view_func):
    """Decorator to authenticate API requests using JWT bearer tokens."""

    @wraps(view_func)
    def wrapper(request: HttpRequest, *args, **kwargs):
        if request.method == "OPTIONS":
            return view_func(request, *args, **kwargs)

        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if not auth_header or not auth_header.startswith("Bearer "):
            return JsonResponse({"error": "Authentication required"}, status=401)

        auth_result = authenticate_bearer_token(auth_header[7:].strip())
        if not auth_result:
            return JsonResponse({"error": "Invalid or expired token"}, status=401)

        user, payload = auth_result
        request.user = user
        request.auth_payload = payload
        return view_func(request, *args, **kwargs)

    return wrapper


def optional_auth(view_func):
    """Decorator for endpoints that support optional authentication."""

    @wraps(view_func)
    def wrapper(request: HttpRequest, *args, **kwargs):
        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if auth_header.startswith("Bearer "):
            auth_result = authenticate_bearer_token(auth_header[7:].strip())
            if auth_result:
                request.user, request.auth_payload = auth_result

        return view_func(request, *args, **kwargs)

    return wrapper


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
        return email.strip().lower()[:254]

    @staticmethod
    def sanitize_username(username: str) -> str:
        username = re.sub(r"[^a-zA-Z0-9_-]", "", username)
        return username[:30]

    @staticmethod
    def sanitize_uuid(value: str) -> Optional[str]:
        uuid_pattern = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I)
        if uuid_pattern.match(value):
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
    def sanitize_json(data: Any) -> Any:
        if isinstance(data, str):
            return InputSanitizer.sanitize_string(data)
        if isinstance(data, dict):
            return {key: InputSanitizer.sanitize_json(value) for key, value in data.items()}
        if isinstance(data, list):
            return [InputSanitizer.sanitize_json(item) for item in data]
        return data

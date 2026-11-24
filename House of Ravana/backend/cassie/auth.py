"""
Authentication and Authorization utilities for House of Ravana.
Provides JWT token management, role-based access control, and API protection.
"""

import logging
import re
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any, Dict, List, Optional

import jwt
from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.http import HttpRequest, JsonResponse

from .user_bridge import django_user_for_supabase_claims

logger = logging.getLogger("cassie.security")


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

        roles = list(user.groups.values_list("name", flat=True)) or ["user"]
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
            "manage_guilds",
            "manage_events",
            "manage_settings",
            "view_admin_panel",
        ],
        "superadmin": ["*"],
    }

    @classmethod
    def has_permission(cls, user: User, permission: str) -> bool:
        if not user.is_authenticated:
            return False

        user_roles = list(user.groups.values_list("name", flat=True))
        if "superadmin" in user_roles:
            return True

        for role in user_roles:
            permissions = cls.ROLE_PERMISSIONS.get(role, [])
            if "*" in permissions or permission in permissions:
                return True

        return False

    @classmethod
    def get_user_roles(cls, user: User) -> List[str]:
        if not user.is_authenticated:
            return []
        return list(user.groups.values_list("name", flat=True))

    @classmethod
    def get_highest_role(cls, user: User) -> Optional[str]:
        if not user.is_authenticated:
            return None

        user_roles = cls.get_user_roles(user)
        if not user_roles:
            return "user"

        return max(user_roles, key=lambda role: cls.ROLE_HIERARCHY.get(role, 0))

    @classmethod
    def require_permission(cls, permission: str):
        def decorator(view_func):
            @wraps(view_func)
            def wrapper(request: HttpRequest, *args, **kwargs):
                if not cls.has_permission(request.user, permission):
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
                if not request.user.is_authenticated:
                    return JsonResponse({"error": "Authentication required"}, status=401)

                user_role = cls.get_highest_role(request.user)
                required_level = cls.ROLE_HIERARCHY.get(required_role, 0)
                user_level = cls.ROLE_HIERARCHY.get(user_role, 0)

                if user_level < required_level:
                    logger.warning("Role denied: %s (role: %s) attempted to access %s requiring %s", request.user.username, user_role, request.path, required_role)
                    return JsonResponse({"error": "Insufficient permissions"}, status=403)

                return view_func(request, *args, **kwargs)

            return wrapper

        return decorator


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

"""
Security middleware for House of Ravana.
Provides comprehensive security protections for API endpoints.
"""

import json
import logging
import time
from collections import defaultdict
from typing import Callable, Optional

from django.apps import apps
from django.conf import settings
from django.contrib.auth.models import User
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.utils.deprecation import MiddlewareMixin

from .auth import InputSanitizer, authenticate_bearer_token
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie.security")

# Request fields that name the account a caller is acting on. Every /api/cassie
# view scopes its data to exactly one of these, so a mismatch means the caller is
# reaching for somebody else's record.
OWNERSHIP_FIELDS = ("user_id", "userId", "userid")

# Detail routes are keyed by a record id instead of an account id, so the account
# check above cannot see them. These views looked their record straight up by
# primary key, which let any authenticated user read or rewrite somebody else's
# private row just by knowing (or guessing) its UUID. Keyed by view name because
# two different views share the kwarg name "signal_id".
#
#   view name -> (model, url kwarg holding the id, owner fields)
#
# A single owner field means "only this account". Several fields mean the record
# belongs to those accounts as a group (either may act on it).
RECORD_OWNERS = {
    "memory_detail":                  ("LivingMemory", "memory_id", ("user",)),
    "legacy_book_detail":             ("LegacyBook", "book_id", ("user",)),
    "onboarding_journey_detail":      ("OnboardingJourney", "journey_id", ("user",)),
    "burnout_indicator_detail":       ("BurnoutIndicator", "indicator_id", ("user",)),
    "loneliness_signal_detail":       ("LonelinessSignal", "signal_id", ("user",)),
    "overwhelm_signal_detail":        ("OverwhelmSignal", "signal_id", ("user",)),
    "update_quest_progress":          ("UserQuest", "quest_id", ("user",)),
    "complete_quest":                 ("UserQuest", "quest_id", ("user",)),
    "companion_match_detail":         ("CompanionMatch", "match_id", ("user_a", "user_b")),
    "relationship_detail":            ("MentorshipRelationship", "relationship_id", ("mentor", "mentee")),
    "legacy_project_detail":          ("LegacyProject", "project_id", ("creator", "successor")),
}

# Records that are shared rather than private, so they are deliberately NOT gated
# here: SupportResource (a catalogue), Guild and CommunityEvent (community
# objects with their own membership rules) and KingdomAchievement (owned by a
# Kingdom). Ownership for those is a product decision, not an audit fix.
SHARED_RECORD_VIEWS = frozenset({
    "guild_detail", "guild_join", "world_event_detail",
    "kingdom_achievement_detail", "support_resource_usage",
})


class SecurityMiddleware(MiddlewareMixin):
    """Adds security headers and validates incoming requests."""

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
        # Answer browser CORS preflights directly with 200 so they never reach
        # method-restricted views (a 405 preflight makes browsers abort the
        # actual request). Headers are attached in process_response below.
        if (
            request.method == "OPTIONS"
            and request.META.get("HTTP_ORIGIN")
            and request.META.get("HTTP_ACCESS_CONTROL_REQUEST_METHOD")
        ):
            return HttpResponse(status=200)

        if request.path.startswith("/api/cassie/health"):
            return None

        content_length = request.META.get("CONTENT_LENGTH", "0")
        try:
            if content_length and int(content_length) > getattr(settings, "MAX_REQUEST_SIZE", 10 * 1024 * 1024):
                logger.warning("Request too large: %s bytes from %s", content_length, request.META.get("REMOTE_ADDR"))
                return JsonResponse({"error": "Request too large"}, status=413)
        except (ValueError, TypeError):
            pass

        if request.method in ["POST", "PUT", "PATCH", "DELETE"]:
            content_type = request.META.get("CONTENT_TYPE", "")
            content_type_lower = content_type.lower()
            if content_type and "application/json" not in content_type_lower and "application/x-www-form-urlencoded" not in content_type_lower and "multipart/form-data" not in content_type_lower:
                logger.warning("Invalid content type: %s from %s", content_type, request.META.get("REMOTE_ADDR"))
                return JsonResponse({"error": "Invalid content type. Only application/json or form data is allowed"}, status=415)

        suspicious_patterns = ["<script", "javascript:", "onload=", "onerror=", "eval(", "exec(", "system(", "shell_exec", "passthru(", "file_get_contents", "base64_decode"]
        request_body = request.body.decode("utf-8", errors="ignore").lower()
        for pattern in suspicious_patterns:
            if pattern in request_body:
                logger.warning("Suspicious pattern detected: %s from %s", pattern, request.META.get("REMOTE_ADDR"))
                return JsonResponse({"error": "Invalid request"}, status=400)

        return None

    def process_response(self, request: HttpRequest, response: HttpResponse) -> HttpResponse:
        security_headers = getattr(settings, "SECURITY_HEADERS", {})
        for header, value in security_headers.items():
            response[header] = value

        origin = request.META.get("HTTP_ORIGIN")
        allowed_origins = getattr(settings, "CORS_ALLOWED_ORIGINS", [])
        if request.method == "OPTIONS" and origin in allowed_origins:
            # Preflight response for an allowed origin.
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            response["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-CSRFToken, X-Requested-With"
            response["Access-Control-Allow-Credentials"] = "true"
            response["Access-Control-Max-Age"] = "86400"
        elif origin in allowed_origins:
            # Actual cross-origin responses must also carry ACAO, otherwise
            # browsers block them even after a successful preflight.
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Credentials"] = "true"
        if origin:
            response.setdefault("Vary", "Origin")

        response["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        if "Server" in response:
            del response["Server"]
        return response


class CSRFProtectionMiddleware(MiddlewareMixin):
    """Enforces CSRF protection for browser-origin state-changing requests."""

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
        if request.method in {"GET", "HEAD", "OPTIONS"}:
            return None

        if request.path.startswith("/api/cassie/health") or request.path.startswith("/api/cassie/auth/"):
            return None

        if request.META.get("HTTP_AUTHORIZATION", "").startswith("Bearer "):
            return None

        csrf_token = request.META.get("HTTP_X_CSRFTOKEN") or request.POST.get("csrfmiddlewaretoken")
        if not csrf_token or csrf_token != request.COOKIES.get("hor_csrftoken"):
            logger.warning("CSRF validation failed for %s", request.path)
            return JsonResponse({"error": "CSRF validation failed"}, status=403)
        return None


class RateLimitMiddleware(MiddlewareMixin):
    """Rate limiting middleware to prevent abuse."""

    def __init__(self, get_response: Callable):
        super().__init__(get_response)
        self.get_response = get_response
        self.requests = defaultdict(list)
        self.enabled = not settings.DEBUG

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
        if not self.enabled:
            return None

        if request.path.startswith("/api/cassie/health"):
            return None

        client_id = self._get_client_id(request)
        if self._is_rate_limited(client_id):
            logger.warning("Rate limit exceeded for %s", client_id)
            return JsonResponse({"error": "Rate limit exceeded. Please try again later."}, status=429)
        return None

    def _get_client_id(self, request: HttpRequest) -> str:
        if hasattr(request, "user") and getattr(request.user, "is_authenticated", False):
            return f"user:{request.user.id}"

        x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
        ip = x_forwarded_for.split(",")[0].strip() if x_forwarded_for else request.META.get("REMOTE_ADDR", "unknown")
        return f"ip:{ip}"

    def _is_rate_limited(self, client_id: str) -> bool:
        now = time.time()
        window = getattr(settings, "RATE_LIMIT_WINDOW", 60)
        max_requests = getattr(settings, "RATE_LIMIT_REQUESTS", 100)

        self.requests[client_id] = [timestamp for timestamp in self.requests[client_id] if now - timestamp < window]
        if len(self.requests[client_id]) >= max_requests:
            return True

        self.requests[client_id].append(now)
        return False


class InputValidationMiddleware(MiddlewareMixin):
    """Validates JSON payloads and sanitizes request data."""

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
        if request.method == "GET" or request.path.startswith("/api/cassie/health"):
            return None

        if request.method in ["POST", "PUT", "PATCH", "DELETE"] and request.body:
            try:
                payload = json.loads(request.body.decode("utf-8", errors="ignore"))
                if not isinstance(payload, dict):
                    payload = {}
            except (json.JSONDecodeError, ValueError):
                content_type = request.META.get("CONTENT_TYPE", "")
                content_type_lower = content_type.lower()
                if "application/x-www-form-urlencoded" in content_type_lower or "multipart/form-data" in content_type_lower:
                    payload = request.POST.dict()
                else:
                    logger.warning("Invalid JSON payload from %s", request.META.get("REMOTE_ADDR"))
                    return JsonResponse({"error": "Invalid JSON payload"}, status=400)

            request.sanitized_payload = InputSanitizer.sanitize_json(payload)

        return None

    def process_response(self, request: HttpRequest, response: HttpResponse) -> HttpResponse:
        # Only mask genuine 500s. Deliberate 5xx codes (e.g. the 503 returned when
        # the OpenAI call fails) carry a meaningful, already-sanitised error message
        # and must reach the client unchanged; rewriting them all to 500 hid the
        # upstream outage and told the user to retry a service that was down.
        if response.status_code == 500:
            logger.error("Server error on %s: %s", request.path, response.content)
            return JsonResponse({"error": "Internal server error"}, status=500)
        return response


class AuthenticationMiddleware(MiddlewareMixin):
    """Validates JWT bearer tokens and attaches authenticated users to requests."""

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
        if not request.path.startswith("/api/cassie/"):
            return None

        if request.path.startswith("/api/cassie/health") or request.path.startswith("/api/cassie/auth/"):
            return None

        if request.method == "OPTIONS":
            return None

        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if not auth_header:
            logger.warning("Missing authentication for %s", request.path)
            return JsonResponse({"error": "Authentication required"}, status=401)

        if not auth_header.startswith("Bearer "):
            return JsonResponse({"error": "Invalid authorization header"}, status=401)

        auth_result = authenticate_bearer_token(auth_header[7:].strip())
        if not auth_result:
            return JsonResponse({"error": "Invalid or expired token"}, status=401)

        request.user, payload = auth_result
        request.auth_payload = payload
        return None

    def process_view(self, request: HttpRequest, view_func, view_args, view_kwargs) -> Optional[HttpResponse]:
        """Block cross-account access before the view resolves its own user.

        Views accept the target account as a path segment, query parameter or JSON
        field and then look it up with resolve_user_identifier(). Without a
        comparison against the authenticated caller, any logged-in user could read
        or write another user's memories, wellbeing history and legacy records, so
        the check lives here rather than in every view.
        """
        if not request.path.startswith("/api/cassie/"):
            return None

        user = getattr(request, "user", None)
        if user is None or not getattr(user, "is_authenticated", False):
            return None

        # is_staff is only ever set in the database, never from a bearer token.
        if user.is_staff or user.is_superuser:
            return None

        for identifier in self._claimed_identifiers(request, view_kwargs or {}):
            owner = resolve_user_identifier(identifier)
            if owner is None or owner.pk != user.pk:
                logger.warning(
                    "Blocked cross-user access: user %s requested account %s via %s",
                    user.pk,
                    identifier,
                    request.path,
                )
                return JsonResponse({"error": "Forbidden"}, status=403)

        denied = self._check_record_ownership(request, view_func, view_kwargs or {}, user)
        if denied is not None:
            return denied
        return None

    @staticmethod
    def _check_record_ownership(request: HttpRequest, view_func, view_kwargs: dict, user) -> Optional[HttpResponse]:
        """Block access to a private record that belongs to a different account."""
        view_name = getattr(view_func, "__name__", "")
        if view_name in SHARED_RECORD_VIEWS:
            return None

        rule = RECORD_OWNERS.get(view_name)
        if rule is None:
            return None

        model_name, id_kwarg, owner_fields = rule
        record_id = view_kwargs.get(id_kwarg)
        if record_id in (None, ""):
            return None

        try:
            model = apps.get_model("cassie", model_name)
            record = model.objects.filter(pk=record_id).first()
        except Exception:
            # Unknown model or bad id: leave it to the view to answer 404.
            logger.warning("Ownership check skipped for %s (%s)", view_name, model_name)
            return None

        if record is None:
            return None

        owners = []
        for field in owner_fields:
            value = getattr(record, field + "_id", None) if hasattr(record, field + "_id") else getattr(record, field, None)
            if value is not None:
                owners.append(value.pk if hasattr(value, "pk") else value)

        if user.pk not in owners:
            logger.warning(
                "Blocked cross-user record access: user %s -> %s(%s) via %s",
                user.pk,
                model_name,
                record_id,
                request.path,
            )
            return JsonResponse({"error": "Forbidden"}, status=403)
        return None

    @staticmethod
    def _claimed_identifiers(request: HttpRequest, view_kwargs: dict) -> list:
        """Collect every account identifier supplied by the caller."""
        found = []

        for key in OWNERSHIP_FIELDS:
            value = view_kwargs.get(key)
            if value not in (None, ""):
                found.append(value)

        for key in OWNERSHIP_FIELDS:
            value = request.GET.get(key)
            if value not in (None, ""):
                found.append(value)

        if request.method not in {"GET", "HEAD", "OPTIONS"}:
            try:
                body = request.body
            except Exception:
                # Streamed or already-consumed uploads; nothing further to inspect.
                body = b""
            if body:
                try:
                    payload = json.loads(body.decode("utf-8", errors="ignore"))
                except (json.JSONDecodeError, ValueError):
                    payload = None
                if isinstance(payload, dict):
                    for key in OWNERSHIP_FIELDS:
                        value = payload.get(key)
                        if isinstance(value, (str, int)) and value != "":
                            found.append(value)

        return found

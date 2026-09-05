"""
Security middleware for House of Ravana.
Provides comprehensive security protections for API endpoints.
"""

import json
import logging
import time
from collections import defaultdict
from typing import Callable, Optional

from django.conf import settings
from django.contrib.auth.models import User
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.utils.deprecation import MiddlewareMixin

from .auth import InputSanitizer, authenticate_bearer_token

logger = logging.getLogger("cassie.security")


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
        if response.status_code >= 500:
            logger.error("Server error on %s: %s", request.path, response.content)
            return JsonResponse({"error": "Internal server error"}, status=500)
        return response


class AuthenticationMiddleware(MiddlewareMixin):
    """Validates JWT bearer tokens and attaches authenticated users to requests."""

    def process_request(self, request: HttpRequest) -> Optional[HttpResponse]:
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

# Developer: Nawfal Aadil S (Co-Founder)
"""Security headers, CSRF protection, rate limiting, and payload validation middleware."""

from __future__ import annotations

import json
import logging
import re
import uuid

from fastapi import Request
from fastapi.responses import JSONResponse, Response
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.cache import cache_rate_limit
from app.core.config import settings
from app.core.security import InputSanitizer, get_client_ip

logger = logging.getLogger("cassie.security")

SUSPICIOUS_PATTERNS = (
    "<script",
    "javascript:",
    "onload=",
    "onerror=",
    "eval(",
    "exec(",
    "system(",
    "shell_exec",
    "passthru(",
    "file_get_contents",
    "base64_decode",
)


def _is_health_or_docs(path: str) -> bool:
    return (
        path.startswith("/health")
        or path.startswith("/api/cassie/health")
        or path.startswith("/api/v1/health")
        or path in {"/docs", "/redoc", "/openapi.json"}
    )


def _is_auth_route(path: str) -> bool:
    return path.startswith("/api/cassie/auth/") or path.startswith("/api/v1/auth/")


class SecurityPipelineMiddleware(BaseHTTPMiddleware):
    """Enforces request size limits, content-type, XSS/injection pattern blocks, CSRF, rate limit, and security headers."""

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        method = request.method.upper()
        raw_req_id = request.headers.get("x-request-id", "").strip()
        request_id = raw_req_id if re.fullmatch(r"[A-Za-z0-9_-]{8,64}", raw_req_id) else uuid.uuid4().hex[:16]
        request.state.request_id = request_id

        # Skip strict API checks on docs/health/OPTIONS
        if method != "OPTIONS" and not _is_health_or_docs(path):
            # 1. Size limit check
            content_length = request.headers.get("content-length", "0")
            try:
                if content_length and int(content_length) > settings.MAX_REQUEST_SIZE:
                    logger.warning("Request too large: %s bytes", content_length)
                    return JSONResponse({"error": "Request too large"}, status_code=413)
            except (ValueError, TypeError):
                pass

            # 2. Content-Type & suspicious payload check
            if method in {"POST", "PUT", "PATCH", "DELETE"}:
                content_type = request.headers.get("content-type", "").lower()
                if (
                    content_type
                    and "application/json" not in content_type
                    and "application/x-www-form-urlencoded" not in content_type
                    and "multipart/form-data" not in content_type
                ):
                    return JSONResponse(
                        {"error": "Invalid content type. Only application/json or form data is allowed"},
                        status_code=415,
                    )

                body_bytes = await request.body()
                if len(body_bytes) > settings.MAX_REQUEST_SIZE:
                    logger.warning("Request body too large: %s bytes", len(body_bytes))
                    return JSONResponse({"error": "Request too large"}, status_code=413)
                if body_bytes and "multipart/form-data" not in content_type:
                    decoded_lower = body_bytes.decode("utf-8", errors="ignore").lower()
                    for pattern in SUSPICIOUS_PATTERNS:
                        if pattern in decoded_lower:
                            logger.warning("Suspicious pattern detected: %s", pattern)
                            return JSONResponse({"error": "Invalid request"}, status_code=400)

                    if "application/json" in content_type or not content_type:
                        try:
                            parsed = json.loads(body_bytes.decode("utf-8", errors="ignore"))
                            if isinstance(parsed, dict):
                                request.state.sanitized_payload = InputSanitizer.sanitize_json(parsed, max_length=10000)
                        except (json.JSONDecodeError, ValueError):
                            return JSONResponse({"error": "Invalid JSON payload"}, status_code=400)

            # 3. CSRF protection for cookie-backed browser calls (Bearer JWT callers bypass)
            if method not in {"GET", "HEAD", "OPTIONS"} and not _is_auth_route(path):
                auth_header = request.headers.get("authorization", "")
                has_auth_cookies = bool(request.cookies.get("refresh_token") or request.cookies.get("hor_csrftoken"))
                if not auth_header.startswith("Bearer ") and has_auth_cookies:
                    csrf_header = request.headers.get("x-csrftoken")
                    csrf_cookie = request.cookies.get("hor_csrftoken")
                    if not csrf_header or csrf_header != csrf_cookie:
                        logger.warning("CSRF validation failed for %s", path)
                        return JSONResponse({"error": "CSRF validation failed"}, status_code=403)

            # 4. Global rate limiting (always active outside unit tests, even if DEBUG=True)
            if not settings.TESTING:
                client_ip = get_client_ip(request)
                if cache_rate_limit(
                    f"rl:global:ip:{client_ip}",
                    settings.RATE_LIMIT_REQUESTS,
                    settings.RATE_LIMIT_WINDOW,
                ):
                    return JSONResponse(
                        {"error": "Rate limit exceeded. Please try again later."},
                        status_code=429,
                    )

        response = await call_next(request)

        # Attach security & correlation headers
        response.headers["X-Request-ID"] = request_id
        for header, value in settings.SECURITY_HEADERS.items():
            response.headers[header] = value
        if path.startswith(("/docs", "/redoc")):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; "
                "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "img-src 'self' data: https://fastapi.tiangolo.com; "
                "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
            )
        else:
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        if "server" in response.headers:
            del response.headers["server"]
        return response

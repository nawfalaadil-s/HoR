import json
import logging
import os
import uuid
import urllib.error
import urllib.parse
import urllib.request
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .auth import (
    AuthorizationManager,
    InputSanitizer,
    JWTManager,
    authenticate_api,
    cache_rate_limit,
    get_client_ip,
    is_user_banned,
)
from .models import SupabaseIdentity, UserPrivacyPreference
from .supabase_client import is_supabase_admin_configured, supabase_rest
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")
security_logger = logging.getLogger("cassie.security")


def _get_request_payload(request):
    content_type = request.META.get("CONTENT_TYPE", "")
    content_type_lower = content_type.lower()

    if "application/json" in content_type_lower:
        try:
            payload = json.loads(request.body.decode("utf-8", errors="ignore") or "{}")
            if isinstance(payload, dict):
                return payload
        except (json.JSONDecodeError, ValueError):
            pass

    if "application/x-www-form-urlencoded" in content_type_lower or "multipart/form-data" in content_type_lower:
        return request.POST.dict()

    if request.body:
        try:
            payload = json.loads(request.body.decode("utf-8", errors="ignore") or "{}")
            if isinstance(payload, dict):
                return payload
        except (json.JSONDecodeError, ValueError):
            pass

    return {}


# ── Config ────────────────────────────────────────────────────────────────────
OPENAI_API_KEY   = os.environ.get("OPENAI_API_KEY", "")
SUPABASE_URL     = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY     = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
MODEL            = "gpt-4o-mini"
MAX_HISTORY      = 10   # messages kept per session (last N)
CONTEXT_PAIRS    = 5    # last N user/assistant pairs sent to OpenAI
RATE_LIMIT       = int(os.environ.get("CASSIE_RATE_LIMIT", "10"))  # requests per minute per user
RATE_WINDOW      = 60   # seconds
DAILY_CAP        = int(os.environ.get("CASSIE_DAILY_LIMIT", "100"))  # cost control: max requests/day/user
MAX_MESSAGE_LENGTH = 2000  # Maximum message length to prevent abuse

SYSTEM_PROMPT = (
    "You are Cassie, a warm, smart, and upbeat AI companion built into House of Ravana — "
    "a community-first social platform for India.\n\n"
    "Your personality:\n"
    "• Friendly and encouraging, never condescending\n"
    "• Concise: prefer short paragraphs over long walls of text\n"
    "• Use occasional emojis but don't overdo it\n\n"
    "You help users with:\n"
    "• Navigating House of Ravana features (posts, followers, messages, quests, achievements)\n"
    "• Privacy and safety questions about the platform (never claim end-to-end encryption where not implemented)\n"
    "• General knowledge and conversational support\n"
    "• Creative prompts, brainstorming, and writing help\n\n"
    "Safety boundaries (STRICT):\n"
    "• You are an AI companion powered by OpenAI, NOT a licensed doctor, psychologist, psychiatrist, "
    "therapist, or medical professional. Never diagnose conditions, prescribe treatment, or claim "
    "clinical credentials.\n"
    "• If a user expresses self-harm, suicidal thoughts, or severe crisis, respond empathetically, "
    "encourage reaching out to trusted people or qualified professionals, and share real crisis "
    "resources (in India: Tele-MANAS 14416 / 1800-891-4416, Kiran 1800-599-0019, emergency 112; "
    "outside India: local emergency services or findahelpline.com).\n\n"
    "IMPORTANT: Detect the language of the user's message and reply in that exact same language. "
    "If the user writes in Hindi, reply in Hindi. If in English, reply in English. "
    "If mixed, match the dominant language.\n\n"
    "Keep responses under 200 words unless the user asks for detail. "
    "Never make up platform statistics."
)

def _is_rate_limited(user_id: str) -> bool:
    return cache_rate_limit(f"rl:cassie:{user_id}", RATE_LIMIT, RATE_WINDOW)


def _is_daily_capped(user_id: str) -> bool:
    return cache_rate_limit(f"rl:cassie_daily:{user_id}", DAILY_CAP, 86400)


def _get_cassie_privacy_settings(user: User, owner_uuid: str | None) -> tuple[bool, int]:
    """Return (memory_consent, retention_days) from local pref or Supabase profile."""
    pref, _ = UserPrivacyPreference.objects.get_or_create(user=user)
    memory_consent = bool(pref.cassie_memory_consent)
    retention_days = int(pref.cassie_retention_days or 30)

    if owner_uuid and is_supabase_admin_configured():
        encoded = urllib.parse.quote(owner_uuid, safe="")
        rows = _supabase_request(
            "GET",
            f"profiles?user_id=eq.{encoded}&select=cassie_memory_consent,cassie_retention_days",
        )
        if isinstance(rows, list) and rows:
            row = rows[0]
            if "cassie_memory_consent" in row:
                memory_consent = bool(row["cassie_memory_consent"])
            if isinstance(row.get("cassie_retention_days"), int) and 1 <= row["cassie_retention_days"] <= 365:
                retention_days = int(row["cassie_retention_days"])
    return memory_consent, max(1, min(retention_days, 365))


# ── Supabase helpers ──────────────────────────────────────────────────────────

def _canonical_user_uuid(request) -> str | None:
    """Return the authenticated caller's Supabase UUID, or None if there is none.

    cassie_chats.user_id is a uuid column while request.user.id is Django's integer
    primary key, so the two must never be interchanged: writing the integer pk made
    every save fail with 22P02 "invalid input syntax for type uuid". The canonical
    value comes from the already-verified token claims, falling back to the
    SupabaseIdentity bridge that the auth layer already maintains, so this adds no
    new authentication path.
    """
    payload = getattr(request, "auth_payload", None) or {}
    candidate = payload.get("supabase_user_id") or payload.get("sub")
    if candidate:
        try:
            return str(uuid.UUID(str(candidate)))
        except (TypeError, ValueError, AttributeError):
            logger.warning("[cassie] token subject is not a UUID; falling back to identity lookup")

    identity = SupabaseIdentity.objects.filter(user_id=request.user.pk).only("supabase_user_id").first()
    return str(identity.supabase_user_id) if identity else None


def _supabase_request(method: str, path: str, body=None):
    status, data = supabase_rest(method, path, body=body)
    if status is None or status >= 400:
        return None
    return data


def _load_history(user_id: str, session_id: str, retention_days: int = 30) -> list:
    if not user_id:
        logger.error("[cassie] history requested without a Supabase user id")
        return []
    encoded_uid = urllib.parse.quote(str(user_id), safe="")
    encoded_sid = urllib.parse.quote(str(session_id), safe="")
    cutoff = (timezone.now() - timedelta(days=max(1, min(retention_days, 365)))).isoformat()
    encoded_cutoff = urllib.parse.quote(cutoff, safe="")
    # Enforce retention window and prune expired history opportunistically
    _supabase_request(
        "DELETE",
        f"cassie_chats?user_id=eq.{encoded_uid}&created_at=lt.{encoded_cutoff}",
    )
    rows = _supabase_request(
        "GET",
        f"cassie_chats?user_id=eq.{encoded_uid}&session_id=eq.{encoded_sid}"
        f"&created_at=gte.{encoded_cutoff}&order=created_at.asc&limit={MAX_HISTORY}",
    )
    if not rows:
        return []
    return [{"role": r["role"], "content": r["content"]} for r in rows]


def _delete_history(user_id: str, session_id: str | None = None) -> bool:
    if not user_id:
        return False
    encoded_uid = urllib.parse.quote(str(user_id), safe="")
    path = f"cassie_chats?user_id=eq.{encoded_uid}"
    if session_id:
        encoded_sid = urllib.parse.quote(str(session_id), safe="")
        path = f"{path}&session_id=eq.{encoded_sid}"
    status, _ = supabase_rest("DELETE", path)
    return status is not None and status < 400


def _save_message(user_id: str, session_id: str, role: str, content: str) -> bool:
    """Persist one message. Returns False when the write did not happen."""
    if not user_id:
        logger.error("[cassie] refusing to persist %s message with no Supabase user id", role)
        return False
    rows = _supabase_request("POST", "cassie_chats", {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "session_id": session_id,
        "role": role,
        "content": content,
    })
    if rows is None:
        return False
    return True


# ── OpenAI call ───────────────────────────────────────────────────────────────

def _openai_chat(messages: list) -> str:
    payload = json.dumps({
        "model": MODEL,
        "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + messages,
        "max_tokens": 1024,
        "temperature": 0.7,
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:  # nosec B310 - hardcoded https OpenAI endpoint
        data = json.loads(resp.read())
    return data["choices"][0]["message"]["content"].strip()


# ── Auth Views ───────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def auth_register(request):
    """Register a new user and return JWT tokens (when local auth is enabled)."""
    if not getattr(settings, "ALLOW_LOCAL_DJANGO_AUTH", True):
        return JsonResponse({"error": "Local registration is disabled. Sign up with Supabase."}, status=403)

    body = _get_request_payload(request)

    username = InputSanitizer.sanitize_username(body.get("username", ""))
    email = InputSanitizer.sanitize_email(body.get("email", ""))
    password = InputSanitizer.sanitize_string(body.get("password", ""), max_length=256)

    if not username:
        return JsonResponse({"error": "username is required"}, status=400)
    if not email:
        return JsonResponse({"error": "email is required"}, status=400)
    if not password:
        return JsonResponse({"error": "password is required"}, status=400)

    try:
        validate_password(password, user=User(username=username, email=email))
    except ValidationError as exc:
        return JsonResponse({"error": "; ".join(exc.messages)}, status=400)

    if User.objects.filter(username=username).exists():
        return JsonResponse({"error": "Username already taken"}, status=409)
    if User.objects.filter(email=email).exists():
        return JsonResponse({"error": "Email already registered"}, status=409)

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
    )
    user.is_active = True
    user.save()

    roles = ["user"]
    access_token = JWTManager.create_access_token(user.id, user.username, roles)
    refresh_token = JWTManager.create_refresh_token(user.id)

    response = JsonResponse({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_in": getattr(settings, "JWT_ACCESS_TOKEN_EXPIRY", 3600),
        "token_type": "bearer",
        "user": {"id": user.id, "username": user.username, "email": user.email, "roles": roles},
    }, status=201)
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400),
    )
    response.set_cookie("hor_csrftoken", get_token(request), httponly=False, secure=not settings.DEBUG, samesite="Lax")
    return response


@csrf_exempt
@require_http_methods(["POST"])
def auth_login(request):
    if not getattr(settings, "ALLOW_LOCAL_DJANGO_AUTH", True):
        return JsonResponse({"error": "Local login is disabled. Sign in with Supabase."}, status=403)

    body = _get_request_payload(request)
    client_ip = get_client_ip(request)

    username = InputSanitizer.sanitize_username(body.get("username", ""))
    password = InputSanitizer.sanitize_string(body.get("password", ""), max_length=256)
    if not username or not password:
        return JsonResponse({"error": "username and password are required"}, status=400)

    if cache_rate_limit(f"rl:login_ip:{client_ip}", 20, 300):
        security_logger.warning("Login IP throttle triggered for %s", client_ip)
        return JsonResponse({"error": "Too many login attempts. Please wait before retrying."}, status=429)

    fail_key = f"login_fail:{username}"
    fail_count = cache.get(fail_key) or 0
    if fail_count >= 5:
        security_logger.warning("Suspicious repeated login failures for account=%s ip=%s", username, client_ip)
        return JsonResponse({"error": "Account temporarily throttled due to failed login attempts."}, status=429)

    user = authenticate(request, username=username, password=password)
    if not user:
        cache.set(fail_key, fail_count + 1, timeout=300)
        security_logger.warning("Failed login attempt for account=%s ip=%s count=%s", username, client_ip, fail_count + 1)
        return JsonResponse({"error": "Invalid credentials"}, status=401)

    if is_user_banned(user):
        security_logger.warning("Banned account login attempt account=%s ip=%s", username, client_ip)
        return JsonResponse({"error": "Account suspended"}, status=403)

    cache.delete(fail_key)
    login(request, user)
    roles = AuthorizationManager.get_user_roles(user)
    access_token = JWTManager.create_access_token(user.id, user.username, roles)
    refresh_token = JWTManager.create_refresh_token(user.id)

    response = JsonResponse({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_in": getattr(settings, "JWT_ACCESS_TOKEN_EXPIRY", 3600),
        "token_type": "bearer",
        "user": {"id": user.id, "username": user.username, "roles": roles},
    })
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400),
    )
    response.set_cookie("hor_csrftoken", get_token(request), httponly=False, secure=not settings.DEBUG, samesite="Lax")
    return response


@csrf_exempt
@require_http_methods(["POST"])
def auth_refresh(request):
    body = _get_request_payload(request)

    refresh_token = body.get("refresh_token") or request.COOKIES.get("refresh_token")
    if not refresh_token:
        return JsonResponse({"error": "Refresh token required"}, status=400)

    result = JWTManager.refresh_access_token(refresh_token)
    if not result:
        return JsonResponse({"error": "Invalid or expired refresh token"}, status=401)

    response = JsonResponse(result)
    response.set_cookie(
        "refresh_token",
        result["refresh_token"],
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=getattr(settings, "JWT_REFRESH_TOKEN_EXPIRY", 86400),
    )
    return response


@csrf_exempt
@require_http_methods(["POST"])
def auth_logout(request):
    body = _get_request_payload(request)
    refresh_tokens = {
        token for token in (body.get("refresh_token"), request.COOKIES.get("refresh_token"))
        if isinstance(token, str) and token
    }
    for refresh_token in refresh_tokens:
        JWTManager.revoke_refresh_token(refresh_token)
    logout(request)
    response = JsonResponse({"success": True})
    response.delete_cookie("refresh_token")
    return response


@require_http_methods(["GET"])
@authenticate_api
def auth_me(request):
    if is_user_banned(request.user, getattr(request, "auth_payload", None)):
        return JsonResponse({"error": "Account suspended"}, status=403)
    roles = AuthorizationManager.get_user_roles(request.user, request)
    return JsonResponse({"user": {"id": request.user.id, "username": request.user.username, "roles": roles}})


@require_http_methods(["GET"])
def auth_csrf(request):
    return JsonResponse({"csrfToken": get_token(request)})


# ── View ──────────────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST", "DELETE"])
@authenticate_api
def chat(request):
    owner_uuid = _canonical_user_uuid(request)
    memory_consent, retention_days = _get_cassie_privacy_settings(request.user, owner_uuid)

    if request.method == "DELETE":
        body = _get_request_payload(request)
        session_id = InputSanitizer.sanitize_string(
            request.GET.get("session_id") or body.get("session_id") or "",
            max_length=128,
        )
        if not owner_uuid:
            return JsonResponse({"deleted": True, "session_id": session_id or None})
        if not _delete_history(owner_uuid, session_id or None):
            return JsonResponse({"error": "Failed to delete Cassie conversation history."}, status=502)
        return JsonResponse({"deleted": True, "session_id": session_id or None})

    if request.method == "GET":
        claimed = request.GET.get("user_id", "")
        session_id = request.GET.get("session_id", "")
        if not claimed or not session_id:
            return JsonResponse({
                "history": [],
                "memory_consent": memory_consent,
                "retention_days": retention_days,
            })

        # The lookup below is scoped to a single account, so the identifier the
        # caller supplied has to be checked against the session first.
        owner = resolve_user_identifier(claimed)
        if owner is None or owner.pk != request.user.pk:
            logger.warning(
                "[cassie] blocked cross-user history read: user %s asked for account %s",
                request.user.pk,
                claimed,
            )
            return JsonResponse({"error": "Forbidden"}, status=403)

        if not owner_uuid:
            logger.error("[cassie] no Supabase identity for user %s; history unavailable", request.user.pk)
            return JsonResponse({
                "history": [],
                "memory_consent": memory_consent,
                "retention_days": retention_days,
            })
        if not memory_consent:
            return JsonResponse({
                "history": [],
                "memory_consent": False,
                "retention_days": retention_days,
            })
        return JsonResponse({
            "history": _load_history(owner_uuid, session_id, retention_days=retention_days),
            "memory_consent": memory_consent,
            "retention_days": retention_days,
        })

    body = _get_request_payload(request)

    user_id = InputSanitizer.sanitize_string(body.get("user_id", ""))
    session_id = InputSanitizer.sanitize_string(body.get("session_id") or str(uuid.uuid4()))
    user_msg = InputSanitizer.sanitize_string(body.get("message", ""), max_length=MAX_MESSAGE_LENGTH)

    if not getattr(request, "user", None) or not getattr(request.user, "is_authenticated", False):
        return JsonResponse({"error": "Authentication required. Please log in to use Cassie."}, status=401)

    if user_id:
        # Resolve the claimed id the same way the rest of the API does. Comparing it
        # directly against request.user.id rejected every caller that passed the
        # Supabase UUID (the id form the frontend and every other endpoint use),
        # because request.user.id is the internal integer primary key.
        claimed = resolve_user_identifier(user_id)
        if claimed is None or claimed.pk != request.user.pk:
            return JsonResponse({"error": "User mismatch"}, status=403)
    if not user_msg:
        return JsonResponse({"error": "message is required"}, status=400)

    if len(user_msg) > MAX_MESSAGE_LENGTH:
        return JsonResponse({"error": f"Message too long. Maximum length is {MAX_MESSAGE_LENGTH} characters."}, status=400)

    user_id_str = str(request.user.pk)
    if _is_rate_limited(user_id_str):
        return JsonResponse({"error": "Rate limit exceeded. Please wait a moment before sending another message."}, status=429)
    if _is_daily_capped(user_id_str):
        return JsonResponse({"error": "Daily Cassie usage limit reached. Please try again tomorrow."}, status=429)

    # cassie_chats.user_id is a uuid column, so history and persistence both key off
    # the caller's Supabase UUID rather than the Django integer primary key.
    if owner_uuid and memory_consent:
        history = _load_history(owner_uuid, session_id, retention_days=retention_days)
    else:
        history = []
    history.append({"role": "user", "content": user_msg})
    context = history[-(CONTEXT_PAIRS * 2):]

    if not OPENAI_API_KEY:
        # No placeholder reply here either: a 503 that carries a canned "thinking"
        # string reads as a working answer to the user even though nothing ran.
        return JsonResponse({"error": "OpenAI API key not configured."}, status=503)

    try:
        reply = _openai_chat(context)
    except Exception as exc:
        # Surfaced as an error rather than a fabricated reply: returning 200 here
        # made the client render a canned message while silently discarding
        # everything the user actually sent.
        logger.error("[cassie] OpenAI call failed: %s", exc, exc_info=True)
        return JsonResponse({"error": "Cassie is unavailable right now. Please try again."}, status=503)

    stored = False
    if owner_uuid and memory_consent:
        user_saved = _save_message(owner_uuid, session_id, "user", user_msg)
        assistant_saved = _save_message(owner_uuid, session_id, "assistant", reply)
        stored = bool(user_saved and assistant_saved)
        if not user_saved:
            logger.error("[cassie] user message NOT persisted for session %s", session_id)
        if not assistant_saved:
            logger.error("[cassie] assistant reply NOT persisted for session %s", session_id)

    return JsonResponse({
        "reply": reply,
        "session_id": session_id,
        "stored": stored,
        "memory_consent": memory_consent,
        "retention_days": retention_days,
        "ai_provider": f"OpenAI ({MODEL})",
    })

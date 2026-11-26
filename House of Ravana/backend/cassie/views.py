import json
import logging
import os
import time
import uuid
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import datetime, timedelta

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .auth import InputSanitizer, JWTManager, authenticate_api
from .models import SupabaseIdentity
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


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
MAX_MESSAGE_LENGTH = 2000  # Maximum message length to prevent abuse

SYSTEM_PROMPT = (
    "You are Cassie, a warm, smart, and upbeat AI companion built into AnKing — "
    "a privacy-first social platform for India.\n\n"
    "Your personality:\n"
    "• Friendly and encouraging, never condescending\n"
    "• Concise: prefer short paragraphs over long walls of text\n"
    "• Use occasional emojis but don't overdo it\n\n"
    "You help users with:\n"
    "• Navigating AnKing features (posts, followers, messages, games, achievements)\n"
    "• Privacy and safety questions about the platform\n"
    "• General knowledge and conversational support\n"
    "• Creative prompts, brainstorming, and writing help\n\n"
    "IMPORTANT: Detect the language of the user's message and reply in that exact same language. "
    "If the user writes in Hindi, reply in Hindi. If in English, reply in English. "
    "If mixed, match the dominant language.\n\n"
    "Keep responses under 200 words unless the user asks for detail. "
    "Never make up platform statistics."
)

# ── In-process rate limiter (resets on server restart; fine for single-process) ──
_rate_store: dict = defaultdict(list)  # user_id -> [timestamp, ...]


def _is_rate_limited(user_id: str) -> bool:
    now = time.time()
    timestamps = [t for t in _rate_store[user_id] if now - t < RATE_WINDOW]
    _rate_store[user_id] = timestamps
    if len(timestamps) >= RATE_LIMIT:
        return True
    _rate_store[user_id].append(now)
    return False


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
    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.error("[cassie] Supabase REST not configured; cannot reach %s", path)
        return None
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(
        url, data=data, method=method,
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        },
    )
    # Failures are reported rather than swallowed: a bare "return None" here made a
    # rejected write look identical to a successful one that stored nothing.
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else []
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        logger.error("[cassie] Supabase %s %s failed: HTTP %s %s", method, path, exc.code, detail)
        return None
    except Exception as exc:
        logger.error("[cassie] Supabase %s %s failed: %s", method, path, exc, exc_info=True)
        return None


def _load_history(user_id: str, session_id: str) -> list:
    if not user_id:
        logger.error("[cassie] history requested without a Supabase user id")
        return []
    rows = _supabase_request(
        "GET",
        f"cassie_chats?user_id=eq.{user_id}&session_id=eq.{session_id}"
        f"&order=created_at.asc&limit={MAX_HISTORY}",
    )
    if not rows:
        return []
    return [{"role": r["role"], "content": r["content"]} for r in rows]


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
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())
    return data["choices"][0]["message"]["content"].strip()


# ── Auth Views ───────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def auth_register(request):
    """Register a new user and return JWT tokens."""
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
    if len(password) < 8:
        return JsonResponse({"error": "password must be at least 8 characters"}, status=400)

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
    body = _get_request_payload(request)

    username = InputSanitizer.sanitize_username(body.get("username", ""))
    password = InputSanitizer.sanitize_string(body.get("password", ""), max_length=256)
    if not username or not password:
        return JsonResponse({"error": "username and password are required"}, status=400)

    user = authenticate(request, username=username, password=password)
    if not user or not user.is_active:
        return JsonResponse({"error": "Invalid credentials"}, status=401)

    login(request, user)
    roles = list(user.groups.values_list("name", flat=True)) or ["user"]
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
    roles = list(request.user.groups.values_list("name", flat=True)) or ["user"]
    return JsonResponse({"user": {"id": request.user.id, "username": request.user.username, "roles": roles}})


@require_http_methods(["GET"])
def auth_csrf(request):
    return JsonResponse({"csrfToken": get_token(request)})


# ── View ──────────────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def chat(request):
    if request.method == "GET":
        claimed = request.GET.get("user_id", "")
        session_id = request.GET.get("session_id", "")
        if not claimed or not session_id:
            return JsonResponse({"history": []})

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

        owner_uuid = _canonical_user_uuid(request)
        if not owner_uuid:
            logger.error("[cassie] no Supabase identity for user %s; history unavailable", request.user.pk)
            return JsonResponse({"history": []})
        return JsonResponse({"history": _load_history(owner_uuid, session_id)})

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
    if not hasattr(request, "user") or not getattr(request.user, "is_authenticated", False):
        user_id_str = ""
    if not user_id_str:
        return JsonResponse({"error": "Authentication required. Please log in to use Cassie."}, status=401)
    if _is_rate_limited(user_id_str):
        return JsonResponse({"error": "Rate limit exceeded. Please wait a moment before sending another message."}, status=429)

    # cassie_chats.user_id is a uuid column, so history and persistence both key off
    # the caller's Supabase UUID rather than the Django integer primary key.
    owner_uuid = _canonical_user_uuid(request)
    if owner_uuid:
        history = _load_history(owner_uuid, session_id)
    else:
        logger.error("[cassie] no Supabase identity for user %s; history unavailable", request.user.pk)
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

    if owner_uuid:
        if not _save_message(owner_uuid, session_id, "user", user_msg):
            logger.error("[cassie] user message NOT persisted for session %s", session_id)
        if not _save_message(owner_uuid, session_id, "assistant", reply):
            logger.error("[cassie] assistant reply NOT persisted for session %s", session_id)
    else:
        logger.error("[cassie] reply not persisted for session %s: no Supabase identity", session_id)

    return JsonResponse({"reply": reply, "session_id": session_id})

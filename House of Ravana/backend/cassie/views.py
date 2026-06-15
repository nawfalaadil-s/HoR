import json
import logging
import os
import time
import uuid
from collections import defaultdict
from datetime import datetime, timedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

import urllib.request
import urllib.error

logger = logging.getLogger("cassie")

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

def _supabase_request(method: str, path: str, body=None):
    if not SUPABASE_URL or not SUPABASE_KEY:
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
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.loads(resp.read())
    except Exception:
        return None


def _load_history(user_id: str, session_id: str) -> list:
    rows = _supabase_request(
        "GET",
        f"cassie_chats?user_id=eq.{user_id}&session_id=eq.{session_id}"
        f"&order=created_at.asc&limit={MAX_HISTORY}",
    )
    if not rows:
        return []
    return [{"role": r["role"], "content": r["content"]} for r in rows]


def _save_message(user_id: str, session_id: str, role: str, content: str):
    _supabase_request("POST", "cassie_chats", {
        "id": str(uuid.uuid4()),
        "user_id": user_id if user_id and user_id != "anonymous" else None,
        "session_id": session_id,
        "role": role,
        "content": content,
    })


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


# ── View ──────────────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def chat(request):
    # GET: return session history for refresh persistence
    if request.method == "GET":
        user_id    = request.GET.get("user_id", "")
        session_id = request.GET.get("session_id", "")
        if not user_id or not session_id:
            return JsonResponse({"history": []})
        history = _load_history(user_id, session_id)
        return JsonResponse({"history": history})

    try:
        body = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id    = body.get("user_id")
    session_id = body.get("session_id") or str(uuid.uuid4())
    user_msg   = (body.get("message") or "").strip()

    # Security: Require authentication - no anonymous access
    if not user_id or user_id == "anonymous":
        return JsonResponse(
            {"error": "Authentication required. Please log in to use Cassie."},
            status=401,
        )

    if not user_msg:
        return JsonResponse({"error": "message is required"}, status=400)

    # Security: Limit message length to prevent abuse
    if len(user_msg) > MAX_MESSAGE_LENGTH:
        return JsonResponse(
            {"error": f"Message too long. Maximum length is {MAX_MESSAGE_LENGTH} characters."},
            status=400,
        )

    # Rate limit
    if _is_rate_limited(user_id):
        return JsonResponse(
            {"error": "Rate limit exceeded. Please wait a moment before sending another message."},
            status=429,
        )

    # Load history from Supabase (falls back to empty list if Supabase not configured)
    history = _load_history(user_id, session_id)

    # Append new user message
    history.append({"role": "user", "content": user_msg})

    # Keep only last CONTEXT_PAIRS * 2 messages for context window
    context = history[-(CONTEXT_PAIRS * 2):]

    # Call OpenAI
    if not OPENAI_API_KEY:
        return JsonResponse(
            {"error": "OpenAI API key not configured.", "reply": "Cassie is thinking. Ask again?"},
            status=503,
        )

    try:
        reply = _openai_chat(context)
    except Exception as exc:
        logger.error("[cassie] OpenAI call failed: %s", exc, exc_info=True)
        return JsonResponse(
            {"reply": "Cassie is thinking. Ask again?", "session_id": session_id},
            status=200,
        )

    # Persist both turns to Supabase
    _save_message(user_id, session_id, "user", user_msg)
    _save_message(user_id, session_id, "assistant", reply)

    return JsonResponse({"reply": reply, "session_id": session_id})

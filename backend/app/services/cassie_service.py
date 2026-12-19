# Developer: Nawfal Aadil S (Co-Founder)
"""Cassie AI chat service (OpenAI completion, non-clinical boundaries, Supabase history)."""

from __future__ import annotations

import json
import logging
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.cache import cache_rate_limit
from app.core.config import settings
from app.models.user import SupabaseIdentity, User
from app.repositories.base import get_or_create_privacy_preference
from app.services.supabase_service import is_supabase_admin_configured, supabase_rest

logger = logging.getLogger("cassie")

MODEL = "gpt-4o-mini"
MAX_HISTORY = 10
CONTEXT_PAIRS = 5
MAX_MESSAGE_LENGTH = 2000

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


def is_cassie_rate_limited(user_id: str) -> bool:
    return cache_rate_limit(f"rl:cassie:{user_id}", settings.CASSIE_RATE_LIMIT, 60)


def is_cassie_daily_capped(user_id: str) -> bool:
    return cache_rate_limit(f"rl:cassie_daily:{user_id}", settings.CASSIE_DAILY_LIMIT, 86400)


def canonical_user_uuid(db: Session, user: User, auth_payload: Optional[dict]) -> Optional[str]:
    payload = auth_payload or {}
    candidate = payload.get("supabase_user_id") or payload.get("sub")
    if candidate:
        try:
            return str(uuid.UUID(str(candidate)))
        except (TypeError, ValueError, AttributeError):
            logger.warning("[cassie] token subject is not a UUID; falling back to identity lookup")

    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == user.id))
    return str(identity.supabase_user_id) if identity else None


def _supabase_request(method: str, path: str, body=None):
    status_code, data = supabase_rest(method, path, body=body)
    if status_code is None or status_code >= 400:
        return None
    return data


def get_cassie_privacy_settings(db: Session, user: User, owner_uuid: Optional[str]) -> tuple[bool, int]:
    pref = get_or_create_privacy_preference(db, user.id)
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


def load_history(user_id: str, session_id: str, retention_days: int = 30) -> list[dict[str, str]]:
    if not user_id:
        return []
    encoded_uid = urllib.parse.quote(str(user_id), safe="")
    encoded_sid = urllib.parse.quote(str(session_id), safe="")
    cutoff = (datetime.now(timezone.utc) - timedelta(days=max(1, min(retention_days, 365)))).isoformat()
    encoded_cutoff = urllib.parse.quote(cutoff, safe="")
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


def delete_history(user_id: str, session_id: Optional[str] = None) -> bool:
    if not user_id:
        return False
    encoded_uid = urllib.parse.quote(str(user_id), safe="")
    path = f"cassie_chats?user_id=eq.{encoded_uid}"
    if session_id:
        encoded_sid = urllib.parse.quote(str(session_id), safe="")
        path = f"{path}&session_id=eq.{encoded_sid}"
    status_code, _ = supabase_rest("DELETE", path)
    return status_code is not None and status_code < 400


def save_message(user_id: str, session_id: str, role: str, content: str) -> bool:
    if not user_id:
        return False
    rows = _supabase_request(
        "POST",
        "cassie_chats",
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "session_id": session_id,
            "role": role,
            "content": content,
        },
    )
    return rows is not None


def openai_chat(messages: list[dict[str, str]]) -> str:
    payload = json.dumps(
        {
            "model": MODEL,
            "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + messages,
            "max_tokens": 1024,
            "temperature": 0.7,
        }
    ).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:  # nosec B310 - hardcoded https OpenAI endpoint
        data = json.loads(resp.read())
    return data["choices"][0]["message"]["content"].strip()

# Developer: Nawfal Aadil S (Co-Founder)
"""Cassie AI chat endpoints (GET history, POST message, DELETE history)."""

from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import InputSanitizer, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.cassie_service import (
    CONTEXT_PAIRS,
    MAX_MESSAGE_LENGTH,
    MODEL,
    canonical_user_uuid,
    delete_history,
    get_cassie_privacy_settings,
    is_cassie_daily_capped,
    is_cassie_rate_limited,
    load_history,
    openai_chat,
    save_message,
)
from app.services.supabase_service import resolve_user_identifier
from app.utils.helpers import parse_json_body

router = APIRouter(tags=["Cassie AI"])
logger = logging.getLogger("cassie")


@router.get("/chat")
def get_chat_history(
    request: Request,
    user_id: str = "",
    session_id: str = "",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    owner_uuid = canonical_user_uuid(db, current_user, payload)
    memory_consent, retention_days = get_cassie_privacy_settings(db, current_user, owner_uuid)

    if not user_id or not session_id:
        return {
            "history": [],
            "memory_consent": memory_consent,
            "retention_days": retention_days,
        }

    owner = resolve_user_identifier(db, user_id)
    if owner is None or owner.id != current_user.id:
        logger.warning("[cassie] blocked cross-user history read: user %s asked for account %s", current_user.id, user_id)
        return JSONResponse({"error": "Forbidden"}, status_code=403)

    if not owner_uuid or not memory_consent:
        return {
            "history": [],
            "memory_consent": memory_consent,
            "retention_days": retention_days,
        }

    return {
        "history": load_history(owner_uuid, session_id, retention_days=retention_days),
        "memory_consent": memory_consent,
        "retention_days": retention_days,
    }


@router.post("/chat")
async def post_chat_message(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    owner_uuid = canonical_user_uuid(db, current_user, payload)
    memory_consent, retention_days = get_cassie_privacy_settings(db, current_user, owner_uuid)

    body = await parse_json_body(request)
    user_id = InputSanitizer.sanitize_string(body.get("user_id", ""))
    session_id = InputSanitizer.sanitize_string(body.get("session_id") or str(uuid.uuid4()))
    user_msg = InputSanitizer.sanitize_string(body.get("message", ""), max_length=MAX_MESSAGE_LENGTH)

    if user_id:
        claimed = resolve_user_identifier(db, user_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "User mismatch"}, status_code=403)

    if not user_msg:
        return JSONResponse({"error": "message is required"}, status_code=400)
    if len(user_msg) > MAX_MESSAGE_LENGTH:
        return JSONResponse({"error": f"Message too long. Maximum length is {MAX_MESSAGE_LENGTH} characters."}, status_code=400)

    user_id_str = str(current_user.id)
    if is_cassie_rate_limited(user_id_str):
        return JSONResponse({"error": "Rate limit exceeded. Please wait a moment before sending another message."}, status_code=429)
    if is_cassie_daily_capped(user_id_str):
        return JSONResponse({"error": "Daily Cassie usage limit reached. Please try again tomorrow."}, status_code=429)

    history = load_history(owner_uuid, session_id, retention_days=retention_days) if (owner_uuid and memory_consent) else []
    history.append({"role": "user", "content": user_msg})
    context = history[-(CONTEXT_PAIRS * 2):]

    if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY.startswith("replace-with-"):
        return JSONResponse({"error": "OpenAI API key not configured."}, status_code=503)

    try:
        reply = openai_chat(context)
    except Exception as exc:
        logger.error("[cassie] OpenAI call failed: %s", exc, exc_info=True)
        return JSONResponse({"error": "Cassie is unavailable right now. Please try again."}, status_code=503)

    stored = False
    if owner_uuid and memory_consent:
        user_saved = save_message(owner_uuid, session_id, "user", user_msg)
        assistant_saved = save_message(owner_uuid, session_id, "assistant", reply)
        stored = bool(user_saved and assistant_saved)

    return {
        "reply": reply,
        "session_id": session_id,
        "stored": stored,
        "memory_consent": memory_consent,
        "retention_days": retention_days,
        "ai_provider": f"OpenAI ({MODEL})",
    }


@router.delete("/chat")
async def delete_chat_history(
    request: Request,
    session_id: str = "",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    owner_uuid = canonical_user_uuid(db, current_user, payload)
    body = await parse_json_body(request)
    resolved_session = InputSanitizer.sanitize_string(session_id or body.get("session_id") or "", max_length=128)
    if not owner_uuid:
        return {"deleted": True, "session_id": resolved_session or None}
    if not delete_history(owner_uuid, resolved_session or None):
        return JSONResponse({"error": "Failed to delete Cassie conversation history."}, status_code=502)
    return {"deleted": True, "session_id": resolved_session or None}

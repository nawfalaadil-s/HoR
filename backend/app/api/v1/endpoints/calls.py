# Developer: Nawfal Aadil S (Co-Founder)
"""WebRTC Audio/Video Call Session authorization and call history endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.messaging import CallSession, Conversation, ConversationParticipant
from app.models.user import User
from app.services.supabase_service import broadcast_supabase_realtime
from app.utils.helpers import clamp_int
from app.utils.profile_projection import is_blocked_pair, project_users_map

router = APIRouter(prefix="/calls", tags=["WebRTC Calls"])


class InitiateCallRequest(BaseModel):
    conversation_id: UUID
    call_type: Literal["audio", "video"] = "audio"


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _serialize_call(call: CallSession, user_map: dict[int, dict]) -> dict:
    return {
        "id": str(call.id),
        "conversation_id": str(call.conversation_id),
        "caller_id": call.caller_id,
        "callee_id": call.callee_id,
        "caller": user_map.get(call.caller_id),
        "callee": user_map.get(call.callee_id),
        "call_type": call.call_type,
        "status": call.status,
        "duration_seconds": call.duration_seconds,
        "started_at": call.started_at.isoformat(),
        "answered_at": call.answered_at.isoformat() if call.answered_at else None,
        "ended_at": call.ended_at.isoformat() if call.ended_at else None,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def initiate_call(
    payload: InitiateCallRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Authorize caller in conversation, resolve server-verified callee, and record CallSession."""
    conv = db.get(Conversation, payload.conversation_id)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    participants = list(
        db.scalars(
            select(ConversationParticipant.user_id).where(
                ConversationParticipant.conversation_id == payload.conversation_id
            )
        ).all()
    )
    if user.id not in participants:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this conversation")

    peers = [uid for uid in participants if uid != user.id]
    if not peers:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Conversation has no recipient to call")
    callee_id = peers[0]

    if is_blocked_pair(db, user.id, callee_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot call a blocked user")

    call = CallSession(
        conversation_id=payload.conversation_id,
        caller_id=user.id,
        callee_id=callee_id,
        call_type=payload.call_type,
        status="ringing",
    )
    db.add(call)
    db.commit()
    db.refresh(call)

    user_map = project_users_map(db, [user.id, callee_id])
    serialized = _serialize_call(call, user_map)
    broadcast_supabase_realtime(f"call:user:{callee_id}", "ring", serialized)
    return {"call": serialized}


@router.get("/history")
def list_call_history(
    limit: int = Query(default=25),
    offset: int = Query(default=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return paginated WebRTC call logs involving the authenticated user."""
    bounded_limit = clamp_int(limit, 1, 100, 25)
    bounded_offset = clamp_int(offset, 0, 10_000, 0)
    rows = list(
        db.scalars(
            select(CallSession)
            .where(or_(CallSession.caller_id == user.id, CallSession.callee_id == user.id))
            .order_by(desc(CallSession.started_at))
            .offset(bounded_offset)
            .limit(bounded_limit)
        ).all()
    )
    uids = {r.caller_id for r in rows} | {r.callee_id for r in rows}
    user_map = project_users_map(db, uids)
    return {"calls": [_serialize_call(r, user_map) for r in rows]}


@router.post("/{call_id}/accept")
def accept_call(
    call_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    call = db.get(CallSession, call_id)
    if call is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Call session not found")
    if call.callee_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the callee can accept this call")
    if call.status != "ringing":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Cannot accept call in state '{call.status}'")

    call.status = "active"
    call.answered_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(call)

    user_map = project_users_map(db, [call.caller_id, call.callee_id])
    serialized = _serialize_call(call, user_map)
    broadcast_supabase_realtime(f"call:user:{call.caller_id}", "accept", serialized)
    return {"call": serialized}


@router.post("/{call_id}/decline")
def decline_call(
    call_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    call = db.get(CallSession, call_id)
    if call is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Call session not found")
    if user.id not in (call.caller_id, call.callee_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    if call.status == "ringing":
        call.status = "declined" if user.id == call.callee_id else "missed"
        call.ended_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(call)

    user_map = project_users_map(db, [call.caller_id, call.callee_id])
    serialized = _serialize_call(call, user_map)
    peer_id = call.caller_id if user.id == call.callee_id else call.callee_id
    broadcast_supabase_realtime(f"call:user:{peer_id}", "decline", serialized)
    return {"call": serialized}


@router.post("/{call_id}/end")
def end_call(
    call_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    call = db.get(CallSession, call_id)
    if call is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Call session not found")
    if user.id not in (call.caller_id, call.callee_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    now = datetime.now(timezone.utc)
    if call.status in ("ringing", "active"):
        call.ended_at = now
        if call.answered_at is not None:
            call.duration_seconds = max(0, int((now - _as_utc(call.answered_at)).total_seconds()))
            call.status = "ended"
        else:
            call.status = "missed"
        db.commit()
        db.refresh(call)

    user_map = project_users_map(db, [call.caller_id, call.callee_id])
    serialized = _serialize_call(call, user_map)
    peer_id = call.caller_id if user.id == call.callee_id else call.callee_id
    broadcast_supabase_realtime(f"call:user:{peer_id}", "hangup", serialized)
    return {"call": serialized}

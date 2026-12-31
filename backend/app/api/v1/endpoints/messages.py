# Developer: Nawfal Aadil S (Co-Founder)
"""User Search (safe public projection), Blocking, and WhatsApp-Style Direct Messaging API."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.exceptions import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import and_, asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.security import InputSanitizer, get_current_user
from app.db.session import get_db
from app.models.messaging import (
    Conversation,
    ConversationParticipant,
    Message,
    MessageReaction,
    UserBlock,
)
from app.models.user import SupabaseIdentity, User
from app.services.media_storage import validate_and_upload_media
from app.services.supabase_service import broadcast_supabase_realtime, resolve_user_identifier
from app.utils.helpers import clamp_int
from app.utils.profile_projection import get_blocked_user_ids, is_blocked_pair, project_users_map

users_router = APIRouter(prefix="/users", tags=["Users & Safety"])
router = APIRouter(prefix="/messages", tags=["Direct Messaging"])


class CreateConversationRequest(BaseModel):
    participant_id: str = Field(..., min_length=1, max_length=64)


class SendMessageRequest(BaseModel):
    content: str = Field(default="", max_length=4000)
    media_url: Optional[str] = Field(default=None, max_length=1024)
    media_type: Optional[str] = Field(default=None, max_length=40)
    reply_to_id: Optional[UUID] = None
    story_id: Optional[UUID] = None
    client_msg_id: Optional[str] = Field(default=None, max_length=64)


class EditMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


class ToggleReactionRequest(BaseModel):
    emoji: str = Field(..., min_length=1, max_length=16)


def _require_conversation_member(db: Session, conversation_id: UUID, user_id: int) -> Conversation:
    conv = db.get(Conversation, conversation_id)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    member = db.scalar(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
    )
    if member is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a member of this conversation")
    return conv


def _serialize_message(
    msg: Message,
    user_map: dict[int, dict],
    reply_map: dict[UUID, Message],
) -> dict:
    reactions_grouped: dict[str, list[int]] = {}
    for rx in msg.reactions:
        reactions_grouped.setdefault(rx.emoji, []).append(rx.user_id)

    reply_preview = None
    if msg.reply_to_id and msg.reply_to_id in reply_map:
        r = reply_map[msg.reply_to_id]
        reply_preview = {
            "id": str(r.id),
            "sender_id": r.sender_id,
            "sender_username": user_map.get(r.sender_id, {}).get("username", "member"),
            "content": "[Message deleted]" if r.deleted_at else r.content[:140],
        }

    return {
        "id": str(msg.id),
        "conversation_id": str(msg.conversation_id),
        "sender_id": msg.sender_id,
        "sender": user_map.get(msg.sender_id),
        "client_msg_id": msg.client_msg_id,
        "content": "[Message deleted]" if msg.deleted_at else msg.content,
        "media_url": None if msg.deleted_at else msg.media_url,
        "media_type": None if msg.deleted_at else msg.media_type,
        "reply_to_id": str(msg.reply_to_id) if msg.reply_to_id else None,
        "reply_preview": reply_preview,
        "story_id": str(msg.story_id) if msg.story_id else None,
        "status": msg.status,
        "delivered_at": msg.delivered_at.isoformat() if msg.delivered_at else None,
        "read_at": msg.read_at.isoformat() if msg.read_at else None,
        "edited_at": msg.edited_at.isoformat() if msg.edited_at else None,
        "deleted_at": msg.deleted_at.isoformat() if msg.deleted_at else None,
        "is_deleted": msg.deleted_at is not None,
        "reactions": [
            {"emoji": emoji, "count": len(uids), "user_ids": uids}
            for emoji, uids in reactions_grouped.items()
        ],
        "created_at": msg.created_at.isoformat(),
    }


@users_router.get("/search")
def search_users(
    q: str = Query(default=""),
    cursor: Optional[int] = Query(default=None, ge=0),
    limit: int = Query(default=20),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cursor-paginated public user search excluding self and blocked accounts."""
    bounded_limit = clamp_int(limit, 1, 50, 20)
    clean_q = InputSanitizer.sanitize_string(q, max_length=64).strip().lower()
    blocked_ids = get_blocked_user_ids(db, user.id)
    excluded = sorted(blocked_ids | {user.id})

    stmt = select(User).where(User.is_active.is_(True), ~User.id.in_(excluded))
    if cursor is not None:
        stmt = stmt.where(User.id > cursor)
    if clean_q:
        like_pat = f"%{clean_q}%"
        matching_sb_ids = select(SupabaseIdentity.user_id).where(
            func.lower(func.cast(SupabaseIdentity.meta, User.username.type)).like(like_pat)
        )
        stmt = stmt.where(or_(func.lower(User.username).like(like_pat), User.id.in_(matching_sb_ids)))

    rows = list(db.scalars(stmt.order_by(asc(User.id)).limit(bounded_limit + 1)).all())
    has_more = len(rows) > bounded_limit
    page_users = rows[:bounded_limit]
    projected = project_users_map(db, [u.id for u in page_users])
    items = [projected[u.id] for u in page_users if u.id in projected]
    next_cursor = str(page_users[-1].id) if has_more and page_users else None

    return {
        "users": items,
        "next_cursor": next_cursor,
        "has_more": has_more,
    }


@users_router.post("/{target_user_id}/block")
def block_user(
    target_user_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target = resolve_user_identifier(db, target_user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if target.id == user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot block yourself")

    existing = db.scalar(
        select(UserBlock).where(UserBlock.blocker_id == user.id, UserBlock.blocked_id == target.id)
    )
    if existing is None:
        db.add(UserBlock(blocker_id=user.id, blocked_id=target.id))
        db.commit()
    return {"blocked": True, "blocked_user_id": target.id}


@users_router.delete("/{target_user_id}/block")
def unblock_user(
    target_user_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target = resolve_user_identifier(db, target_user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    existing = db.scalar(
        select(UserBlock).where(UserBlock.blocker_id == user.id, UserBlock.blocked_id == target.id)
    )
    if existing is not None:
        db.delete(existing)
        db.commit()
    return {"blocked": False, "unblocked_user_id": target.id}


@router.get("/conversations")
def list_conversations(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List caller's conversations with peer projection, last message preview, and unread counts."""
    conv_ids = list(
        db.scalars(
            select(ConversationParticipant.conversation_id).where(ConversationParticipant.user_id == user.id)
        ).all()
    )
    if not conv_ids:
        return {"conversations": []}

    convs = list(
        db.scalars(
            select(Conversation)
            .where(Conversation.id.in_(conv_ids))
            .order_by(desc(Conversation.last_message_at), desc(Conversation.created_at))
        ).all()
    )
    all_participants = list(
        db.scalars(
            select(ConversationParticipant).where(ConversationParticipant.conversation_id.in_(conv_ids))
        ).all()
    )
    peer_ids = [p.user_id for p in all_participants if p.user_id != user.id]
    user_map = project_users_map(db, peer_ids + [user.id])

    by_conv_peers: dict[UUID, list[int]] = {}
    for p in all_participants:
        by_conv_peers.setdefault(p.conversation_id, []).append(p.user_id)

    unread_rows = db.execute(
        select(Message.conversation_id, func.count(Message.id))
        .where(
            Message.conversation_id.in_(conv_ids),
            Message.sender_id != user.id,
            Message.read_at.is_(None),
            Message.deleted_at.is_(None),
        )
        .group_by(Message.conversation_id)
    ).all()
    unread_map = {cid: int(cnt or 0) for cid, cnt in unread_rows}

    latest_subq = (
        select(
            Message.conversation_id.label("cid"),
            func.max(Message.created_at).label("max_created_at"),
        )
        .where(Message.conversation_id.in_(conv_ids))
        .group_by(Message.conversation_id)
        .subquery()
    )
    latest_rows = db.scalars(
        select(Message)
        .join(
            latest_subq,
            and_(
                Message.conversation_id == latest_subq.c.cid,
                Message.created_at == latest_subq.c.max_created_at,
            ),
        )
        .order_by(asc(Message.created_at))
    ).all()
    last_msg_map: dict[UUID, Message] = {}
    for m in latest_rows:
        last_msg_map[m.conversation_id] = m

    result = []
    for conv in convs:
        last_msg = last_msg_map.get(conv.id)
        peers = [user_map[uid] for uid in by_conv_peers.get(conv.id, []) if uid != user.id and uid in user_map]
        result.append(
            {
                "id": str(conv.id),
                "is_group": conv.is_group,
                "title": conv.title,
                "peer": peers[0] if peers else None,
                "participants": [user_map[uid] for uid in by_conv_peers.get(conv.id, []) if uid in user_map],
                "unread_count": unread_map.get(conv.id, 0),
                "last_message": (
                    {
                        "id": str(last_msg.id),
                        "sender_id": last_msg.sender_id,
                        "content": "[Message deleted]" if last_msg.deleted_at else (last_msg.content or "[Media]"),
                        "status": last_msg.status,
                        "created_at": last_msg.created_at.isoformat(),
                    }
                    if last_msg
                    else None
                ),
                "last_message_at": conv.last_message_at.isoformat() if conv.last_message_at else conv.created_at.isoformat(),
            }
        )

    return {"conversations": result}


def get_or_create_direct_conversation(db: Session, caller_id: int, peer_id: int) -> Conversation:
    """Find or create a 1:1 conversation enforcing block checks."""
    if caller_id == peer_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot start a conversation with yourself")
    if is_blocked_pair(db, caller_id, peer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Messaging is unavailable between blocked users")

    caller_convs = set(
        db.scalars(
            select(ConversationParticipant.conversation_id).where(ConversationParticipant.user_id == caller_id)
        ).all()
    )
    if caller_convs:
        shared = db.scalars(
            select(ConversationParticipant.conversation_id).where(
                ConversationParticipant.conversation_id.in_(caller_convs),
                ConversationParticipant.user_id == peer_id,
            )
        ).all()
        for cid in shared:
            conv = db.get(Conversation, cid)
            if conv is not None and not conv.is_group:
                return conv

    conv = Conversation(is_group=False, created_by_id=caller_id)
    db.add(conv)
    db.flush()
    db.add(ConversationParticipant(conversation_id=conv.id, user_id=caller_id))
    db.add(ConversationParticipant(conversation_id=conv.id, user_id=peer_id))
    db.commit()
    db.refresh(conv)
    return conv


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_or_get_conversation(
    payload: CreateConversationRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    peer = resolve_user_identifier(db, payload.participant_id)
    if peer is None or not peer.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipient user not found")

    conv = get_or_create_direct_conversation(db, user.id, peer.id)
    user_map = project_users_map(db, [user.id, peer.id])
    return {
        "conversation": {
            "id": str(conv.id),
            "is_group": conv.is_group,
            "peer": user_map.get(peer.id),
            "participants": [user_map[uid] for uid in (user.id, peer.id) if uid in user_map],
            "unread_count": 0,
            "last_message": None,
            "last_message_at": (conv.last_message_at or conv.created_at).isoformat(),
        }
    }


@router.get("/conversations/{conversation_id}/messages")
def list_messages(
    conversation_id: UUID,
    limit: int = Query(default=50),
    offset: int = Query(default=0),
    before: Optional[str] = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch paginated message history (offset or `before` ISO timestamp cursor) for authorized participants."""
    _require_conversation_member(db, conversation_id, user.id)
    bounded_limit = clamp_int(limit, 1, 100, 50)
    bounded_offset = clamp_int(offset, 0, 10_000, 0)

    filters = [Message.conversation_id == conversation_id]
    if before:
        try:
            before_dt = datetime.fromisoformat(before.replace("Z", "+00:00"))
            filters.append(Message.created_at < before_dt)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid 'before' timestamp cursor") from exc

    total = int(
        db.scalar(
            select(func.count(Message.id)).where(Message.conversation_id == conversation_id)
        )
        or 0
    )
    if before:
        rows_desc = list(
            db.scalars(
                select(Message)
                .options(selectinload(Message.reactions))
                .where(*filters)
                .order_by(desc(Message.created_at))
                .limit(bounded_limit)
            ).all()
        )
        rows = list(reversed(rows_desc))
    else:
        rows = list(
            db.scalars(
                select(Message)
                .options(selectinload(Message.reactions))
                .where(*filters)
                .order_by(asc(Message.created_at))
                .offset(bounded_offset)
                .limit(bounded_limit)
            ).all()
        )

    sender_ids = {m.sender_id for m in rows}
    reply_ids = {m.reply_to_id for m in rows if m.reply_to_id}
    reply_map: dict[UUID, Message] = {}
    if reply_ids:
        for rm in db.scalars(select(Message).where(Message.id.in_(reply_ids))).all():
            reply_map[rm.id] = rm
            sender_ids.add(rm.sender_id)

    user_map = project_users_map(db, sender_ids)
    next_cursor = rows[0].created_at.isoformat() if rows else None
    return {
        "messages": [_serialize_message(m, user_map, reply_map) for m in rows],
        "total": total,
        "limit": bounded_limit,
        "offset": bounded_offset,
        "next_cursor": next_cursor,
    }


@router.post("/conversations/{conversation_id}/messages", status_code=status.HTTP_201_CREATED)
def send_message(
    conversation_id: UUID,
    payload: SendMessageRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _require_conversation_member(db, conversation_id, user.id)
    peer_ids = [
        uid
        for uid in db.scalars(
            select(ConversationParticipant.user_id).where(ConversationParticipant.conversation_id == conversation_id)
        ).all()
        if uid != user.id
    ]
    for peer_id in peer_ids:
        if is_blocked_pair(db, user.id, peer_id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot message a blocked user")

    clean_content = InputSanitizer.sanitize_string(payload.content, max_length=4000)
    if not clean_content and not payload.media_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message content or media is required")

    if payload.reply_to_id is not None:
        parent = db.get(Message, payload.reply_to_id)
        if parent is None or parent.conversation_id != conversation_id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reply target not found in conversation")

    clean_client_msg_id = (
        InputSanitizer.sanitize_string(payload.client_msg_id, max_length=64)
        if payload.client_msg_id
        else None
    )
    if clean_client_msg_id:
        existing_msg = db.scalar(
            select(Message)
            .options(selectinload(Message.reactions))
            .where(
                Message.conversation_id == conversation_id,
                Message.sender_id == user.id,
                Message.client_msg_id == clean_client_msg_id,
            )
        )
        if existing_msg is not None:
            user_map = project_users_map(db, [user.id])
            reply_map = {existing_msg.reply_to_id: db.get(Message, existing_msg.reply_to_id)} if existing_msg.reply_to_id else {}
            return {
                "message": _serialize_message(
                    existing_msg, user_map, {k: v for k, v in reply_map.items() if v is not None}
                ),
                "deduplicated": True,
            }

    now = datetime.now(timezone.utc)
    msg = Message(
        conversation_id=conversation_id,
        sender_id=user.id,
        client_msg_id=clean_client_msg_id,
        content=clean_content,
        media_url=payload.media_url,
        media_type=payload.media_type,
        reply_to_id=payload.reply_to_id,
        story_id=payload.story_id,
        status="sent",
        created_at=now,
    )
    conv.last_message_at = now
    db.add(msg)
    db.commit()
    db.refresh(msg)

    user_map = project_users_map(db, [user.id])
    reply_map = {msg.reply_to_id: db.get(Message, msg.reply_to_id)} if msg.reply_to_id else {}
    serialized = _serialize_message(msg, user_map, {k: v for k, v in reply_map.items() if v is not None})

    broadcast_supabase_realtime(f"chat:conv:{conversation_id}", "message", serialized)
    return {"message": serialized}


@router.post("/conversations/{conversation_id}/read")
def mark_conversation_read(
    conversation_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_conversation_member(db, conversation_id, user.id)
    now = datetime.now(timezone.utc)
    updated_count = (
        db.query(Message)
        .filter(
            Message.conversation_id == conversation_id,
            Message.sender_id != user.id,
            Message.read_at.is_(None),
        )
        .update(
            {
                "status": "read",
                "delivered_at": func.coalesce(Message.delivered_at, now),
                "read_at": now,
            },
            synchronize_session=False,
        )
    )
    db.query(ConversationParticipant).filter(
        ConversationParticipant.conversation_id == conversation_id,
        ConversationParticipant.user_id == user.id,
    ).update({"last_read_at": now}, synchronize_session=False)
    db.commit()

    broadcast_supabase_realtime(
        f"chat:conv:{conversation_id}",
        "read_receipt",
        {"conversation_id": str(conversation_id), "reader_id": user.id, "read_at": now.isoformat()},
    )
    return {"marked_read": int(updated_count), "read_at": now.isoformat()}


@router.post("/{message_id}/delivered")
def mark_message_delivered(
    message_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.get(Message, message_id)
    if msg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    _require_conversation_member(db, msg.conversation_id, user.id)
    if msg.sender_id != user.id and msg.delivered_at is None:
        now = datetime.now(timezone.utc)
        msg.delivered_at = now
        if msg.status == "sent":
            msg.status = "delivered"
        db.commit()
    return {"id": str(msg.id), "status": msg.status}


@router.patch("/{message_id}")
def edit_message(
    message_id: UUID,
    payload: EditMessageRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.get(Message, message_id)
    if msg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    if msg.sender_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the sender can edit a message")
    if msg.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Deleted message cannot be edited")

    msg.content = InputSanitizer.sanitize_string(payload.content, max_length=4000)
    msg.edited_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(msg)
    return {"id": str(msg.id), "content": msg.content, "edited_at": msg.edited_at.isoformat()}


@router.delete("/{message_id}")
def soft_delete_message(
    message_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.get(Message, message_id)
    if msg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    if msg.sender_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the sender can delete a message")

    now = datetime.now(timezone.utc)
    msg.deleted_at = now
    msg.content = "[Message deleted]"
    msg.media_url = None
    db.commit()
    return {"id": str(msg.id), "is_deleted": True, "deleted_at": now.isoformat()}


@router.post("/{message_id}/reactions")
def toggle_reaction(
    message_id: UUID,
    payload: ToggleReactionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.get(Message, message_id)
    if msg is None or msg.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    _require_conversation_member(db, msg.conversation_id, user.id)

    emoji = payload.emoji.strip()
    existing = db.scalar(
        select(MessageReaction).where(
            MessageReaction.message_id == message_id,
            MessageReaction.user_id == user.id,
            MessageReaction.emoji == emoji,
        )
    )
    if existing is not None:
        db.delete(existing)
        db.commit()
        active = False
    else:
        db.add(MessageReaction(message_id=message_id, user_id=user.id, emoji=emoji))
        db.commit()
        active = True
    return {"message_id": str(message_id), "emoji": emoji, "active": active}


@router.post("/media")
async def upload_chat_media(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    """Upload validated media attachment to Supabase Storage (`chat-media` bucket)."""
    url, media_type, size_bytes = await validate_and_upload_media(
        file, settings.SUPABASE_CHAT_MEDIA_BUCKET, user.id
    )
    return {"media_url": url, "media_type": media_type, "size_bytes": size_bytes}

# Developer: Nawfal Aadil S (Co-Founder)
"""Instagram-Style 24-Hour Stories API with view tracking and DM reply integration."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import asc, select
from sqlalchemy.orm import Session

from app.api.v1.endpoints.messages import get_or_create_direct_conversation
from app.core.config import settings
from app.core.security import InputSanitizer, get_current_user
from app.db.session import get_db
from app.models.messaging import Message
from app.models.social import Story, StoryView
from app.models.user import User
from app.services.media_storage import validate_and_upload_media
from app.services.supabase_service import broadcast_supabase_realtime
from app.utils.profile_projection import get_blocked_user_ids, is_blocked_pair, project_users_map

router = APIRouter(prefix="/stories", tags=["Stories"])


class CreateStoryRequest(BaseModel):
    media_url: Optional[str] = Field(default=None, max_length=2048)
    media_type: Literal["text", "image", "video"] = "text"
    text_overlay: str = Field(default="", max_length=500)
    background_style: str = Field(default="royal-burgundy", max_length=60)


class ReplyToStoryRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@router.get("")
def list_active_stories(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return non-expired (< 24h) stories grouped by author, sorted unviewed-first."""
    now = datetime.now(timezone.utc)
    blocked = get_blocked_user_ids(db, user.id)

    stories = list(
        db.scalars(
            select(Story)
            .where(Story.expires_at > now)
            .order_by(asc(Story.created_at))
        ).all()
    )
    stories = [s for s in stories if s.author_id not in blocked]
    if not stories:
        return {"story_groups": []}

    story_ids = [s.id for s in stories]
    views = list(db.scalars(select(StoryView).where(StoryView.story_id.in_(story_ids))).all())
    viewed_by_me_ids = {v.story_id for v in views if v.viewer_id == user.id}

    viewers_by_story: dict[UUID, list[int]] = {}
    viewer_user_ids: set[int] = {s.author_id for s in stories}
    for v in views:
        viewers_by_story.setdefault(v.story_id, []).append(v.viewer_id)
        viewer_user_ids.add(v.viewer_id)

    user_map = project_users_map(db, viewer_user_ids)

    grouped: dict[int, list[Story]] = {}
    for st in stories:
        grouped.setdefault(st.author_id, []).append(st)

    groups_payload = []
    for author_id, author_stories in grouped.items():
        has_unviewed = any(st.id not in viewed_by_me_ids for st in author_stories)
        serialized_stories = []
        for st in author_stories:
            is_owner = st.author_id == user.id
            serialized_stories.append(
                {
                    "id": str(st.id),
                    "author_id": st.author_id,
                    "media_url": st.media_url,
                    "media_type": st.media_type,
                    "text_overlay": st.text_overlay,
                    "background_style": st.background_style,
                    "viewed_by_me": st.id in viewed_by_me_ids,
                    "views_count": st.views_count if is_owner else None,
                    "viewers": (
                        [user_map[vid] for vid in viewers_by_story.get(st.id, []) if vid in user_map]
                        if is_owner
                        else None
                    ),
                    "expires_at": st.expires_at.isoformat(),
                    "created_at": st.created_at.isoformat(),
                }
            )
        groups_payload.append(
            {
                "author_id": author_id,
                "author": user_map.get(author_id),
                "has_unviewed": has_unviewed,
                "is_self": author_id == user.id,
                "stories": serialized_stories,
                "latest_at": author_stories[-1].created_at.isoformat(),
            }
        )

    # Sort own group/unviewed groups first, then newest
    groups_payload.sort(key=lambda g: (not g["is_self"], not g["has_unviewed"], g["latest_at"]))
    return {"story_groups": groups_payload}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_story(
    payload: CreateStoryRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    text_overlay = InputSanitizer.sanitize_string(payload.text_overlay, max_length=500)
    media_url = payload.media_url.strip() if payload.media_url else None
    if media_url and not media_url.startswith(("https://", "http://", "data:image/", "data:video/")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid story media URL")
    if not text_overlay and not media_url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Story media or text overlay is required")

    now = datetime.now(timezone.utc)
    story = Story(
        author_id=user.id,
        media_url=media_url,
        media_type=payload.media_type if media_url else "text",
        text_overlay=text_overlay,
        background_style=InputSanitizer.sanitize_string(payload.background_style, max_length=60) or "royal-burgundy",
        expires_at=now + timedelta(hours=24),
        created_at=now,
    )
    db.add(story)
    db.commit()
    db.refresh(story)

    return {
        "story": {
            "id": str(story.id),
            "author_id": story.author_id,
            "media_url": story.media_url,
            "media_type": story.media_type,
            "text_overlay": story.text_overlay,
            "background_style": story.background_style,
            "views_count": 0,
            "expires_at": story.expires_at.isoformat(),
            "created_at": story.created_at.isoformat(),
        }
    }


@router.delete("/{story_id}")
def delete_story(
    story_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    story = db.get(Story, story_id)
    if story is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story not found")
    if story.author_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the story owner can delete it")
    db.delete(story)
    db.commit()
    return {"deleted": True, "story_id": str(story_id)}


@router.post("/{story_id}/view")
def mark_story_viewed(
    story_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    story = db.get(Story, story_id)
    if story is None or _as_utc(story.expires_at) <= datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story has expired or does not exist")
    if is_blocked_pair(db, user.id, story.author_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story not found")

    existing = db.scalar(select(StoryView).where(StoryView.story_id == story_id, StoryView.viewer_id == user.id))
    if existing is None:
        db.add(StoryView(story_id=story_id, viewer_id=user.id))
        if story.author_id != user.id:
            story.views_count += 1
        db.commit()
    return {"story_id": str(story_id), "viewed": True, "views_count": story.views_count}


@router.post("/{story_id}/reply", status_code=status.HTTP_201_CREATED)
def reply_to_story(
    story_id: UUID,
    payload: ReplyToStoryRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Reply directly to an active story by inserting a DM into the author-viewer conversation."""
    story = db.get(Story, story_id)
    if story is None or _as_utc(story.expires_at) <= datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story has expired or does not exist")
    if story.author_id == user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot reply to your own story")

    content = InputSanitizer.sanitize_string(payload.content, max_length=2000)
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reply message cannot be empty")

    conv = get_or_create_direct_conversation(db, user.id, story.author_id)
    now = datetime.now(timezone.utc)
    msg = Message(
        conversation_id=conv.id,
        sender_id=user.id,
        content=content,
        story_id=story.id,
        status="sent",
        created_at=now,
    )
    conv.last_message_at = now
    db.add(msg)
    db.commit()
    db.refresh(msg)

    user_map = project_users_map(db, [user.id])
    broadcast_supabase_realtime(
        f"chat:conv:{conv.id}",
        "message",
        {
            "id": str(msg.id),
            "conversation_id": str(conv.id),
            "sender_id": user.id,
            "sender": user_map.get(user.id),
            "content": msg.content,
            "story_id": str(story.id),
            "status": msg.status,
            "created_at": msg.created_at.isoformat(),
        },
    )

    return {
        "conversation_id": str(conv.id),
        "message_id": str(msg.id),
        "story_id": str(story.id),
        "content": msg.content,
    }


@router.post("/media")
async def upload_story_media(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    """Upload validated story media to Supabase Storage (`social-media` bucket)."""
    url, media_type, size_bytes = await validate_and_upload_media(
        file, settings.SUPABASE_SOCIAL_MEDIA_BUCKET, user.id
    )
    return {"media_url": url, "media_type": media_type, "size_bytes": size_bytes}

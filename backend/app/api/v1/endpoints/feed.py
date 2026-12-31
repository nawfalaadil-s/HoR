# Developer: Nawfal Aadil S (Co-Founder)
"""Social Feed API: Multi-image Posts, Likes, Bookmarks, Comments CRUD, and media upload."""

from __future__ import annotations

from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.cache import cache
from app.core.config import settings
from app.core.security import InputSanitizer, get_current_user
from app.db.session import get_db
from app.models.kingdom import Guild, GuildMembership, guild_members
from app.models.personalization import ModerationCase
from app.models.social import Post, PostBookmark, PostComment, PostLike
from app.models.user import User
from app.services.media_storage import validate_and_upload_media
from app.utils.helpers import clamp_int
from app.utils.profile_projection import get_blocked_user_ids, is_blocked_pair, project_users_map

router = APIRouter(prefix="/feed", tags=["Social Feed"])


class CreatePostRequest(BaseModel):
    caption: str = Field(default="", max_length=2500)
    media_urls: list[str] = Field(default_factory=list, max_length=10)
    visibility: Literal["public", "guild", "private"] = "public"
    guild_id: Optional[UUID] = None


class CreateCommentRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=1200)
    parent_id: Optional[UUID] = None


class ReportPostRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=160)
    details: str = Field(default="", max_length=1000)


def _bump_feed_cache() -> None:
    ver = int(cache.get("social:feed:ver", 1) or 1) + 1
    cache.set("social:feed:ver", ver, timeout=86400)


def _user_guild_ids(db: Session, user_id: int) -> set[UUID]:
    gids = set(
        db.scalars(
            select(GuildMembership.guild_id).where(GuildMembership.user_id == user_id, GuildMembership.is_active.is_(True))
        ).all()
    )
    gids.update(db.scalars(select(guild_members.c.guild_id).where(guild_members.c.user_id == user_id)).all())
    gids.update(db.scalars(select(Guild.id).where(Guild.founder_id == user_id)).all())
    return gids


def _assert_post_visible(db: Session, post: Post, viewer_id: int) -> None:
    if is_blocked_pair(db, viewer_id, post.author_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    if post.visibility == "public" or post.author_id == viewer_id:
        return
    if post.visibility == "guild" and post.guild_id and post.guild_id in _user_guild_ids(db, viewer_id):
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this post")


def _sanitize_media_urls(urls: list[str]) -> list[str]:
    clean: list[str] = []
    for raw in urls[:10]:
        if isinstance(raw, str):
            trimmed = raw.strip()
            if trimmed.startswith(("https://", "http://", "data:image/", "data:video/")):
                clean.append(trimmed[:2048] if trimmed.startswith("http") else trimmed)
    return clean


@router.get("/posts")
def list_feed_posts(
    visibility: Optional[Literal["all", "public", "guild", "private", "bookmarked"]] = Query(default="all"),
    guild_id: Optional[UUID] = Query(default=None),
    limit: int = Query(default=20),
    offset: int = Query(default=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bounded_limit = clamp_int(limit, 1, 50, 20)
    bounded_offset = clamp_int(offset, 0, 10_000, 0)

    blocked = get_blocked_user_ids(db, user.id)
    caller_guilds = _user_guild_ids(db, user.id)

    bookmarked_ids = set(
        db.scalars(select(PostBookmark.post_id).where(PostBookmark.user_id == user.id)).all()
    )
    liked_ids = set(
        db.scalars(select(PostLike.post_id).where(PostLike.user_id == user.id)).all()
    )

    feed_ver = int(cache.get("social:feed:ver", 1) or 1)
    can_use_public_cache = (
        visibility == "public"
        and guild_id is None
        and not blocked
    )
    cache_key = (
        f"social:feed:v{feed_ver}:public:{bounded_limit}:{bounded_offset}"
        if can_use_public_cache
        else None
    )
    cached_payload = cache.get(cache_key) if cache_key else None
    if cached_payload is not None:
        items = []
        for entry in cached_payload["posts"]:
            pid = UUID(entry["id"])
            items.append(
                {
                    **entry,
                    "liked_by_me": pid in liked_ids,
                    "bookmarked_by_me": pid in bookmarked_ids,
                }
            )
        return {
            "posts": items,
            "total": cached_payload["total"],
            "limit": bounded_limit,
            "offset": bounded_offset,
        }

    visibility_clause = or_(
        Post.author_id == user.id,
        Post.visibility == "public",
        and_(Post.visibility == "guild", Post.guild_id.in_(caller_guilds)) if caller_guilds else False,
    )
    filters = [visibility_clause]
    if blocked:
        filters.append(Post.author_id.notin_(blocked))
    if guild_id is not None:
        filters.append(Post.guild_id == guild_id)

    if visibility == "public":
        filters.append(Post.visibility == "public")
    elif visibility == "guild":
        filters.append(Post.visibility == "guild")
    elif visibility == "private":
        filters.append(Post.visibility == "private")
        filters.append(Post.author_id == user.id)
    elif visibility == "bookmarked":
        if not bookmarked_ids:
            return {"posts": [], "total": 0, "limit": bounded_limit, "offset": bounded_offset}
        filters.append(Post.id.in_(bookmarked_ids))

    total = int(db.scalar(select(func.count(Post.id)).where(*filters)) or 0)
    page = list(
        db.scalars(
            select(Post)
            .where(*filters)
            .order_by(desc(Post.created_at))
            .offset(bounded_offset)
            .limit(bounded_limit)
        ).all()
    )
    post_ids = [p.id for p in page]

    comments_by_post: dict[UUID, list[PostComment]] = {}
    comment_authors: set[int] = {p.author_id for p in page}
    if post_ids:
        recent_comments = list(
            db.scalars(
                select(PostComment)
                .where(PostComment.post_id.in_(post_ids))
                .order_by(PostComment.created_at)
            ).all()
        )
        for c in recent_comments:
            comments_by_post.setdefault(c.post_id, []).append(c)
            comment_authors.add(c.user_id)

    user_map = project_users_map(db, comment_authors)

    serialized_posts = [
        {
            "id": str(p.id),
            "author_id": p.author_id,
            "author": user_map.get(p.author_id),
            "caption": p.caption,
            "media_urls": p.media_urls,
            "visibility": p.visibility,
            "guild_id": str(p.guild_id) if p.guild_id else None,
            "likes_count": p.likes_count,
            "comments_count": p.comments_count,
            "liked_by_me": p.id in liked_ids,
            "bookmarked_by_me": p.id in bookmarked_ids,
            "recent_comments": [
                {
                    "id": str(c.id),
                    "user_id": c.user_id,
                    "author": user_map.get(c.user_id),
                    "content": c.content,
                    "created_at": c.created_at.isoformat(),
                }
                for c in comments_by_post.get(p.id, [])[-3:]
            ],
            "created_at": p.created_at.isoformat(),
        }
        for p in page
    ]
    if cache_key:
        cache.set(cache_key, {"total": total, "posts": serialized_posts}, timeout=10)

    return {
        "posts": serialized_posts,
        "total": total,
        "limit": bounded_limit,
        "offset": bounded_offset,
    }


@router.post("/posts", status_code=status.HTTP_201_CREATED)
def create_post(
    payload: CreatePostRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    caption = InputSanitizer.sanitize_string(payload.caption, max_length=2500)
    media_urls = _sanitize_media_urls(payload.media_urls)
    if not caption and not media_urls:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Caption or media is required")

    if payload.visibility == "guild":
        if payload.guild_id is None or payload.guild_id not in _user_guild_ids(db, user.id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Must belong to guild to post to it")

    post = Post(
        author_id=user.id,
        caption=caption,
        media_urls=media_urls,
        visibility=payload.visibility,
        guild_id=payload.guild_id if payload.visibility == "guild" else None,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    _bump_feed_cache()
    user_map = project_users_map(db, [user.id])

    return {
        "post": {
            "id": str(post.id),
            "author_id": post.author_id,
            "author": user_map.get(post.author_id),
            "caption": post.caption,
            "media_urls": post.media_urls,
            "visibility": post.visibility,
            "guild_id": str(post.guild_id) if post.guild_id else None,
            "likes_count": 0,
            "comments_count": 0,
            "liked_by_me": False,
            "bookmarked_by_me": False,
            "recent_comments": [],
            "created_at": post.created_at.isoformat(),
        }
    }


@router.delete("/posts/{post_id}")
def delete_post(
    post_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    if post.author_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the post author can delete this post")
    db.delete(post)
    db.commit()
    _bump_feed_cache()
    return {"deleted": True, "post_id": str(post_id)}


@router.post("/posts/{post_id}/like")
def toggle_like(
    post_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    _assert_post_visible(db, post, user.id)

    existing = db.scalar(select(PostLike).where(PostLike.post_id == post_id, PostLike.user_id == user.id))
    if existing is not None:
        db.delete(existing)
        post.likes_count = max(0, post.likes_count - 1)
        liked = False
    else:
        db.add(PostLike(post_id=post_id, user_id=user.id))
        post.likes_count += 1
        liked = True
    db.commit()
    _bump_feed_cache()
    return {"post_id": str(post_id), "liked": liked, "likes_count": post.likes_count}


@router.post("/posts/{post_id}/bookmark")
def toggle_bookmark(
    post_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    _assert_post_visible(db, post, user.id)

    existing = db.scalar(
        select(PostBookmark).where(PostBookmark.post_id == post_id, PostBookmark.user_id == user.id)
    )
    if existing is not None:
        db.delete(existing)
        bookmarked = False
    else:
        db.add(PostBookmark(post_id=post_id, user_id=user.id))
        bookmarked = True
    db.commit()
    return {"post_id": str(post_id), "bookmarked": bookmarked}


@router.get("/posts/{post_id}/comments")
def list_comments(
    post_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    _assert_post_visible(db, post, user.id)

    comments = list(
        db.scalars(
            select(PostComment).where(PostComment.post_id == post_id).order_by(PostComment.created_at)
        ).all()
    )
    user_map = project_users_map(db, {c.user_id for c in comments})
    return {
        "comments": [
            {
                "id": str(c.id),
                "post_id": str(c.post_id),
                "user_id": c.user_id,
                "author": user_map.get(c.user_id),
                "parent_id": str(c.parent_id) if c.parent_id else None,
                "content": c.content,
                "created_at": c.created_at.isoformat(),
            }
            for c in comments
        ]
    }


@router.post("/posts/{post_id}/comments", status_code=status.HTTP_201_CREATED)
def add_comment(
    post_id: UUID,
    payload: CreateCommentRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    _assert_post_visible(db, post, user.id)

    content = InputSanitizer.sanitize_string(payload.content, max_length=1200)
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Comment content is required")

    comment = PostComment(post_id=post_id, user_id=user.id, parent_id=payload.parent_id, content=content)
    db.add(comment)
    post.comments_count += 1
    db.commit()
    db.refresh(comment)
    _bump_feed_cache()
    user_map = project_users_map(db, [user.id])

    return {
        "comment": {
            "id": str(comment.id),
            "post_id": str(comment.post_id),
            "user_id": comment.user_id,
            "author": user_map.get(comment.user_id),
            "parent_id": str(comment.parent_id) if comment.parent_id else None,
            "content": comment.content,
            "created_at": comment.created_at.isoformat(),
        },
        "comments_count": post.comments_count,
    }


@router.delete("/comments/{comment_id}")
def delete_comment(
    comment_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comment = db.get(PostComment, comment_id)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    post = db.get(Post, comment.post_id)
    if comment.user_id != user.id and (post is None or post.author_id != user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    if post is not None:
        post.comments_count = max(0, post.comments_count - 1)
    db.delete(comment)
    db.commit()
    _bump_feed_cache()
    return {"deleted": True, "comment_id": str(comment_id)}


@router.post("/posts/{post_id}/report", status_code=status.HTTP_201_CREATED)
def report_post(
    post_id: UUID,
    payload: ReportPostRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit a moderation report for a visible feed post."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    _assert_post_visible(db, post, user.id)

    clean_reason = InputSanitizer.sanitize_string(payload.reason, max_length=160)
    clean_details = InputSanitizer.sanitize_string(payload.details, max_length=1000)
    if not clean_reason:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Report reason is required")

    case = ModerationCase(
        target_type="post",
        target_id=str(post.id),
        reported_user_id=post.author_id,
        reporter_user_id=user.id,
        reason=clean_reason,
        details=clean_details,
        status="pending",
    )
    db.add(case)
    db.commit()
    db.refresh(case)
    return {"case_id": str(case.id), "status": case.status, "post_id": str(post.id)}


@router.post("/media")
async def upload_feed_media(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    """Upload validated image/video post media to Supabase Storage (`social-media` bucket)."""
    url, media_type, size_bytes = await validate_and_upload_media(
        file, settings.SUPABASE_SOCIAL_MEDIA_BUCKET, user.id
    )
    return {"media_url": url, "media_type": media_type, "size_bytes": size_bytes}

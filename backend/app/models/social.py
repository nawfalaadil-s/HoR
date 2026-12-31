# Developer: Nawfal Aadil S (Co-Founder)
"""Social Feed Posts, Likes, Comments, Bookmarks, and 24-Hour Ephemeral Stories models."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, utcnow


def default_story_expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=24)


class Post(Base):
    """Social feed post with multi-media carousel URLs and visibility controls."""

    __tablename__ = "social_posts"
    __table_args__ = (
        Index("ix_social_posts_author_created", "author_id", "created_at"),
        Index("ix_social_posts_vis_created", "visibility", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    caption: Mapped[str] = mapped_column(Text, default="", nullable=False)
    media_urls: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    visibility: Mapped[str] = mapped_column(String(20), default="public", nullable=False, index=True)
    guild_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guilds.id", ondelete="SET NULL"), nullable=True, index=True
    )
    likes_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    comments_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    author = relationship("User", foreign_keys=[author_id])
    likes: Mapped[list["PostLike"]] = relationship("PostLike", back_populates="post", cascade="all, delete-orphan")
    comments: Mapped[list["PostComment"]] = relationship(
        "PostComment", back_populates="post", cascade="all, delete-orphan"
    )
    bookmarks: Mapped[list["PostBookmark"]] = relationship(
        "PostBookmark", back_populates="post", cascade="all, delete-orphan"
    )


class PostLike(Base):
    __tablename__ = "social_post_likes"
    __table_args__ = (UniqueConstraint("post_id", "user_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("social_posts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    post: Mapped[Post] = relationship("Post", back_populates="likes")


class PostComment(Base):
    __tablename__ = "social_post_comments"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("social_posts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    parent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("social_post_comments.id", ondelete="CASCADE"), nullable=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    post: Mapped[Post] = relationship("Post", back_populates="comments")
    author = relationship("User", foreign_keys=[user_id])


class PostBookmark(Base):
    __tablename__ = "social_post_bookmarks"
    __table_args__ = (UniqueConstraint("post_id", "user_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("social_posts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    post: Mapped[Post] = relationship("Post", back_populates="bookmarks")


class Story(Base):
    """24-hour ephemeral Instagram-style Story with media or styled text overlay."""

    __tablename__ = "social_stories"
    __table_args__ = (
        Index("ix_social_stories_author_expires", "author_id", "expires_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    media_url: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    media_type: Mapped[str] = mapped_column(String(20), default="text", nullable=False)
    text_overlay: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    background_style: Mapped[str] = mapped_column(String(60), default="royal-burgundy", nullable=False)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=default_story_expiry, nullable=False, index=True
    )
    views_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    author = relationship("User", foreign_keys=[author_id])
    views: Mapped[list["StoryView"]] = relationship(
        "StoryView", back_populates="story", cascade="all, delete-orphan"
    )


class StoryView(Base):
    __tablename__ = "social_story_views"
    __table_args__ = (UniqueConstraint("story_id", "viewer_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    story_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("social_stories.id", ondelete="CASCADE"), nullable=False, index=True
    )
    viewer_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    viewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    story: Mapped[Story] = relationship("Story", back_populates="views")
    viewer = relationship("User", foreign_keys=[viewer_id])

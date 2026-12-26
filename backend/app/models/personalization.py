# Developer: Nawfal Aadil S (Co-Founder)
"""Anonymous identity, theme/layout personalization, moderation cases, and admin audit log models."""

from __future__ import annotations

import secrets
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, utcnow


def generate_public_id() -> str:
    """Generate a non-sequential public anonymous identifier (never exposes internal user_id)."""
    return f"hor_{secrets.token_hex(6)}"


def generate_avatar_seed() -> str:
    """Generate a random deterministic seed for procedural avatar rendering."""
    return secrets.token_hex(8)


class AnonymousIdentity(Base):
    """Separates public anonymous identity & procedural avatar from internal auth credentials."""

    __tablename__ = "anonymous_identities"

    AVATAR_STYLES = ("cosmic", "geometric", "symbolic", "abstract", "illustrated")

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    public_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True, default=generate_public_id)
    avatar_style: Mapped[str] = mapped_column(String(30), default="cosmic", nullable=False)
    avatar_seed: Mapped[str] = mapped_column(String(64), default=generate_avatar_seed, nullable=False)
    avatar_config: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    legacy_title: Mapped[str] = mapped_column(String(80), default="Initiate of the Sanctuary", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    last_username_change: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="anonymous_identity")


class UserPersonalization(Base):
    """Persists user theme selection, 11-token color overrides, saved themes, and dashboard widget layout."""

    __tablename__ = "user_personalizations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    active_theme_id: Mapped[str] = mapped_column(String(64), default="cosmic", nullable=False)
    custom_colors: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    saved_themes: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    dashboard_layout: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="personalization")


class ModerationCase(Base):
    """Privacy-preserving content/account moderation queue with notes, appeals, and action history."""

    __tablename__ = "moderation_cases"

    TARGET_TYPES = ("user", "post", "comment", "community")
    STATUSES = ("pending", "reviewing", "actioned", "dismissed", "appealed")

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    target_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    target_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    reported_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    reporter_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    reason: Mapped[str] = mapped_column(String(160), nullable=False)
    details: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False, index=True)
    moderator_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    action_taken: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    appeal_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    appeal_status: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    reviewed_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    action_history: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class AdminAuditLog(Base):
    """Immutable server-side audit trail for administrative and moderation actions."""

    __tablename__ = "admin_audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    actor_public_id: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    target_type: Mapped[str] = mapped_column(String(40), nullable=False)
    target_id: Mapped[str] = mapped_column(String(128), nullable=False)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

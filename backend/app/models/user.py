# Developer: Nawfal Aadil S (Co-Founder)
"""User, Group, SupabaseIdentity, and UserPrivacyPreference SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Table,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, ChoiceDisplayMixin, utcnow

user_groups = Table(
    "user_groups",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("group_id", Integer, ForeignKey("groups.id", ondelete="CASCADE"), primary_key=True),
)


class Group(Base):
    """Role / authorization group (e.g. user, moderator, council, admin)."""

    __tablename__ = "groups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False, index=True)

    users: Mapped[list["User"]] = relationship("User", secondary=user_groups, back_populates="groups")


class User(Base):
    """Core user account model for local auth and Supabase-bridged users."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(150), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(254), default="", nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(256), default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_staff: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    date_joined: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_login: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    groups: Mapped[list[Group]] = relationship("Group", secondary=user_groups, back_populates="users")
    supabase_identity: Mapped[Optional["SupabaseIdentity"]] = relationship(
        "SupabaseIdentity", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    privacy_preferences: Mapped[Optional["UserPrivacyPreference"]] = relationship(
        "UserPrivacyPreference", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    anonymous_identity: Mapped[Optional["AnonymousIdentity"]] = relationship(
        "AnonymousIdentity", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    personalization: Mapped[Optional["UserPersonalization"]] = relationship(
        "UserPersonalization", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )

    @property
    def pk(self) -> int:
        return self.id

    @property
    def is_authenticated(self) -> bool:
        return True

    def has_usable_password(self) -> bool:
        return bool(self.password_hash) and not self.password_hash.startswith("!")


class SupabaseIdentity(Base):
    """Maps a Supabase Auth user UUID to a local SQLAlchemy User."""

    __tablename__ = "supabase_identities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    supabase_user_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), unique=True, index=True, nullable=False)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    email: Mapped[str] = mapped_column(String(254), default="", nullable=False)
    meta: Mapped[dict] = mapped_column("metadata", JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped[User] = relationship("User", back_populates="supabase_identity")


class UserPrivacyPreference(Base, ChoiceDisplayMixin):
    """User privacy controls and Cassie AI memory consent/retention."""

    __tablename__ = "user_privacy_preferences"

    ALLOW_MESSAGES_CHOICES = (
        ("everyone", "Everyone"),
        ("followers", "Followers only"),
        ("friends", "Friends only"),
        ("none", "No one"),
    )
    _choice_maps = {"allow_messages_from": dict(ALLOW_MESSAGES_CHOICES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    is_private: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    allow_messages_from: Mapped[str] = mapped_column(String(20), default="everyone", nullable=False)
    cassie_memory_consent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    cassie_retention_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    ai_provider_disclosure_accepted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped[User] = relationship("User", back_populates="privacy_preferences")

    def get_allow_messages_from_display(self) -> str:
        return self._display_for("allow_messages_from")

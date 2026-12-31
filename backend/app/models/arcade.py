# Developer: Nawfal Aadil S (Co-Founder)
"""Arcade Hub SQLAlchemy models: GameCatalog, GameSession, and GameScore."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, utcnow


class Game(Base):
    """Playable Arcade Hub game definition with anti-cheat validation bounds."""

    __tablename__ = "arcade_games"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False, default="arcade")
    difficulty: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    max_score: Mapped[int] = mapped_column(Integer, nullable=False, default=100_000)
    min_duration_seconds: Mapped[float] = mapped_column(Float, nullable=False, default=2.0)
    max_xp_per_session: Mapped[int] = mapped_column(Integer, nullable=False, default=120)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    sessions: Mapped[list["GameSession"]] = relationship(
        "GameSession", back_populates="game", cascade="all, delete-orphan"
    )
    scores: Mapped[list["GameScore"]] = relationship(
        "GameScore", back_populates="game", cascade="all, delete-orphan"
    )


class GameSession(Base):
    """Server-issued game session with single-use anti-cheat nonce."""

    __tablename__ = "arcade_game_sessions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    game_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("arcade_games.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    nonce: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="active", index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    game: Mapped[Game] = relationship("Game", back_populates="sessions")
    user = relationship("User", foreign_keys=[user_id])


class GameScore(Base):
    """Verified score entry tied strictly to a server-issued GameSession."""

    __tablename__ = "arcade_game_scores"
    __table_args__ = (
        Index("ix_arcade_scores_game_period_score", "game_id", "created_at", "score"),
        Index("ix_arcade_scores_game_score", "game_id", "score"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    game_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("arcade_games.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("arcade_game_sessions.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    game: Mapped[Game] = relationship("Game", back_populates="scores")
    user = relationship("User", foreign_keys=[user_id])
    session: Mapped[GameSession] = relationship("GameSession", foreign_keys=[session_id])

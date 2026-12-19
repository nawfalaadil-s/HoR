# Developer: Nawfal Aadil S (Co-Founder)
"""Quest, Ghost Mode, and Behavior Reward SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    Date,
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

from app.db.base import Base, ChoiceDisplayMixin, utcnow


class QuestTemplate(Base, ChoiceDisplayMixin):
    __tablename__ = "quest_templates"
    __table_args__ = (
        Index("ix_quest_templates_type_diff_active", "quest_type", "difficulty", "is_active"),
        Index("ix_quest_templates_cat_active", "category", "is_active"),
    )

    QUEST_TYPES = (
        ("daily", "Daily Quest"),
        ("weekly", "Weekly Quest"),
        ("seasonal", "Seasonal Quest"),
        ("friendship", "Friendship Quest"),
        ("guild", "Guild Quest"),
        ("world_event", "World Event"),
        ("legendary", "Legendary Quest"),
        ("surprise", "Surprise Quest"),
        ("mystery", "Mystery Quest"),
        ("cassie_challenge", "Cassie Challenge"),
    )
    QUEST_CATEGORIES = (
        ("helping", "Helping Others"),
        ("creating", "Creating Something"),
        ("learning", "Learning & Growing"),
        ("connecting", "Building Connections"),
        ("exploring", "Exploring the Kingdom"),
        ("teaching", "Teaching & Sharing"),
        ("reflecting", "Reflection & Gratitude"),
        ("collaborating", "Collaboration"),
    )
    DIFFICULTY_LEVELS = (
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
        ("epic", "Epic"),
        ("legendary", "Legendary"),
    )
    _choice_maps = {
        "quest_type": dict(QUEST_TYPES),
        "category": dict(QUEST_CATEGORIES),
        "difficulty": dict(DIFFICULTY_LEVELS),
    }

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description_template: Mapped[str] = mapped_column(Text, nullable=False)
    quest_type: Mapped[str] = mapped_column(String(50), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(50), nullable=False)
    min_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    required_skills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    required_guilds: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    min_friendships: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    contribution_points: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    special_rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    objectives: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    verification_method: Mapped[str] = mapped_column(String(100), default="manual", nullable=False)
    is_repeatable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    repeat_cooldown_days: Mapped[int] = mapped_column(Integer, default=90, nullable=False)
    personality_fit: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    interest_areas: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    mood_suitability: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    tags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    times_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    created_by = relationship("User", foreign_keys=[created_by_id])

    def get_quest_type_display(self) -> str:
        return self._display_for("quest_type")

    def get_category_display(self) -> str:
        return self._display_for("category")

    def get_difficulty_display(self) -> str:
        return self._display_for("difficulty")


class UserQuest(Base, ChoiceDisplayMixin):
    __tablename__ = "user_quests"
    __table_args__ = (
        Index("ix_user_quests_user_status_created", "user_id", "status", "created_at"),
        Index("ix_user_quests_user_tmpl_created", "user_id", "quest_template_id", "created_at"),
    )

    QUEST_STATUS = (
        ("available", "Available"),
        ("active", "Active"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
        ("expired", "Expired"),
        ("abandoned", "Abandoned"),
    )
    _choice_maps = {"status": dict(QUEST_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    quest_template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("quest_templates.id", ondelete="CASCADE"), nullable=False
    )
    personalization_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    custom_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    custom_title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="available", nullable=False)
    objectives_progress: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    contribution_points_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rewards_claimed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    assigned_by: Mapped[str] = mapped_column(String(100), default="system", nullable=False)
    assignment_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    quest_template = relationship("QuestTemplate", foreign_keys=[quest_template_id])


class QuestCompletion(Base):
    __tablename__ = "quest_completions"
    __table_args__ = (Index("ix_quest_completions_user_completed", "user_id", "completed_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    quest_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("user_quests.id", ondelete="CASCADE"), nullable=False
    )
    quest_template_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("quest_templates.id", ondelete="CASCADE"), nullable=False
    )
    completion_time_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    objectives_completed: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    user_reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    user_rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    helped_users: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    collaborations_formed: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    creations_inspired: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    xp_awarded: Mapped[int] = mapped_column(Integer, nullable=False)
    contribution_points_awarded: Mapped[int] = mapped_column(Integer, nullable=False)
    special_rewards_earned: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    quest = relationship("UserQuest", foreign_keys=[quest_id])
    quest_template = relationship("QuestTemplate", foreign_keys=[quest_template_id])


class QuestStreak(Base):
    __tablename__ = "quest_streaks"
    __table_args__ = (UniqueConstraint("user_id", "streak_type"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    streak_type: Mapped[str] = mapped_column(String(50), nullable=False)
    current_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_completions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_completion_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    streak_frozen: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class GhostModeSession(Base):
    __tablename__ = "ghost_mode_sessions"
    __table_args__ = (Index("ix_ghost_mode_sessions_user_started", "user_id", "started_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    hide_social_pressure: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    hide_comparison_metrics: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    reduce_distractions: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    silence_non_essential: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    highlight_quests: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    highlight_friends: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    highlight_cassie: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    highlight_journey: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    quests_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    friends_connected: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reflections_written: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    mood_before: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    mood_after: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    focus_rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class GhostModePreference(Base):
    __tablename__ = "ghost_mode_preferences"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    default_hide_social_pressure: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_hide_comparison_metrics: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_reduce_distractions: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_silence_non_essential: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_highlight_quests: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_highlight_friends: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_highlight_cassie: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_highlight_journey: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    auto_enter_on_focus: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    auto_enter_times: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    auto_enter_moods: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    preserve_streaks: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    streak_freeze_days: Mapped[int] = mapped_column(Integer, default=7, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class BehaviorReward(Base, ChoiceDisplayMixin):
    __tablename__ = "behavior_rewards"
    __table_args__ = (Index("ix_behavior_rewards_user_type_created", "user_id", "reward_type", "created_at"),)

    REWARD_TYPES = (
        ("kindness", "Kindness"),
        ("curiosity", "Curiosity"),
        ("creativity", "Creativity"),
        ("collaboration", "Collaboration"),
        ("learning", "Learning"),
        ("consistency", "Consistency"),
        ("helping", "Helping Others"),
        ("teaching", "Teaching"),
        ("reflection", "Reflection"),
        ("gratitude", "Gratitude"),
    )
    _choice_maps = {"reward_type": dict(REWARD_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reward_type: Mapped[str] = mapped_column(String(50), nullable=False)
    behavior_description: Mapped[str] = mapped_column(Text, nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    xp_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    contribution_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    special_recognition: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    users_affected: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    community_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    verified_by = relationship("User", foreign_keys=[verified_by_id])

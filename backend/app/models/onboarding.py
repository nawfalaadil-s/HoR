# Developer: Nawfal Aadil S (Co-Founder)
"""Onboarding Journey, Strength Discovery, Path Choice, and Living Relationship SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, ChoiceDisplayMixin, utcnow


class OnboardingJourney(Base, ChoiceDisplayMixin):
    __tablename__ = "onboarding_journeys"

    JOURNEY_STAGES = (
        ("welcome", "Welcome"),
        ("strength_discovery", "Strength Discovery"),
        ("path_selection", "Path Selection"),
        ("first_quest", "First Quest"),
        ("companion_matching", "Companion Matching"),
        ("community_integration", "Community Integration"),
        ("completed", "Onboarding Complete"),
    )
    _choice_maps = {"current_stage": dict(JOURNEY_STAGES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    current_stage: Mapped[str] = mapped_column(String(50), default="welcome", nullable=False)
    stages_completed: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    discovered_strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    personality_insights: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    interest_areas: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    chosen_path: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    path_reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    first_quest_assigned_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("user_quests.id", ondelete="SET NULL"), nullable=True
    )
    first_quest_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    first_quest_reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    matched_companions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    companion_connections: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    time_to_complete_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    cassie_guidance_received: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    breakthrough_moments: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    first_quest_assigned = relationship("UserQuest", foreign_keys=[first_quest_assigned_id])


class StrengthDiscovery(Base, ChoiceDisplayMixin):
    __tablename__ = "strength_discoveries"
    __table_args__ = (UniqueConstraint("user_id", "strength_category"),)

    STRENGTH_CATEGORIES = (
        ("kindness", "Kindness & Empathy"),
        ("creativity", "Creativity & Innovation"),
        ("leadership", "Leadership & Guidance"),
        ("collaboration", "Collaboration & Teamwork"),
        ("learning", "Learning & Curiosity"),
        ("teaching", "Teaching & Mentoring"),
        ("problem_solving", "Problem Solving"),
        ("communication", "Communication"),
        ("resilience", "Resilience & Perseverance"),
        ("vision", "Vision & Big Picture Thinking"),
    )
    _choice_maps = {"strength_category": dict(STRENGTH_CATEGORIES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    onboarding_journey_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("onboarding_journeys.id", ondelete="CASCADE"), nullable=False
    )
    strength_category: Mapped[str] = mapped_column(String(50), nullable=False)
    strength_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    evidence: Mapped[str] = mapped_column(Text, nullable=False)
    cassie_insight: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assessment_type: Mapped[str] = mapped_column(String(100), nullable=False)
    assessment_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    discovered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    onboarding_journey = relationship("OnboardingJourney", foreign_keys=[onboarding_journey_id])

    def get_strength_category_display(self) -> str:
        return self._display_for("strength_category")


class PathChoice(Base, ChoiceDisplayMixin):
    __tablename__ = "path_choices"

    PATH_TYPES = (
        ("helper", "Helper - Guide and support others"),
        ("creator", "Creator - Build and innovate"),
        ("explorer", "Explorer - Discover and learn"),
        ("connector", "Connector - Build community"),
        ("teacher", "Teacher - Share knowledge"),
        ("healer", "Healer - Support and nurture"),
        ("builder", "Builder - Create lasting impact"),
        ("storyteller", "Storyteller - Preserve and share wisdom"),
    )
    _choice_maps = {"path_type": dict(PATH_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    path_type: Mapped[str] = mapped_column(String(50), nullable=False)
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    personal_goals: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    path_attributes: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    cassie_recommendation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    council_approval: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    original_path: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    path_changes: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    chosen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_path_type_display(self) -> str:
        return self._display_for("path_type")


class Relationship(Base, ChoiceDisplayMixin):
    __tablename__ = "relationships"
    __table_args__ = (UniqueConstraint("user_a_id", "user_b_id"),)

    RELATIONSHIP_TYPES = (
        ("friendship", "Friendship"),
        ("mentorship", "Mentorship"),
        ("collaboration", "Collaboration"),
        ("guild_bond", "Guild Bond"),
        ("guidance", "Guidance Relationship"),
        ("companion", "Companion"),
    )
    TRUST_LEVELS = (
        ("acquaintance", "Acquaintance"),
        ("friend", "Friend"),
        ("close_friend", "Close Friend"),
        ("trusted", "Trusted"),
        ("bonded", "Bonded"),
        ("lifelong", "Lifelong Bond"),
    )
    _choice_maps = {"relationship_type": dict(RELATIONSHIP_TYPES), "trust_level": dict(TRUST_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_a_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    user_b_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    relationship_type: Mapped[str] = mapped_column(String(50), default="friendship", nullable=False)
    trust_level: Mapped[str] = mapped_column(String(50), default="acquaintance", nullable=False)
    trust_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    how_they_met: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    meeting_context: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    first_interaction: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_interaction: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_interactions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_helped_each_other: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    collaborations_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    growth_support_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_mutual: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user_a = relationship("User", foreign_keys=[user_a_id])
    user_b = relationship("User", foreign_keys=[user_b_id])

    def get_relationship_type_display(self) -> str:
        return self._display_for("relationship_type")

    def get_trust_level_display(self) -> str:
        return self._display_for("trust_level")


class RelationshipMilestone(Base, ChoiceDisplayMixin):
    __tablename__ = "relationship_milestones"

    MILESTONE_TYPES = (
        ("first_meeting", "First Meeting"),
        ("first_quest_together", "First Quest Together"),
        ("first_collaboration", "First Collaboration"),
        ("first_creation", "First Joint Creation"),
        ("helped_in_need", "Helped in Time of Need"),
        ("shared_wisdom", "Shared Wisdom"),
        ("trust_milestone", "Trust Milestone"),
        ("anniversary", "Relationship Anniversary"),
    )
    _choice_maps = {"milestone_type": dict(MILESTONE_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    relationship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("relationships.id", ondelete="CASCADE"), nullable=False, index=True
    )
    milestone_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    related_quest_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("user_quests.id", ondelete="SET NULL"), nullable=True
    )
    related_creation_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    trust_gained: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    memory_strength: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    relationship_obj = relationship("Relationship", foreign_keys=[relationship_id])
    related_quest = relationship("UserQuest", foreign_keys=[related_quest_id])

    def get_milestone_type_display(self) -> str:
        return self._display_for("milestone_type")


class CompanionMatch(Base, ChoiceDisplayMixin):
    __tablename__ = "companion_matches"
    __table_args__ = (UniqueConstraint("user_a_id", "user_b_id"),)

    MATCH_STATUS = (
        ("suggested", "Suggested"),
        ("pending", "Pending Introduction"),
        ("introduced", "Introduced"),
        ("connected", "Connected"),
        ("declined", "Declined"),
    )
    _choice_maps = {"status": dict(MATCH_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_a_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    user_b_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    compatibility_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    match_reasons: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    shared_interests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    complementary_strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="suggested", nullable=False)
    suggested_by: Mapped[str] = mapped_column(String(100), default="system", nullable=False)
    introduction_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    introduced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    connection_established: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    relationship_formed_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("relationships.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user_a = relationship("User", foreign_keys=[user_a_id])
    user_b = relationship("User", foreign_keys=[user_b_id])
    relationship_formed = relationship("Relationship", foreign_keys=[relationship_formed_id])


class TrustLevel(Base, ChoiceDisplayMixin):
    __tablename__ = "trust_levels"

    _choice_maps = {"current_level": dict(Relationship.TRUST_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    relationship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("relationships.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    trust_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    vulnerability_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    support_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    communication_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_vulnerable: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_supported: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_conflicted: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_reconciled: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    current_level: Mapped[str] = mapped_column(String(50), default="acquaintance", nullable=False)
    level_achieved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    level_history: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    relationship_obj = relationship("Relationship", foreign_keys=[relationship_id])


class SharedQuest(Base):
    __tablename__ = "shared_quests"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    relationship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("relationships.id", ondelete="CASCADE"), nullable=False, index=True
    )
    quest_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("user_quests.id", ondelete="CASCADE"), nullable=False
    )
    participants: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completion_reflection: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    trust_gained: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    memory_created: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    relationship_obj = relationship("Relationship", foreign_keys=[relationship_id])
    quest = relationship("UserQuest", foreign_keys=[quest_id])


class Memory(Base, ChoiceDisplayMixin):
    __tablename__ = "relationship_memories"

    MEMORY_TYPES = (
        ("first_meeting", "First Meeting"),
        ("meaningful_conversation", "Meaningful Conversation"),
        ("quest_completed", "Quest Completed Together"),
        ("creation_shared", "Creation Shared"),
        ("helped_in_need", "Helped in Need"),
        ("breakthrough", "Breakthrough Moment"),
        ("celebration", "Celebration"),
        ("challenge_overcome", "Challenge Overcome"),
    )
    _choice_maps = {"memory_type": dict(MEMORY_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    relationship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("relationships.id", ondelete="CASCADE"), nullable=False, index=True
    )
    memory_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    related_quest_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("shared_quests.id", ondelete="SET NULL"), nullable=True
    )
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    emotional_impact: Mapped[str] = mapped_column(String(50), nullable=False)
    significance_score: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    shared_by_both: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    member_a_reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    member_b_reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    relationship_obj = relationship("Relationship", foreign_keys=[relationship_id])
    related_quest = relationship("SharedQuest", foreign_keys=[related_quest_id])

    def get_memory_type_display(self) -> str:
        return self._display_for("memory_type")

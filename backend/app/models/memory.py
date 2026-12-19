# Developer: Nawfal Aadil S (Co-Founder)
"""Living Memory, LegacyBook, RealWorldImpact, Time Well Spent, Council, Contribution, Skill, and Accessibility models."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, ChoiceDisplayMixin, utcnow

council_member_mentees = Table(
    "council_member_mentees",
    Base.metadata,
    Column("council_member_id", Uuid(as_uuid=True), ForeignKey("council_members.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

community_event_participants = Table(
    "community_event_participants",
    Base.metadata,
    Column("community_event_id", Uuid(as_uuid=True), ForeignKey("community_events.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

council_proposal_voters = Table(
    "council_proposal_voters",
    Base.metadata,
    Column("council_proposal_id", Uuid(as_uuid=True), ForeignKey("council_proposals.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

skill_prerequisites = Table(
    "skill_prerequisites",
    Base.metadata,
    Column("skill_id", Uuid(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
    Column("prerequisite_id", Uuid(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)


class LivingMemory(Base, ChoiceDisplayMixin):
    __tablename__ = "living_memories"
    __table_args__ = (Index("ix_living_memories_user_type_occ", "user_id", "memory_type", "occurred_at"),)

    MEMORY_TYPES = (
        ("first_friend", "First Friend"),
        ("first_guild", "First Guild"),
        ("first_quest", "First Quest"),
        ("first_project", "First Project"),
        ("first_ignition", "First Ignition"),
        ("first_response", "First Response"),
        ("anniversary", "Anniversary"),
        ("meaningful_conversation", "Meaningful Conversation"),
        ("milestone", "Milestone"),
        ("achievement", "Achievement Unlocked"),
    )
    _choice_maps = {"memory_type": dict(MEMORY_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    memory_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    celebrated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_memory_type_display(self) -> str:
        return self._display_for("memory_type")


class LegacyBook(Base, ChoiceDisplayMixin):
    __tablename__ = "legacy_books"

    BOOK_TYPES = (
        ("monthly", "Monthly Summary"),
        ("annual", "Annual Legacy"),
        ("milestone", "Milestone Book"),
        ("special", "Special Occasion"),
    )
    _choice_maps = {"book_type": dict(BOOK_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    book_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    content: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    highlights: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    impact_metrics: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    viewed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_book_type_display(self) -> str:
        return self._display_for("book_type")


class RealWorldImpact(Base, ChoiceDisplayMixin):
    __tablename__ = "real_world_impacts"
    __table_args__ = (Index("ix_real_world_impacts_user_cat_occ", "user_id", "category", "occurred_at"),)

    IMPACT_CATEGORIES = (
        ("friendship_formed", "Friendship Formed"),
        ("community_built", "Community Built"),
        ("people_helped", "People Helped"),
        ("project_completed", "Project Completed"),
        ("volunteer_work", "Volunteer Work"),
        ("learning_shared", "Learning Shared"),
        ("collaboration", "Collaboration"),
        ("life_improved", "Life Improved"),
        ("mentorship", "Mentorship"),
        ("creative_contribution", "Creative Contribution"),
    )
    _choice_maps = {"category": dict(IMPACT_CATEGORIES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    impact_score: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    related_users: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    related_guilds: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    related_projects: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    evidence: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_category_display(self) -> str:
        return self._display_for("category")


class ImpactMetric(Base, ChoiceDisplayMixin):
    __tablename__ = "impact_metrics"

    IMPACT_LEVELS = (
        ("seed", "Seed"),
        ("sprout", "Sprout"),
        ("tree", "Tree"),
        ("forest", "Forest"),
        ("sanctuary", "Sanctuary"),
    )
    _choice_maps = {"impact_level": dict(IMPACT_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    friendships_formed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    communities_built: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    people_helped: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    projects_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    volunteer_work: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    learning_shared: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    collaborations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    lives_improved: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    mentorship_given: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    creative_contributions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    impact_level: Mapped[str] = mapped_column(String(50), default="seed", nullable=False)
    last_calculated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_impact_level_display(self) -> str:
        return self._display_for("impact_level")


class Anniversary(Base, ChoiceDisplayMixin):
    __tablename__ = "anniversaries"

    ANNIVERSARY_TYPES = (
        ("house_anniversary", "House Anniversary"),
        ("guild_anniversary", "Guild Anniversary"),
        ("friendship_anniversary", "Friendship Anniversary"),
        ("project_anniversary", "Project Anniversary"),
        ("streak_anniversary", "Streak Anniversary"),
    )
    _choice_maps = {"anniversary_type": dict(ANNIVERSARY_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    anniversary_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    original_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_annual: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_anniversary_type_display(self) -> str:
        return self._display_for("anniversary_type")


class Milestone(Base, ChoiceDisplayMixin):
    __tablename__ = "milestones"

    MILESTONE_TYPES = (
        ("first_creation", "First Creation"),
        ("first_guild_join", "First Guild Join"),
        ("first_friend", "First Friend"),
        ("first_quest_complete", "First Quest Complete"),
        ("first_project", "First Project"),
        ("level_reached", "Level Reached"),
        ("impact_milestone", "Impact Milestone"),
        ("community_milestone", "Community Milestone"),
        ("personal_milestone", "Personal Milestone"),
    )
    _choice_maps = {"milestone_type": dict(MILESTONE_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    milestone_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    achieved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_milestone_type_display(self) -> str:
        return self._display_for("milestone_type")


class MeaningfulConversation(Base, ChoiceDisplayMixin):
    __tablename__ = "meaningful_conversations"

    EMOTIONAL_IMPACTS = (
        ("inspiring", "Inspiring"),
        ("comforting", "Comforting"),
        ("thought_provoking", "Thought-Provoking"),
        ("joyful", "Joyful"),
        ("supportive", "Supportive"),
        ("transformative", "Transformative"),
    )
    _choice_maps = {"emotional_impact": dict(EMOTIONAL_IMPACTS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    participant_ids: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    key_insights: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    emotional_impact: Mapped[str] = mapped_column(String(50), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class UsageSession(Base):
    __tablename__ = "usage_sessions"
    __table_args__ = (Index("ix_usage_sessions_user_started", "user_id", "started_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    break_taken: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    break_duration_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    activities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    mood_before: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    mood_after: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class BreakReminder(Base, ChoiceDisplayMixin):
    __tablename__ = "break_reminders"

    REMINDER_TYPES = (
        ("stretch", "Stretch Break"),
        ("walk", "Walk Break"),
        ("eye_rest", "Eye Rest"),
        ("hydration", "Hydration"),
        ("mindful", "Mindful Moment"),
    )
    _choice_maps = {"reminder_type": dict(REMINDER_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reminder_type: Mapped[str] = mapped_column(String(50), nullable=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    acknowledged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    skipped: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    feedback: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user = relationship("User", foreign_keys=[user_id])


class DailyReflection(Base):
    __tablename__ = "daily_reflections"
    __table_args__ = (UniqueConstraint("user_id", "date"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    highlights: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    challenges: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    gratitude: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    lessons_learned: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    tomorrow_intention: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    mood_rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class CouncilMember(Base, ChoiceDisplayMixin):
    __tablename__ = "council_members"
    __table_args__ = (UniqueConstraint("user_id", "role"),)

    COUNCIL_ROLES = (
        ("elder", "Elder"),
        ("mentor", "Mentor"),
        ("mediator", "Mediator"),
        ("event_coordinator", "Event Coordinator"),
        ("guild_steward", "Guild Steward"),
        ("wisdom_keeper", "Wisdom Keeper"),
    )
    _choice_maps = {"role": dict(COUNCIL_ROLES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    appointed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    responsibilities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    reputation_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    mentees = relationship("User", secondary=council_member_mentees)

    def get_role_display(self) -> str:
        return self._display_for("role")


class MentorshipRelationship(Base, ChoiceDisplayMixin):
    __tablename__ = "mentorship_relationships"
    __table_args__ = (UniqueConstraint("mentor_id", "mentee_id"),)

    STATUS_CHOICES = (
        ("active", "Active"),
        ("paused", "Paused"),
        ("completed", "Completed"),
    )
    _choice_maps = {"status": dict(STATUS_CHOICES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    mentor_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    mentee_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(50), default="active", nullable=False)
    goals: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sessions_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    mentor = relationship("User", foreign_keys=[mentor_id])
    mentee = relationship("User", foreign_keys=[mentee_id])


class CommunityEvent(Base, ChoiceDisplayMixin):
    __tablename__ = "community_events"

    EVENT_TYPES = (
        ("workshop", "Workshop"),
        ("gathering", "Gathering"),
        ("celebration", "Celebration"),
        ("learning", "Learning Session"),
        ("service", "Community Service"),
        ("creative", "Creative Jam"),
    )
    _choice_maps = {"event_type": dict(EVENT_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    organizer_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    max_participants: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    requirements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    organizer = relationship("User", foreign_keys=[organizer_id])
    participants = relationship("User", secondary=community_event_participants)

    def get_event_type_display(self) -> str:
        return self._display_for("event_type")


class CouncilProposal(Base, ChoiceDisplayMixin):
    __tablename__ = "council_proposals"

    PROPOSAL_TYPES = (
        ("rule_change", "Rule Change"),
        ("new_initiative", "New Initiative"),
        ("event_approval", "Event Approval"),
        ("member_recognition", "Member Recognition"),
        ("resource_allocation", "Resource Allocation"),
    )
    STATUS_CHOICES = (
        ("draft", "Draft"),
        ("voting", "Voting"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("implemented", "Implemented"),
    )
    _choice_maps = {"proposal_type": dict(PROPOSAL_TYPES), "status": dict(STATUS_CHOICES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    proposal_type: Mapped[str] = mapped_column(String(50), nullable=False)
    proposer_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(50), default="draft", nullable=False)
    votes_for: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    votes_against: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    voting_start: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    voting_end: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    implemented_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    proposer = relationship("User", foreign_keys=[proposer_id])
    voters = relationship("User", secondary=council_proposal_voters)


class ContributionType(Base, ChoiceDisplayMixin):
    __tablename__ = "contribution_types"

    CONTRIBUTION_CATEGORIES = (
        ("helping", "Helping Others"),
        ("creating", "Creating Value"),
        ("teaching", "Teaching & Mentoring"),
        ("organizing", "Organizing"),
        ("supporting", "Supporting Community"),
        ("innovating", "Innovating"),
    )
    _choice_maps = {"category": dict(CONTRIBUTION_CATEGORIES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    base_points: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    def get_category_display(self) -> str:
        return self._display_for("category")


class Contribution(Base):
    __tablename__ = "contributions"
    __table_args__ = (Index("ix_contributions_user_occ", "user_id", "occurred_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    contribution_type_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("contribution_types.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    points_earned: Mapped[int] = mapped_column(Integer, nullable=False)
    related_users: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    related_content: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    evidence: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    contribution_type = relationship("ContributionType", foreign_keys=[contribution_type_id])
    verified_by = relationship("User", foreign_keys=[verified_by_id])


class ContributionMetric(Base, ChoiceDisplayMixin):
    __tablename__ = "contribution_metrics"

    REPUTATION_LEVELS = (
        ("helper", "Helper"),
        ("creator", "Creator"),
        ("teacher", "Teacher"),
        ("leader", "Leader"),
        ("visionary", "Visionary"),
        ("legend", "Legend"),
    )
    _choice_maps = {"reputation_level": dict(REPUTATION_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    helping_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    creating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    teaching_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    organizing_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    supporting_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    innovating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_contributions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reputation_level: Mapped[str] = mapped_column(String(50), default="helper", nullable=False)
    last_calculated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_reputation_level_display(self) -> str:
        return self._display_for("reputation_level")


class Skill(Base, ChoiceDisplayMixin):
    __tablename__ = "skills"

    DIFFICULTY_LEVELS = (
        ("beginner", "Beginner"),
        ("intermediate", "Intermediate"),
        ("advanced", "Advanced"),
        ("expert", "Expert"),
    )
    _choice_maps = {"difficulty": dict(DIFFICULTY_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    prerequisites = relationship(
        "Skill",
        secondary=skill_prerequisites,
        primaryjoin=id == skill_prerequisites.c.skill_id,
        secondaryjoin=id == skill_prerequisites.c.prerequisite_id,
        backref="unlocks",
    )

    def get_difficulty_display(self) -> str:
        return self._display_for("difficulty")


class UserSkill(Base, ChoiceDisplayMixin):
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id"),)

    PROFICIENCY_LEVELS = (
        ("learning", "Learning"),
        ("practicing", "Practicing"),
        ("proficient", "Proficient"),
        ("teaching", "Teaching"),
    )
    _choice_maps = {"proficiency": dict(PROFICIENCY_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    proficiency: Mapped[str] = mapped_column(String(50), default="learning", nullable=False)
    learned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_practiced: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    teaching_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user = relationship("User", foreign_keys=[user_id])
    skill = relationship("Skill", foreign_keys=[skill_id])

    def get_proficiency_display(self) -> str:
        return self._display_for("proficiency")


class AccessibilityPreference(Base):
    __tablename__ = "accessibility_preferences"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    high_contrast: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    large_text: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reduced_motion: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    screen_reader_optimized: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    keyboard_navigation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    voice_control: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    simplified_interface: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    text_size: Mapped[str] = mapped_column(String(20), default="medium", nullable=False)
    reading_guide: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    focus_indicators: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    content_warnings: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class LanguagePreference(Base, ChoiceDisplayMixin):
    __tablename__ = "language_preferences"
    __table_args__ = (UniqueConstraint("user_id", "language_code"),)

    PROFICIENCY_CHOICES = (
        ("basic", "Basic"),
        ("conversational", "Conversational"),
        ("fluent", "Fluent"),
        ("native", "Native"),
    )
    _choice_maps = {"proficiency": dict(PROFICIENCY_CHOICES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    language_code: Mapped[str] = mapped_column(String(10), nullable=False)
    language_name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    proficiency: Mapped[str] = mapped_column(String(50), default="conversational", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_proficiency_display(self) -> str:
        return self._display_for("proficiency")


class AccessibilityAudit(Base):
    __tablename__ = "accessibility_audits"

    AUDIT_TYPES = (
        ("automated", "Automated Scan"),
        ("manual", "Manual Review"),
        ("user_report", "User Report"),
        ("screen_reader", "Screen Reader Test"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    page_or_component: Mapped[str] = mapped_column(String(200), nullable=False)
    audit_type: Mapped[str] = mapped_column(String(50), nullable=False)
    issues_found: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    severity: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="open", nullable=False)
    wcag_criterion: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    reported_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    reported_by = relationship("User", foreign_keys=[reported_by_id])

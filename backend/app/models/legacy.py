# Developer: Nawfal Aadil S (Co-Founder)
"""Legacy, Wisdom, Community Rituals, Traditions, Festivals, Remembrance, Missions, and Culture models."""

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
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, ChoiceDisplayMixin, utcnow

legacy_project_stewards = Table(
    "legacy_project_stewards",
    Base.metadata,
    Column("legacy_project_id", Uuid(as_uuid=True), ForeignKey("legacy_projects.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

wisdom_teaching_related = Table(
    "wisdom_teaching_related",
    Base.metadata,
    Column("from_teaching_id", Uuid(as_uuid=True), ForeignKey("wisdom_teachings.id", ondelete="CASCADE"), primary_key=True),
    Column("to_teaching_id", Uuid(as_uuid=True), ForeignKey("wisdom_teachings.id", ondelete="CASCADE"), primary_key=True),
)

community_ritual_co_organizers = Table(
    "community_ritual_co_organizers",
    Base.metadata,
    Column("ritual_id", Uuid(as_uuid=True), ForeignKey("community_rituals.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

community_ritual_participants = Table(
    "community_ritual_participants",
    Base.metadata,
    Column("ritual_id", Uuid(as_uuid=True), ForeignKey("community_rituals.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

kingdom_tradition_practitioners = Table(
    "kingdom_tradition_practitioners",
    Base.metadata,
    Column("tradition_id", Uuid(as_uuid=True), ForeignKey("kingdom_traditions.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

mentorship_graduation_witnesses = Table(
    "mentorship_graduation_witnesses",
    Base.metadata,
    Column("graduation_id", Uuid(as_uuid=True), ForeignKey("mentorship_graduations.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

welcome_ceremony_hosts = Table(
    "welcome_ceremony_hosts",
    Base.metadata,
    Column("ceremony_id", Uuid(as_uuid=True), ForeignKey("welcome_ceremonies.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

welcome_ceremony_witnesses = Table(
    "welcome_ceremony_witnesses",
    Base.metadata,
    Column("ceremony_id", Uuid(as_uuid=True), ForeignKey("welcome_ceremonies.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

welcome_ceremony_companions = Table(
    "welcome_ceremony_companions",
    Base.metadata,
    Column("ceremony_id", Uuid(as_uuid=True), ForeignKey("welcome_ceremonies.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

welcome_ceremony_wisdom = Table(
    "welcome_ceremony_wisdom",
    Base.metadata,
    Column("ceremony_id", Uuid(as_uuid=True), ForeignKey("welcome_ceremonies.id", ondelete="CASCADE"), primary_key=True),
    Column("teaching_id", Uuid(as_uuid=True), ForeignKey("wisdom_teachings.id", ondelete="CASCADE"), primary_key=True),
)

seasonal_festival_organizers = Table(
    "seasonal_festival_organizers",
    Base.metadata,
    Column("festival_id", Uuid(as_uuid=True), ForeignKey("seasonal_festivals.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

seasonal_festival_participants = Table(
    "seasonal_festival_participants",
    Base.metadata,
    Column("festival_id", Uuid(as_uuid=True), ForeignKey("seasonal_festivals.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

remembrance_event_participants = Table(
    "remembrance_event_participants",
    Base.metadata,
    Column("event_id", Uuid(as_uuid=True), ForeignKey("remembrance_events.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

collaborative_mission_participants = Table(
    "collaborative_mission_participants",
    Base.metadata,
    Column("mission_id", Uuid(as_uuid=True), ForeignKey("collaborative_missions.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

kingdom_culture_practitioners = Table(
    "kingdom_culture_practitioners",
    Base.metadata,
    Column("culture_id", Uuid(as_uuid=True), ForeignKey("kingdom_cultures.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

legacy_passing_wisdom = Table(
    "legacy_passing_wisdom",
    Base.metadata,
    Column("passing_id", Uuid(as_uuid=True), ForeignKey("legacy_passings.id", ondelete="CASCADE"), primary_key=True),
    Column("teaching_id", Uuid(as_uuid=True), ForeignKey("wisdom_teachings.id", ondelete="CASCADE"), primary_key=True),
)

legacy_passing_traditions = Table(
    "legacy_passing_traditions",
    Base.metadata,
    Column("passing_id", Uuid(as_uuid=True), ForeignKey("legacy_passings.id", ondelete="CASCADE"), primary_key=True),
    Column("tradition_id", Uuid(as_uuid=True), ForeignKey("kingdom_traditions.id", ondelete="CASCADE"), primary_key=True),
)

legacy_passing_witnesses = Table(
    "legacy_passing_witnesses",
    Base.metadata,
    Column("passing_id", Uuid(as_uuid=True), ForeignKey("legacy_passings.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)


class LegacyProject(Base, ChoiceDisplayMixin):
    __tablename__ = "legacy_projects"

    PROJECT_TYPES = (
        ("creation", "Creation - Art, Code, Writing"),
        ("teaching", "Teaching - Course, Guide, Tutorial"),
        ("community", "Community - Guild, Initiative, Movement"),
        ("wisdom", "Wisdom - Philosophy, Method, Framework"),
        ("service", "Service - Tool, Resource, Platform"),
        ("tradition", "Tradition - Ritual, Ceremony, Practice"),
    )
    LEGACY_STATUS = (
        ("growing", "Growing"),
        ("established", "Established"),
        ("enduring", "Enduring"),
        ("legendary", "Legendary"),
    )
    _choice_maps = {"project_type": dict(PROJECT_TYPES), "status": dict(LEGACY_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    creator_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    project_type: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="growing", nullable=False)
    content: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    artifacts: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    documentation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    beneficiaries: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    lives_touched: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    contributions_inspired: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    times_accessed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ratings: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    testimonials: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    successor_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    established_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    creator = relationship("User", foreign_keys=[creator_id])
    successor = relationship("User", foreign_keys=[successor_id])
    stewards = relationship("User", secondary=legacy_project_stewards)

    def get_project_type_display(self) -> str:
        return self._display_for("project_type")

    def get_status_display(self) -> str:
        return self._display_for("status")


class WisdomTeaching(Base, ChoiceDisplayMixin):
    __tablename__ = "wisdom_teachings"

    TEACHING_TYPES = (
        ("philosophy", "Philosophy"),
        ("method", "Method or Process"),
        ("framework", "Framework or System"),
        ("lesson", "Life Lesson"),
        ("skill", "Skill or Technique"),
        ("story", "Story or Parable"),
        ("principle", "Principle or Value"),
        ("insight", "Insight or Observation"),
    )
    _choice_maps = {"teaching_type": dict(TEACHING_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    teacher_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    teaching_type: Mapped[str] = mapped_column(String(50), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    examples: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    applications: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    context: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    source_experience: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    students: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    times_accessed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    transformations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_timeless: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    taught_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    teacher = relationship("User", foreign_keys=[teacher_id])
    related_teachings = relationship(
        "WisdomTeaching",
        secondary=wisdom_teaching_related,
        primaryjoin=id == wisdom_teaching_related.c.from_teaching_id,
        secondaryjoin=id == wisdom_teaching_related.c.to_teaching_id,
    )

    def get_teaching_type_display(self) -> str:
        return self._display_for("teaching_type")


class CommunityRitual(Base, ChoiceDisplayMixin):
    __tablename__ = "community_rituals"

    RITUAL_TYPES = (
        ("welcoming", "Welcoming Ceremony"),
        ("seasonal", "Seasonal Festival"),
        ("graduation", "Graduation or Milestone"),
        ("remembrance", "Remembrance or Memorial"),
        ("celebration", "Kingdom Celebration"),
        ("mission", "Collaborative Mission"),
        ("tradition", "Cultural Tradition"),
        ("initiation", "Initiation or Induction"),
        ("farewell", "Farewell or Transition"),
        ("spontaneous", "Spontaneous Community Moment"),
    )
    RITUAL_FREQUENCY = (
        ("once", "One-Time Event"),
        ("annual", "Annual"),
        ("seasonal", "Seasonal"),
        ("monthly", "Monthly"),
        ("weekly", "Weekly"),
        ("ongoing", "Ongoing"),
    )
    _choice_maps = {"ritual_type": dict(RITUAL_TYPES), "frequency": dict(RITUAL_FREQUENCY)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    ritual_type: Mapped[str] = mapped_column(String(50), nullable=False)
    frequency: Mapped[str] = mapped_column(String(50), default="once", nullable=False)
    purpose: Mapped[str] = mapped_column(Text, nullable=False)
    meaning: Mapped[str] = mapped_column(Text, nullable=False)
    symbolism: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    activities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    participants_roles: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    requirements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    duration_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    organizer_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    scheduled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    attendance_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    memories_created: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    community_bond_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_tradition: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    times_held: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    legacy_impact: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    organizer = relationship("User", foreign_keys=[organizer_id])
    co_organizers = relationship("User", secondary=community_ritual_co_organizers)
    participants = relationship("User", secondary=community_ritual_participants)

    def get_ritual_type_display(self) -> str:
        return self._display_for("ritual_type")

    def get_frequency_display(self) -> str:
        return self._display_for("frequency")


class RitualParticipation(Base, ChoiceDisplayMixin):
    __tablename__ = "ritual_participations"
    __table_args__ = (UniqueConstraint("ritual_id", "user_id"),)

    PARTICIPATION_ROLES = (
        ("organizer", "Organizer"),
        ("participant", "Participant"),
        ("volunteer", "Volunteer"),
        ("witness", "Witness"),
        ("honoree", "Honoree"),
        ("facilitator", "Facilitator"),
    )
    _choice_maps = {"role": dict(PARTICIPATION_ROLES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ritual_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("community_rituals.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role: Mapped[str] = mapped_column(String(50), default="participant", nullable=False)
    attended: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    contribution: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reflection: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    personal_meaning_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    connection_feeling: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    memory_created: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    would_recommend: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    feedback: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    participated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    ritual = relationship("CommunityRitual", foreign_keys=[ritual_id])
    user = relationship("User", foreign_keys=[user_id])


class KingdomTradition(Base, ChoiceDisplayMixin):
    __tablename__ = "kingdom_traditions"

    TRADITION_TYPES = (
        ("greeting", "Greeting Custom"),
        ("farewell", "Farewell Custom"),
        ("celebration", "Celebration Custom"),
        ("respect", "Respect Custom"),
        ("storytelling", "Storytelling Tradition"),
        ("gift", "Giving Tradition"),
        ("gathering", "Gathering Tradition"),
        ("honor", "Honoring Tradition"),
        ("remembrance", "Remembrance Tradition"),
        ("daily", "Daily Practice"),
    )
    _choice_maps = {"tradition_type": dict(TRADITION_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    tradition_type: Mapped[str] = mapped_column(String(50), nullable=False)
    origin_story: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    meaning: Mapped[str] = mapped_column(Text, nullable=False)
    significance: Mapped[str] = mapped_column(Text, nullable=False)
    how_to_practice: Mapped[str] = mapped_column(Text, nullable=False)
    when_to_practice: Mapped[str] = mapped_column(String(200), nullable=False)
    where_to_practice: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    participants_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_core: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    generations_practiced: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    practitioners = relationship("User", secondary=kingdom_tradition_practitioners)

    def get_tradition_type_display(self) -> str:
        return self._display_for("tradition_type")


class MentorshipGraduation(Base):
    __tablename__ = "mentorship_graduations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    mentor_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mentee_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mentorship_relationship_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("mentorship_relationships.id", ondelete="CASCADE"), nullable=False
    )
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    skills_learned: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    goals_achieved: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    transformations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    ceremony_held: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    ceremony_details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    mentee_became_mentor: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    legacy_impact: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    graduated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    mentor = relationship("User", foreign_keys=[mentor_id])
    mentee = relationship("User", foreign_keys=[mentee_id])
    mentorship_relationship = relationship("MentorshipRelationship", foreign_keys=[mentorship_relationship_id])
    witnesses = relationship("User", secondary=mentorship_graduation_witnesses)


class WelcomeCeremony(Base):
    __tablename__ = "welcome_ceremonies"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    new_member_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ceremony_name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    activities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    gifts_given: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    blessings: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    belonging_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    connections_made: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    first_friend_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    memory_created: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    kingdom_welcomes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    celebrated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    new_member = relationship("User", foreign_keys=[new_member_id])
    first_friend = relationship("User", foreign_keys=[first_friend_id])
    hosts = relationship("User", secondary=welcome_ceremony_hosts)
    witnesses = relationship("User", secondary=welcome_ceremony_witnesses)
    companions_matched = relationship("User", secondary=welcome_ceremony_companions)
    wisdom_shared = relationship("WisdomTeaching", secondary=welcome_ceremony_wisdom)


class SeasonalFestival(Base, ChoiceDisplayMixin):
    __tablename__ = "seasonal_festivals"
    __table_args__ = (UniqueConstraint("festival_type", "year"),)

    FESTIVAL_TYPES = (
        ("spring_festival", "Spring Awakening Festival"),
        ("summer_solstice", "Summer Solstice Celebration"),
        ("autumn_harvest", "Autumn Harvest Festival"),
        ("winter_solstice", "Winter Solstice Reflection"),
        ("equinox", "Equinox Balance"),
        ("new_year", "Kingdom New Year"),
        ("midyear", "Midyear Festival"),
        ("special", "Special Festival"),
    )
    _choice_maps = {"festival_type": dict(FESTIVAL_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    festival_type: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    theme: Mapped[str] = mapped_column(String(200), nullable=False)
    lore: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    activities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    quests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    season: Mapped[str] = mapped_column(String(50), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    attendance_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    community_bond_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    memories_created: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    traditions_established: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_annual: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    times_celebrated: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    organizers = relationship("User", secondary=seasonal_festival_organizers)
    participants = relationship("User", secondary=seasonal_festival_participants)

    def get_festival_type_display(self) -> str:
        return self._display_for("festival_type")


class RemembranceEvent(Base, ChoiceDisplayMixin):
    __tablename__ = "remembrance_events"

    REMEMBRANCE_TYPES = (
        ("member_milestone", "Member Milestone"),
        ("anniversary", "Anniversary"),
        ("memorial", "Memorial"),
        ("tribute", "Tribute"),
        ("legacy_honor", "Legacy Honor"),
        ("community_loss", "Community Loss"),
        ("historical", "Historical Event"),
    )
    _choice_maps = {"remembrance_type": dict(REMEMBRANCE_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    remembrance_type: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    honoree_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True
    )
    significance: Mapped[str] = mapped_column(Text, nullable=False)
    activities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    stories_shared: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    memories_shared: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    organizer_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    remembered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    participants_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    emotional_impact: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_annual: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    times_remembered: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    honoree = relationship("User", foreign_keys=[honoree_id])
    organizer = relationship("User", foreign_keys=[organizer_id])
    participants = relationship("User", secondary=remembrance_event_participants)

    def get_remembrance_type_display(self) -> str:
        return self._display_for("remembrance_type")


class CollaborativeMission(Base, ChoiceDisplayMixin):
    __tablename__ = "collaborative_missions"

    MISSION_TYPES = (
        ("building", "Building Project"),
        ("exploration", "Exploration Mission"),
        ("service", "Community Service"),
        ("celebration", "Celebration Preparation"),
        ("support", "Support Initiative"),
        ("creation", "Collaborative Creation"),
        ("transformation", "Kingdom Transformation"),
        ("discovery", "Discovery Expedition"),
    )
    MISSION_STATUS = (
        ("planning", "Planning"),
        ("active", "Active"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
        ("legendary", "Legendary - Completed"),
    )
    _choice_maps = {"mission_type": dict(MISSION_TYPES), "status": dict(MISSION_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    mission_type: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="planning", nullable=False)
    objectives: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    requirements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    mission_leader_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    teams: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    progress_percentage: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    milestones_completed: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    contributions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    participants_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_contributions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    community_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_legendary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    legacy_impact: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    mission_leader = relationship("User", foreign_keys=[mission_leader_id])
    participants = relationship("User", secondary=collaborative_mission_participants)

    def get_mission_type_display(self) -> str:
        return self._display_for("mission_type")

    def get_status_display(self) -> str:
        return self._display_for("status")


class KingdomCulture(Base, ChoiceDisplayMixin):
    __tablename__ = "kingdom_cultures"

    CULTURE_ASPECTS = (
        ("value", "Core Value"),
        ("custom", "Custom or Practice"),
        ("tradition", "Tradition"),
        ("belief", "Shared Belief"),
        ("norm", "Social Norm"),
        ("symbol", "Symbol or Icon"),
        ("language", "Language or Phrase"),
        ("story", "Origin Story"),
    )
    _choice_maps = {"aspect_type": dict(CULTURE_ASPECTS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    aspect_type: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    meaning: Mapped[str] = mapped_column(Text, nullable=False)
    origin: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    how_to_embrace: Mapped[str] = mapped_column(Text, nullable=False)
    examples: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    adoption_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_core: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_evolving: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    evolution_history: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    established_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_evolved: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    practitioners = relationship("User", secondary=kingdom_culture_practitioners)


class LegacyPassing(Base, ChoiceDisplayMixin):
    __tablename__ = "legacy_passings"

    PASSING_TYPES = (
        ("project", "Project Stewardship"),
        ("teaching", "Teaching Responsibility"),
        ("wisdom", "Wisdom Preservation"),
        ("guild", "Guild Leadership"),
        ("tradition", "Tradition Keeper"),
        ("mentorship", "Mentorship Legacy"),
    )
    _choice_maps = {"passing_type": dict(PASSING_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    from_member_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    to_member_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    passing_type: Mapped[str] = mapped_column(String(50), nullable=False)
    legacy_project_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("legacy_projects.id", ondelete="SET NULL"), nullable=True
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    responsibilities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ceremony_held: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    successful_transition: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    legacy_continues: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    passed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    from_member = relationship("User", foreign_keys=[from_member_id])
    to_member = relationship("User", foreign_keys=[to_member_id])
    legacy_project = relationship("LegacyProject", foreign_keys=[legacy_project_id])
    wisdom_teachings = relationship("WisdomTeaching", secondary=legacy_passing_wisdom)
    traditions = relationship("KingdomTradition", secondary=legacy_passing_traditions)
    witnesses = relationship("User", secondary=legacy_passing_witnesses)

    def get_passing_type_display(self) -> str:
        return self._display_for("passing_type")


class MemberLegacy(Base, ChoiceDisplayMixin):
    __tablename__ = "member_legacies"

    LEGACY_LEVELS = (
        ("newcomer", "Newcomer"),
        ("member", "Member"),
        ("contributor", "Contributor"),
        ("elder", "Elder"),
        ("legend", "Legend"),
        ("immortal", "Immortal - Eternal Legacy"),
    )
    _choice_maps = {"legacy_level": dict(LEGACY_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    creations_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    teachings_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    mentorship_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    friendships_formed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    lives_touched: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    active_legacy_projects: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_legacy_projects: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    legacy_projects_inherited: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wisdom_teachings_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wisdom_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    traditions_established: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    traditions_practiced: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    kingdom_contributions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    legacy_level: Mapped[str] = mapped_column(String(50), default="newcomer", nullable=False)
    legacy_story: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    epitaph: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    legacy_established_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_legacy_activity: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_legacy_level_display(self) -> str:
        return self._display_for("legacy_level")

# Developer: Nawfal Aadil S (Co-Founder)
"""Living Kingdom, Season, WorldEvent, Guild, Discovery, Achievement, and WorldState models."""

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

world_event_participants = Table(
    "world_event_participants",
    Base.metadata,
    Column("world_event_id", Uuid(as_uuid=True), ForeignKey("world_events.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

guild_leaders = Table(
    "guild_leaders",
    Base.metadata,
    Column("guild_id", Uuid(as_uuid=True), ForeignKey("guilds.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

guild_members = Table(
    "guild_members",
    Base.metadata,
    Column("guild_id", Uuid(as_uuid=True), ForeignKey("guilds.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

hidden_discovery_discoverers = Table(
    "hidden_discovery_discoverers",
    Base.metadata,
    Column("discovery_id", Uuid(as_uuid=True), ForeignKey("hidden_discoveries.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

kingdom_achievement_participants = Table(
    "kingdom_achievement_participants",
    Base.metadata,
    Column("achievement_id", Uuid(as_uuid=True), ForeignKey("kingdom_achievements.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

world_state_affected_members = Table(
    "world_state_affected_members",
    Base.metadata,
    Column("world_state_id", Uuid(as_uuid=True), ForeignKey("world_states.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)


class Kingdom(Base):
    __tablename__ = "kingdoms"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), default="House of Ravana", nullable=False)
    description: Mapped[str] = mapped_column(Text, default="A living world where every member matters", nullable=False)
    current_season: Mapped[str] = mapped_column(String(50), default="spring", nullable=False)
    season_progress: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    day_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    year_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    world_events_active: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    discoveries_made: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    guild_achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    total_members: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_quests_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_creations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_friendships: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    world_mood: Mapped[str] = mapped_column(String(50), default="peaceful", nullable=False)
    world_energy: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Season(Base, ChoiceDisplayMixin):
    __tablename__ = "seasons"
    __table_args__ = (UniqueConstraint("kingdom_id", "year", "season_type"),)

    SEASON_TYPES = (
        ("spring", "Spring - Renewal & Growth"),
        ("summer", "Summer - Celebration & Abundance"),
        ("autumn", "Autumn - Reflection & Harvest"),
        ("winter", "Winter - Rest & Wisdom"),
    )
    _choice_maps = {"season_type": dict(SEASON_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    kingdom_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("kingdoms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    season_type: Mapped[str] = mapped_column(String(50), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    theme: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    special_quests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    hidden_discoveries: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    seasonal_achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_days: Mapped[int] = mapped_column(Integer, default=90, nullable=False)
    world_changes: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    member_milestones: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    kingdom = relationship("Kingdom", foreign_keys=[kingdom_id])

    def get_season_type_display(self) -> str:
        return self._display_for("season_type")


class WorldEvent(Base, ChoiceDisplayMixin):
    __tablename__ = "world_events"

    EVENT_TYPES = (
        ("seasonal", "Seasonal Event"),
        ("festival", "Festival"),
        ("crisis", "World Crisis"),
        ("celebration", "Celebration"),
        ("discovery", "Major Discovery"),
        ("transformation", "World Transformation"),
        ("community", "Community Initiative"),
        ("mystery", "Mystery Event"),
    )
    EVENT_STATUS = (
        ("upcoming", "Upcoming"),
        ("active", "Active"),
        ("ongoing", "Ongoing"),
        ("completed", "Completed"),
        ("legendary", "Legendary - Completed"),
    )
    _choice_maps = {"event_type": dict(EVENT_TYPES), "status": dict(EVENT_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    kingdom_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("kingdoms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="upcoming", nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    lore: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    objectives: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    requirements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    completion_percentage: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    community_progress: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    world_changes: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    member_impact: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    kingdom = relationship("Kingdom", foreign_keys=[kingdom_id])
    participants = relationship("User", secondary=world_event_participants)

    def get_event_type_display(self) -> str:
        return self._display_for("event_type")

    def get_status_display(self) -> str:
        return self._display_for("status")


class Guild(Base, ChoiceDisplayMixin):
    __tablename__ = "guilds"

    GUILD_TYPES = (
        ("interest", "Interest Guild"),
        ("project", "Project Guild"),
        ("learning", "Learning Guild"),
        ("support", "Support Guild"),
        ("creative", "Creative Guild"),
        ("service", "Service Guild"),
        ("exploration", "Exploration Guild"),
        ("tradition", "Tradition Guild"),
    )
    GUILD_STATUS = (
        ("forming", "Forming"),
        ("active", "Active"),
        ("growing", "Growing"),
        ("established", "Established"),
        ("legendary", "Legendary"),
    )
    _choice_maps = {"guild_type": dict(GUILD_TYPES), "status": dict(GUILD_STATUS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    guild_type: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="forming", nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    purpose: Mapped[str] = mapped_column(Text, nullable=False)
    values: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    founder_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    member_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    max_members: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    experience_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    guild_quests_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    guild_projects: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    milestones: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    guild_crests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    meeting_place: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    last_active: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    founder = relationship("User", foreign_keys=[founder_id])
    leaders = relationship("User", secondary=guild_leaders)
    members = relationship("User", secondary=guild_members)

    def get_guild_type_display(self) -> str:
        return self._display_for("guild_type")

    def get_status_display(self) -> str:
        return self._display_for("status")


class GuildMembership(Base, ChoiceDisplayMixin):
    __tablename__ = "guild_memberships"
    __table_args__ = (UniqueConstraint("user_id", "guild_id"),)

    MEMBER_ROLES = (
        ("member", "Member"),
        ("veteran", "Veteran"),
        ("elder", "Elder"),
        ("leader", "Leader"),
        ("founder", "Founder"),
    )
    _choice_maps = {"role": dict(MEMBER_ROLES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    guild_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("guilds.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(50), default="member", nullable=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    contributions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    quests_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    left_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    guild_xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    personal_achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    guild = relationship("Guild", foreign_keys=[guild_id])

    def get_role_display(self) -> str:
        return self._display_for("role")


class HiddenDiscovery(Base, ChoiceDisplayMixin):
    __tablename__ = "hidden_discoveries"

    DISCOVERY_TYPES = (
        ("location", "Hidden Location"),
        ("story", "Hidden Story"),
        ("creature", "Mysterious Creature"),
        ("artifact", "Ancient Artifact"),
        ("knowledge", "Forgotten Knowledge"),
        ("path", "Secret Path"),
        ("tradition", "Lost Tradition"),
        ("wisdom", "Ancient Wisdom"),
    )
    RARITY_LEVELS = (
        ("common", "Common"),
        ("uncommon", "Uncommon"),
        ("rare", "Rare"),
        ("epic", "Epic"),
        ("legendary", "Legendary"),
    )
    _choice_maps = {"discovery_type": dict(DISCOVERY_TYPES), "rarity": dict(RARITY_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    discovery_type: Mapped[str] = mapped_column(String(50), nullable=False)
    rarity: Mapped[str] = mapped_column(String(50), default="common", nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    lore: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    required_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    required_path: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    required_strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    special_rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    unlocks: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    times_discovered: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    kingdom_impact: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    discovered_by = relationship("User", secondary=hidden_discovery_discoverers)

    def get_discovery_type_display(self) -> str:
        return self._display_for("discovery_type")

    def get_rarity_display(self) -> str:
        return self._display_for("rarity")


class UserDiscovery(Base):
    __tablename__ = "user_discoveries"
    __table_args__ = (UniqueConstraint("user_id", "discovery_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    discovery_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("hidden_discoveries.id", ondelete="CASCADE"), nullable=False
    )
    discovered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    context: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    was_first: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_memory: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    memory_created_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("living_memories.id", ondelete="SET NULL"), nullable=True
    )

    user = relationship("User", foreign_keys=[user_id])
    discovery = relationship("HiddenDiscovery", foreign_keys=[discovery_id])
    memory_created = relationship("LivingMemory", foreign_keys=[memory_created_id])


class KingdomAchievement(Base, ChoiceDisplayMixin):
    __tablename__ = "kingdom_achievements"

    ACHIEVEMENT_TYPES = (
        ("community", "Community Achievement"),
        ("guild", "Guild Achievement"),
        ("world", "World Achievement"),
        ("cooperative", "Cooperative Quest"),
        ("legacy", "Legacy Achievement"),
    )
    _choice_maps = {"achievement_type": dict(ACHIEVEMENT_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    kingdom_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("kingdoms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    achievement_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    requirements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    target_value: Mapped[int] = mapped_column(Integer, nullable=False)
    current_progress: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    special_rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    kingdom_rewards: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    kingdom = relationship("Kingdom", foreign_keys=[kingdom_id])
    participants = relationship("User", secondary=kingdom_achievement_participants)

    def get_achievement_type_display(self) -> str:
        return self._display_for("achievement_type")


class WorldState(Base, ChoiceDisplayMixin):
    __tablename__ = "world_states"

    STATE_TYPES = (
        ("location", "Location Change"),
        ("npc", "NPC Update"),
        ("quest", "Quest Availability"),
        ("discovery", "Discovery Revealed"),
        ("weather", "Weather/Atmosphere"),
        ("celebration", "Celebration"),
        ("challenge", "World Challenge"),
    )
    _choice_maps = {"state_type": dict(STATE_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    kingdom_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("kingdoms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    state_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    state_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_permanent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    triggered_by: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    impact_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    kingdom = relationship("Kingdom", foreign_keys=[kingdom_id])
    affected_members = relationship("User", secondary=world_state_affected_members)

    def get_state_type_display(self) -> str:
        return self._display_for("state_type")

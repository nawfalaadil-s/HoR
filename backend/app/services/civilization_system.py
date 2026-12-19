# Developer: Nawfal Aadil S (Co-Founder)
"""Civilization System — creates a living civilization with unique kingdom identity."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.db.base import utcnow
from app.models.kingdom import (
    Guild,
    GuildMembership,
    HiddenDiscovery,
    WorldEvent,
)
from app.models.legacy import (
    CommunityRitual,
    KingdomTradition,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    SeasonalFestival,
    WelcomeCeremony,
    WisdomTeaching,
)
from app.models.memory import LivingMemory, RealWorldImpact
from app.models.onboarding import Relationship
from app.models.quest import QuestCompletion
from app.models.user import User
from app.repositories.base import get_or_create_kingdom

logger = logging.getLogger("cassie")


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


class CivilizationSystem:
    """Builds the kingdom's unique identity across traditions, ceremonies, lore, and guilds."""

    def __init__(self, db: Session):
        self.db = db
        self.kingdom = get_or_create_kingdom(db)

    def get_kingdom_greeting(self, user: User) -> dict[str, Any]:
        greeting = {
            "type": "standard",
            "message": "",
            "ritual": "",
            "cassie_welcome": "",
        }
        last_memory = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == user.id)
            .order_by(LivingMemory.occurred_at.desc())
            .first()
        )
        if not last_memory:
            greeting["type"] = "first_visit"
            greeting["message"] = "Welcome, traveler. The kingdom has been waiting for you."
            greeting["ritual"] = "Welcome Ceremony"
            greeting["cassie_welcome"] = "Cassie greets you with open arms. Your journey begins now."
            return greeting

        now = utcnow()
        last_dt = _aware(last_memory.occurred_at) or now
        days_since = (now - last_dt).days
        if days_since == 0:
            greeting["type"] = "returning_today"
            greeting["message"] = f"Welcome back, {user.username}. The kingdom feels brighter with you here."
            greeting["ritual"] = "Daily Return"
            greeting["cassie_welcome"] = "Cassie noticed you're back. Your presence matters."
        elif days_since < 7:
            greeting["type"] = "returning_soon"
            greeting["message"] = f"Welcome back, {user.username}. We've missed you."
            greeting["ritual"] = "Friendly Return"
            greeting["cassie_welcome"] = "Cassie is glad you're back. Let's see what changed while you were away."
        elif days_since < 30:
            greeting["type"] = "returning"
            greeting["message"] = f"Welcome home, {user.username}. The kingdom has changed in your absence."
            greeting["ritual"] = "Homecoming"
            greeting["cassie_welcome"] = "Cassie has been keeping track of the kingdom's changes for you."
        else:
            greeting["type"] = "long_return"
            greeting["message"] = f"Welcome back, {user.username}. It's been too long."
            greeting["ritual"] = "Grand Homecoming"
            greeting["cassie_welcome"] = "Cassie is overjoyed to see you. So much has happened!"

        first_memory = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == user.id)
            .order_by(LivingMemory.occurred_at.asc())
            .first()
        )
        if first_memory and first_memory.occurred_at.month == now.month and first_memory.occurred_at.day == now.day:
            years = now.year - first_memory.occurred_at.year
            greeting["type"] = "anniversary"
            greeting["message"] = f"Happy anniversary, {user.username}. {years} year{'s' if years > 1 else ''} in the kingdom."
            greeting["ritual"] = "Anniversary Celebration"
            greeting["cassie_welcome"] = f"Cassie is celebrating {years} year{'s' if years > 1 else ''} of your journey."

        active_festival = (
            self.db.query(SeasonalFestival)
            .filter(SeasonalFestival.started_at <= now, SeasonalFestival.ended_at >= now)
            .first()
        )
        if active_festival:
            greeting["message"] += f" {active_festival.title} is underway!"
            greeting["ritual"] = f"Festival Greeting - {active_festival.title}"

        return greeting

    def get_kingdom_symbols(self) -> dict[str, Any]:
        symbols: dict[str, Any] = {
            "primary_symbol": "The Eternal Flame",
            "secondary_symbols": [],
            "colors": {
                "primary": "#C17E58",
                "secondary": "#D4A574",
                "accent": "#8B4513",
            },
            "meaning": "The flame represents the eternal light of community, never dimming, always growing.",
        }

        guilds = self.db.query(Guild).filter(Guild.member_count > 0).order_by(Guild.member_count.desc()).limit(5).all()
        for guild in guilds:
            symbols["secondary_symbols"].append({
                "name": guild.name,
                "type": guild.get_guild_type_display(),
                "meaning": (guild.purpose or "")[:100],
            })

        legacies = (
            self.db.query(LegacyProject)
            .filter(LegacyProject.status.in_(["established", "enduring", "legendary"]))
            .order_by(LegacyProject.total_impact_score.desc())
            .limit(3)
            .all()
        )
        for legacy in legacies:
            symbols["secondary_symbols"].append({
                "name": legacy.title,
                "type": legacy.get_project_type_display(),
                "creator": legacy.creator.username if legacy.creator else None,
                "meaning": (legacy.description or "")[:100],
            })
        return symbols

    def get_kingdom_traditions(self) -> list[dict[str, Any]]:
        traditions: list[dict[str, Any]] = []
        core = (
            self.db.query(KingdomTradition)
            .filter(KingdomTradition.is_core.is_(True), KingdomTradition.is_active.is_(True))
            .all()
        )
        for tradition in core:
            traditions.append({
                "name": tradition.name,
                "type": tradition.get_tradition_type_display(),
                "description": tradition.description,
                "meaning": tradition.meaning,
                "how_to_practice": tradition.how_to_practice,
                "when_to_practice": tradition.when_to_practice,
                "participants_count": tradition.participants_count,
                "generations_practiced": tradition.generations_practiced,
                "is_core": True,
            })

        community = (
            self.db.query(KingdomTradition)
            .filter(KingdomTradition.is_core.is_(False), KingdomTradition.is_active.is_(True))
            .order_by(KingdomTradition.participants_count.desc())
            .limit(10)
            .all()
        )
        for tradition in community:
            traditions.append({
                "name": tradition.name,
                "type": tradition.get_tradition_type_display(),
                "description": tradition.description,
                "meaning": tradition.meaning,
                "how_to_practice": tradition.how_to_practice,
                "when_to_practice": tradition.when_to_practice,
                "participants_count": tradition.participants_count,
                "generations_practiced": tradition.generations_practiced,
                "is_core": False,
            })
        return traditions

    def get_kingdom_ceremonies(self) -> list[dict[str, Any]]:
        now = utcnow()
        ceremonies: list[dict[str, Any]] = []

        welcomes = (
            self.db.query(WelcomeCeremony)
            .filter(WelcomeCeremony.celebrated_at >= now - timedelta(days=30))
            .order_by(WelcomeCeremony.celebrated_at.desc())
            .limit(5)
            .all()
        )
        for ceremony in welcomes:
            ceremonies.append({
                "type": "welcome",
                "title": ceremony.ceremony_name,
                "description": ceremony.description,
                "honoree": ceremony.new_member.username if ceremony.new_member else "A new member",
                "attendance": len(ceremony.witnesses or []) + len(ceremony.hosts or []),
                "occurred_at": ceremony.celebrated_at.isoformat(),
                "cassie_note": "Cassie welcomed them with open arms.",
            })

        graduations = (
            self.db.query(MentorshipGraduation)
            .filter(MentorshipGraduation.graduated_at >= now - timedelta(days=30))
            .order_by(MentorshipGraduation.graduated_at.desc())
            .limit(5)
            .all()
        )
        for graduation in graduations:
            mentee_name = graduation.mentee.username if graduation.mentee else "Member"
            mentor_name = graduation.mentor.username if graduation.mentor else "Mentor"
            ceremonies.append({
                "type": "graduation",
                "title": f"{mentee_name}'s Graduation",
                "description": f"Graduated from {mentor_name}'s mentorship",
                "honoree": mentee_name,
                "mentor": mentor_name,
                "occurred_at": graduation.graduated_at.isoformat(),
                "cassie_note": "Cassie celebrated this milestone of growth.",
            })

        festivals = (
            self.db.query(SeasonalFestival)
            .filter(
                SeasonalFestival.started_at >= now - timedelta(days=7),
                SeasonalFestival.started_at <= now + timedelta(days=30),
            )
            .order_by(SeasonalFestival.started_at.asc())
            .limit(5)
            .all()
        )
        for festival in festivals:
            ceremonies.append({
                "type": "festival",
                "title": festival.title,
                "description": festival.lore or festival.description,
                "festival_type": festival.get_festival_type_display(),
                "season": festival.season,
                "year": festival.year,
                "started_at": festival.started_at.isoformat(),
                "cassie_note": f"Cassie invites you to celebrate {festival.title}.",
            })

        return ceremonies[:10]

    def get_guild_culture(self) -> list[dict[str, Any]]:
        guild_culture: list[dict[str, Any]] = []
        active_guilds = (
            self.db.query(Guild)
            .filter(Guild.status.in_(["active", "growing", "established", "legendary"]))
            .order_by(Guild.member_count.desc())
            .limit(10)
            .all()
        )
        for guild in active_guilds:
            memberships = (
                self.db.query(GuildMembership)
                .filter(GuildMembership.guild_id == guild.id, GuildMembership.is_active.is_(True))
                .all()
            )
            guild_culture.append({
                "name": guild.name,
                "type": guild.get_guild_type_display(),
                "status": guild.get_status_display(),
                "member_count": guild.member_count,
                "purpose": guild.purpose,
                "values": guild.values,
                "achievements": {
                    "quests_completed": sum(gm.quests_completed for gm in memberships),
                    "contributions": sum(gm.contributions for gm in memberships),
                    "level": guild.level,
                },
                "traditions": guild.achievements,
                "meeting_place": guild.meeting_place,
                "cassie_note": f"Cassie has watched {guild.name} grow into a vibrant community.",
            })
        return guild_culture

    def get_kingdom_lore(self) -> dict[str, Any]:
        season = (self.kingdom.current_season or "spring").title()
        year = self.kingdom.year_count
        lore: dict[str, Any] = {
            "origin": "House of Ravana was founded by travelers seeking a place where every voice matters.",
            "current_chapter": f"Year {year}: The {season} of Growth",
            "recent_events": [],
            "legendary_moments": [],
            "community_stories": [],
        }

        recent_events = (
            self.db.query(WorldEvent)
            .filter(WorldEvent.kingdom_id == self.kingdom.id, WorldEvent.status.in_(["active", "ongoing", "completed"]))
            .order_by(WorldEvent.started_at.desc())
            .limit(5)
            .all()
        )
        for event in recent_events:
            lore["recent_events"].append({
                "title": event.title,
                "type": event.get_event_type_display(),
                "description": event.lore or (event.description or "")[:200],
                "status": event.get_status_display(),
            })

        legendary_events = (
            self.db.query(WorldEvent)
            .filter(WorldEvent.kingdom_id == self.kingdom.id, WorldEvent.status == "legendary")
            .order_by(WorldEvent.ended_at.desc())
            .limit(5)
            .all()
        )
        for event in legendary_events:
            lore["legendary_moments"].append({
                "title": event.title,
                "description": event.lore or (event.description or "")[:200],
                "occurred_at": event.ended_at.isoformat() if event.ended_at else None,
            })

        recent_impacts = (
            self.db.query(RealWorldImpact)
            .filter(RealWorldImpact.impact_score >= 10)
            .order_by(RealWorldImpact.occurred_at.desc())
            .limit(5)
            .all()
        )
        for impact in recent_impacts:
            lore["community_stories"].append({
                "title": impact.title,
                "category": impact.get_category_display(),
                "description": (impact.description or "")[:200],
                "lives_touched": len(impact.related_users) if impact.related_users else 0,
                "occurred_at": impact.occurred_at.isoformat(),
            })

        return lore

    def get_kingdom_identity(self) -> dict[str, Any]:
        total_members = self.db.query(User).count()
        identity: dict[str, Any] = {
            "total_members": total_members,
            "total_friendships": self.db.query(Relationship).filter(Relationship.is_active.is_(True)).count(),
            "total_quests": self.db.query(QuestCompletion).count(),
            "total_impacts": self.db.query(RealWorldImpact).count(),
            "total_legacies": self.db.query(LegacyProject).filter(LegacyProject.is_active.is_(True)).count(),
            "total_wisdom": self.db.query(WisdomTeaching).count(),
            "total_traditions": self.db.query(KingdomTradition).filter(KingdomTradition.is_active.is_(True)).count(),
            "core_values": [],
            "community_spirit": "thriving",
        }
        traditions = (
            self.db.query(KingdomTradition)
            .filter(KingdomTradition.is_core.is_(True), KingdomTradition.is_active.is_(True))
            .limit(5)
            .all()
        )
        for tradition in traditions:
            identity["core_values"].append({"name": tradition.name, "meaning": tradition.meaning})

        if total_members < 10:
            identity["community_spirit"] = "forming"
        elif total_members < 50:
            identity["community_spirit"] = "growing"
        elif total_members < 200:
            identity["community_spirit"] = "thriving"
        else:
            identity["community_spirit"] = "legendary"
        return identity

    def get_living_locations(self) -> list[dict[str, Any]]:
        locations: list[dict[str, Any]] = []
        guilds = self.db.query(Guild).filter(Guild.member_count > 0).order_by(Guild.member_count.desc()).limit(10).all()
        for guild in guilds:
            founder_name = guild.founder.username if guild.founder else "Founder"
            locations.append({
                "type": "guild_hall",
                "name": guild.name,
                "description": guild.purpose,
                "status": guild.get_status_display(),
                "activity_level": "high" if guild.status in ["established", "legendary"] else "medium",
                "history": f"Founded by {founder_name}, now home to {guild.member_count} members",
            })

        discoveries = (
            self.db.query(HiddenDiscovery)
            .filter(HiddenDiscovery.is_hidden.is_(False))
            .order_by(HiddenDiscovery.times_discovered.desc())
            .limit(10)
            .all()
        )
        for discovery in discoveries:
            locations.append({
                "type": "discovery",
                "name": discovery.name,
                "description": discovery.lore or discovery.description,
                "rarity": discovery.get_rarity_display(),
                "location": discovery.location,
                "times_discovered": discovery.times_discovered,
                "history": f"Discovered by the community, shared {discovery.times_discovered} times",
            })

        rituals = (
            self.db.query(CommunityRitual)
            .filter(CommunityRitual.is_tradition.is_(True))
            .order_by(CommunityRitual.times_held.desc())
            .limit(5)
            .all()
        )
        for ritual in rituals:
            locations.append({
                "type": "ritual_space",
                "name": ritual.title,
                "description": ritual.purpose,
                "frequency": ritual.get_frequency_display(),
                "attendance": ritual.attendance_count,
                "history": f"Gathered {ritual.times_held} times, bringing the community together",
            })
        return locations[:15]

    def get_evolving_lore(self) -> list[dict[str, Any]]:
        lore_entries: list[dict[str, Any]] = [
            {
                "type": "founding",
                "title": "The Founding",
                "description": "House of Ravana was founded on the principle that every member matters.",
                "era": "Year 1",
                "significance": "legendary",
            }
        ]
        recent_events = (
            self.db.query(WorldEvent)
            .filter(WorldEvent.kingdom_id == self.kingdom.id, WorldEvent.status.in_(["completed", "legendary"]))
            .order_by(WorldEvent.ended_at.desc())
            .limit(5)
            .all()
        )
        for event in recent_events:
            lore_entries.append({
                "type": "world_event",
                "title": event.title,
                "description": event.lore or (event.description or "")[:200],
                "era": f"Year {self.kingdom.year_count}",
                "significance": event.get_status_display(),
            })

        legends = (
            self.db.query(MemberLegacy)
            .filter(MemberLegacy.legacy_level.in_(["legend", "immortal"]))
            .order_by(MemberLegacy.total_impact_score.desc())
            .limit(5)
            .all()
        )
        for legend in legends:
            uname = legend.user.username if legend.user else "Member"
            lore_entries.append({
                "type": "legend",
                "title": f"{uname}'s Legacy",
                "description": legend.legacy_story[:200] if legend.legacy_story else f"A {legend.get_legacy_level_display()} of the kingdom",
                "era": f"Year {self.kingdom.year_count}",
                "significance": "legendary",
            })
        return lore_entries[:10]

    def get_community_identity(self) -> dict[str, Any]:
        return {
            "name": self.kingdom.name,
            "motto": "Every member matters. Every action creates ripples. Every legacy endures.",
            "symbols": self.get_kingdom_symbols(),
            "traditions": self.get_kingdom_traditions(),
            "ceremonies": self.get_kingdom_ceremonies(),
            "guild_culture": self.get_guild_culture(),
            "lore": self.get_kingdom_lore(),
            "identity": self.get_kingdom_identity(),
            "locations": self.get_living_locations(),
            "evolving_lore": self.get_evolving_lore(),
            "cassie_presence": "Cassie is the heart of the kingdom, weaving stories and connections.",
        }

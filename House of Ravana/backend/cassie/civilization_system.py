"""
Civilization System - Creates a true living civilization with unique identity.
Every kingdom develops its own culture through member actions.
"""

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List
from django.contrib.auth.models import User
from django.db.models import Q, Count, Sum

from .models import (
    Kingdom,
    KingdomTradition,
    KingdomCulture,
    CommunityRitual,
    RitualParticipation,
    WelcomeCeremony,
    MentorshipGraduation,
    WorldEvent,
    SeasonalFestival,
    Guild,
    GuildMembership,
    HiddenDiscovery,
    QuestCompletion,
    Relationship,
    LivingMemory,
    WisdomTeaching,
    LegacyProject,
    RealWorldImpact,
    MemberLegacy,
)

logger = logging.getLogger("cassie")


class CivilizationSystem:
    """
    The civilization system creates unique kingdom identity through:
    - Greetings and farewells
    - Symbols and icons
    - Traditions and rituals
    - Ceremonies and festivals
    - Guild culture
    - Kingdom history
    - Living locations
    - Evolving lore
    - Community identity
    """
    
    def __init__(self):
        self.kingdom = self._get_kingdom()
    
    def _get_kingdom(self) -> Kingdom:
        """Get or create the kingdom."""
        kingdom, _ = Kingdom.objects.get_or_create(
            name="House of Ravana",
            defaults={"description": "A living world where every member matters"}
        )
        return kingdom
    
    def get_kingdom_greeting(self, user: User) -> Dict[str, Any]:
        """
        Generate a unique greeting based on:
        - Time since last visit
        - User's journey in the kingdom
        - Current kingdom state
        - Special occasions
        """
        greeting = {
            "type": "standard",
            "message": "",
            "ritual": "",
            "cassie_welcome": "",
        }
        
        # Check if first visit
        has_memories = LivingMemory.objects.filter(user=user).exists()
        if not has_memories:
            greeting["type"] = "first_visit"
            greeting["message"] = "Welcome, traveler. The kingdom has been waiting for you."
            greeting["ritual"] = "Welcome Ceremony"
            greeting["cassie_welcome"] = "Cassie greets you with open arms. Your journey begins now."
            return greeting
        
        # Check time since last visit
        last_memory = LivingMemory.objects.filter(user=user).order_by("-occurred_at").first()
        if last_memory:
            days_since = (datetime.now() - last_memory.occurred_at).days
            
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
        
        # Check for special occasions
        today = datetime.now()
        
        # Check if it's an anniversary
        first_memory = LivingMemory.objects.filter(user=user).order_by("occurred_at").first()
        if first_memory:
            if (first_memory.occurred_at.month == today.month and 
                first_memory.occurred_at.day == today.day):
                greeting["type"] = "anniversary"
                years = today.year - first_memory.occurred_at.year
                greeting["message"] = f"Happy anniversary, {user.username}. {years} year{'s' if years > 1 else ''} in the kingdom."
                greeting["ritual"] = "Anniversary Celebration"
                greeting["cassie_welcome"] = f"Cassie is celebrating {years} year{'s' if years > 1 else ''} of your journey."
        
        # Check for festivals
        active_festival = SeasonalFestival.objects.filter(
            started_at__lte=datetime.now(),
            ended_at__gte=datetime.now()
        ).first()
        
        if active_festival:
            greeting["message"] += f" {active_festival.title} is underway!"
            greeting["ritual"] = f"Festival Greeting - {active_festival.title}"
        
        return greeting
    
    def get_kingdom_symbols(self) -> Dict[str, Any]:
        """
        Get the kingdom's unique symbols and icons.
        These evolve based on member contributions and achievements.
        """
        symbols = {
            "primary_symbol": "The Eternal Flame",
            "secondary_symbols": [],
            "colors": {
                "primary": "#C17E58",  # Terracotta
                "secondary": "#D4A574",  # Gold
                "accent": "#8B4513",  # Brown
            },
            "meaning": "The flame represents the eternal light of community, never dimming, always growing.",
        }
        
        # Add guild symbols
        guilds = Guild.objects.filter(member_count__gt=0).order_by("-member_count")[:5]
        for guild in guilds:
            symbols["secondary_symbols"].append({
                "name": guild.name,
                "type": guild.get_guild_type_display(),
                "meaning": guild.purpose[:100],
            })
        
        # Add legacy symbols
        legacies = LegacyProject.objects.filter(
            status__in=["established", "enduring", "legendary"]
        ).order_by("-total_impact_score")[:3]
        
        for legacy in legacies:
            symbols["secondary_symbols"].append({
                "name": legacy.title,
                "type": legacy.get_project_type_display(),
                "creator": legacy.creator.username,
                "meaning": legacy.description[:100],
            })
        
        return symbols
    
    def get_kingdom_traditions(self) -> List[Dict[str, Any]]:
        """
        Get the kingdom's living traditions.
        Traditions are created and maintained by the community.
        """
        traditions = []
        
        # Core traditions (always active)
        core_traditions = KingdomTradition.objects.filter(is_core=True, is_active=True)
        for tradition in core_traditions:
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
        
        # Community traditions
        community_traditions = KingdomTradition.objects.filter(is_core=False, is_active=True).order_by("-participants_count")[:10]
        for tradition in community_traditions:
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
    
    def get_kingdom_ceremonies(self) -> List[Dict[str, Any]]:
        """
        Get upcoming and recent ceremonies.
        Ceremonies mark important moments in the kingdom's life.
        """
        ceremonies = []
        
        # Welcome ceremonies
        recent_welcomes = WelcomeCeremony.objects.filter(
            celebrated_at__gte=datetime.now() - timedelta(days=30)
        ).order_by("-celebrated_at")[:5]
        
        for ceremony in recent_welcomes:
            ceremonies.append({
                "type": "welcome",
                "title": ceremony.ceremony_name,
                "description": ceremony.description,
                "honoree": ceremony.new_member.username if ceremony.new_member else "A new member",
                "attendance": ceremony.witnesses.count() + ceremony.hosts.count(),
                "occurred_at": ceremony.celebrated_at.isoformat(),
                "cassie_note": "Cassie welcomed them with open arms.",
            })
        
        # Graduation ceremonies
        recent_graduations = MentorshipGraduation.objects.filter(
            graduated_at__gte=datetime.now() - timedelta(days=30)
        ).order_by("-graduated_at")[:5]
        
        for graduation in recent_graduations:
            ceremonies.append({
                "type": "graduation",
                "title": f"{graduation.mentee.username}'s Graduation",
                "description": f"Graduated from {graduation.mentor.username}'s mentorship",
                "honoree": graduation.mentee.username,
                "mentor": graduation.mentor.username,
                "occurred_at": graduation.graduated_at.isoformat(),
                "cassie_note": "Cassie celebrated this milestone of growth.",
            })
        
        # Seasonal festivals
        upcoming_festivals = SeasonalFestival.objects.filter(
            started_at__gte=datetime.now() - timedelta(days=7),
            started_at__lte=datetime.now() + timedelta(days=30)
        ).order_by("started_at")[:5]
        
        for festival in upcoming_festivals:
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
    
    def get_guild_culture(self) -> List[Dict[str, Any]]:
        """
        Get the culture of active guilds.
        Each guild develops its own unique culture.
        """
        guild_culture = []
        
        active_guilds = Guild.objects.filter(
            status__in=["active", "growing", "established", "legendary"]
        ).order_by("-member_count")[:10]
        
        for guild in active_guilds:
            # Get guild achievements
            memberships = GuildMembership.objects.filter(guild=guild, is_active=True)
            total_quests = sum(gm.quests_completed for gm in memberships)
            total_contributions = sum(gm.contributions for gm in memberships)
            
            culture = {
                "name": guild.name,
                "type": guild.get_guild_type_display(),
                "status": guild.get_status_display(),
                "member_count": guild.member_count,
                "purpose": guild.purpose,
                "values": guild.values,
                "achievements": {
                    "quests_completed": total_quests,
                    "contributions": total_contributions,
                    "level": guild.level,
                },
                "traditions": guild.achievements,
                "meeting_place": guild.meeting_place,
                "cassie_note": f"Cassie has watched {guild.name} grow into a vibrant community.",
            }
            
            guild_culture.append(culture)
        
        return guild_culture
    
    def get_kingdom_lore(self) -> Dict[str, Any]:
        """
        Get the evolving lore of the kingdom.
        Lore is built from real events and member stories.
        """
        lore = {
            "origin": "House of Ravana was founded by travelers seeking a place where every voice matters.",
            "current_chapter": "",
            "recent_events": [],
            "legendary_moments": [],
            "community_stories": [],
        }
        
        # Current chapter based on season and year
        season = self.kingdom.current_season.title()
        year = self.kingdom.year_count
        lore["current_chapter"] = f"Year {year}: The {season} of Growth"
        
        # Recent world events
        recent_events = WorldEvent.objects.filter(
            kingdom=self.kingdom,
            status__in=["active", "ongoing", "completed"]
        ).order_by("-started_at")[:5]
        
        for event in recent_events:
            lore["recent_events"].append({
                "title": event.title,
                "type": event.get_event_type_display(),
                "description": event.lore or event.description[:200],
                "status": event.get_status_display(),
            })
        
        # Legendary moments
        legendary_events = WorldEvent.objects.filter(
            kingdom=self.kingdom,
            status="legendary"
        ).order_by("-ended_at")[:5]
        
        for event in legendary_events:
            lore["legendary_moments"].append({
                "title": event.title,
                "description": event.lore or event.description[:200],
                "occurred_at": event.ended_at.isoformat() if event.ended_at else None,
            })
        
        # Community stories from real impacts
        recent_impacts = RealWorldImpact.objects.filter(
            impact_score__gte=10
        ).order_by("-occurred_at")[:5]
        
        for impact in recent_impacts:
            lore["community_stories"].append({
                "title": impact.title,
                "category": impact.get_category_display(),
                "description": impact.description[:200],
                "lives_touched": len(impact.related_users) if impact.related_users else 0,
                "occurred_at": impact.occurred_at.isoformat(),
            })
        
        return lore
    
    def get_kingdom_identity(self) -> Dict[str, Any]:
        """
        Get the kingdom's community identity.
        Built from aggregated member data and shared values.
        """
        identity = {
            "total_members": User.objects.count(),
            "total_friendships": Relationship.objects.filter(is_active=True).count(),
            "total_quests": 0,  # Will be calculated
            "total_impacts": RealWorldImpact.objects.count(),
            "total_legacies": LegacyProject.objects.filter(is_active=True).count(),
            "total_wisdom": WisdomTeaching.objects.count(),
            "total_traditions": KingdomTradition.objects.filter(is_active=True).count(),
            "core_values": [],
            "community_spirit": "thriving",
        }
        
        # Calculate total quests
        from .models import QuestCompletion
        identity["total_quests"] = QuestCompletion.objects.count()
        
        # Determine core values from traditions
        traditions = KingdomTradition.objects.filter(is_core=True, is_active=True)
        for tradition in traditions[:5]:
            identity["core_values"].append({
                "name": tradition.name,
                "meaning": tradition.meaning,
            })
        
        # Determine community spirit
        if identity["total_members"] < 10:
            identity["community_spirit"] = "forming"
        elif identity["total_members"] < 50:
            identity["community_spirit"] = "growing"
        elif identity["total_members"] < 200:
            identity["community_spirit"] = "thriving"
        else:
            identity["community_spirit"] = "legendary"
        
        return identity
    
    def get_living_locations(self) -> List[Dict[str, Any]]:
        """
        Get the kingdom's living locations.
        Places that grow and change based on member actions.
        """
        locations = []
        
        # Guild halls
        guilds = Guild.objects.filter(member_count__gt=0).order_by("-member_count")[:10]
        for guild in guilds:
            locations.append({
                "type": "guild_hall",
                "name": guild.name,
                "description": guild.purpose,
                "status": guild.get_status_display(),
                "activity_level": "high" if guild.status in ["established", "legendary"] else "medium",
                "history": f"Founded by {guild.founder.username}, now home to {guild.member_count} members",
            })
        
        # Discovery locations
        discoveries = HiddenDiscovery.objects.filter(is_hidden=False).order_by("-times_discovered")[:10]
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
        
        # Ritual spaces
        rituals = CommunityRitual.objects.filter(is_tradition=True).order_by("-times_held")[:5]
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
    
    def get_evolving_lore(self) -> List[Dict[str, Any]]:
        """
        Get the kingdom's evolving lore.
        Lore changes as the kingdom grows and members create new stories.
        """
        lore_entries = []
        
        # Kingdom milestones
        lore_entries.append({
            "type": "founding",
            "title": "The Founding",
            "description": "House of Ravana was founded on the principle that every member matters.",
            "era": "Year 1",
            "significance": "legendary",
        })
        
        # Recent significant events
        recent_events = WorldEvent.objects.filter(
            kingdom=self.kingdom,
            status__in=["completed", "legendary"]
        ).order_by("-ended_at")[:5]
        
        for event in recent_events:
            lore_entries.append({
                "type": "world_event",
                "title": event.title,
                "description": event.lore or event.description[:200],
                "era": f"Year {self.kingdom.year_count}",
                "significance": event.get_status_display(),
            })
        
        # Legendary member stories
        legends = MemberLegacy.objects.filter(
            legacy_level__in=["legend", "immortal"]
        ).order_by("-total_impact_score")[:5]
        
        for legend in legends:
            lore_entries.append({
                "type": "legend",
                "title": f"{legend.user.username}'s Legacy",
                "description": legend.legacy_story[:200] if legend.legacy_story else f"A {legend.get_legacy_level_display()} of the kingdom",
                "era": f"Year {self.kingdom.year_count}",
                "significance": "legendary",
            })
        
        return lore_entries[:10]
    
    def get_community_identity(self) -> Dict[str, Any]:
        """
        Get the complete community identity.
        This is what makes House of Ravana unique.
        """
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
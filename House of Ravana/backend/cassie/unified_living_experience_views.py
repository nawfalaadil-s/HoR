"""
Unified Living Experience Views - The single source of truth for the kingdom.
This integrates ALL systems into one seamless experience.
Every system automatically works together through this unified interface.
"""

import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Q, Count, Sum, Max, F

from .auth import authenticate_api
from .models import (
    # Core
    Kingdom, WorldState, Season, WorldEvent,
    # Memories & Legacy
    LivingMemory, LegacyBook, RealWorldImpact, ImpactMetric,
    Anniversary, Milestone, MeaningfulConversation,
    # Quests & Journey
    QuestTemplate, UserQuest, QuestCompletion, QuestStreak,
    OnboardingJourney, StrengthDiscovery, PathChoice,
    # Relationships
    Relationship, RelationshipMilestone, SharedQuest, CompanionMatch,
    # Guilds & Discoveries
    Guild, GuildMembership, HiddenDiscovery, UserDiscovery,
    # Wellbeing
    MoodCheck, BurnoutIndicator, LonelinessSignal, OverwhelmSignal,
    SupportInteraction, HappinessMetric, WellbeingCheck, SupportResource,
    HappinessJourney, UsageSession, BreakReminder, DailyReflection,
    # Legacy & Rituals
    LegacyProject, WisdomTeaching, CommunityRitual, RitualParticipation,
    KingdomTradition, MentorshipGraduation, WelcomeCeremony,
    SeasonalFestival, RemembranceEvent, CollaborativeMission,
    KingdomCulture, LegacyPassing, MemberLegacy,
    # Community
    CouncilMember, MentorshipRelationship, CommunityEvent, CouncilProposal,
    ContributionType, Contribution, ContributionMetric, Skill, UserSkill,
    # Ghost Mode
    GhostModeSession,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


class UnifiedLivingExperience:
    """
    The unified living experience that brings ALL systems together.
    This is the single source of truth for the kingdom experience.
    Every system automatically works together through this class.
    """
    
    def __init__(self, user: User):
        self.user = user
        self.kingdom = self._get_kingdom()
        self.context = self._build_comprehensive_context()
    
    def _get_kingdom(self) -> Kingdom:
        """Get or create the kingdom."""
        kingdom, _ = Kingdom.objects.get_or_create(
            name="House of Ravana",
            defaults={"description": "A living world where every member matters"}
        )
        return kingdom
    
    def _build_comprehensive_context(self) -> Dict[str, Any]:
        """Build complete context about the user from ALL systems."""
        context = {
            "user_id": self.user.id,
            "username": self.user.username,
            "timestamp": datetime.now().isoformat(),
        }
        
        # ── Journey & Path ─────────────────────────────────────────
        try:
            journey = OnboardingJourney.objects.get(user=self.user)
            context["journey"] = {
                "path_type": journey.chosen_path,
                "interest_areas": journey.interest_areas,
                "strengths": journey.discovered_strengths,
                "completed": journey.completed_at is not None or journey.current_stage == "completed",
            }
        except OnboardingJourney.DoesNotExist:
            context["journey"] = None
        
        try:
            path = PathChoice.objects.get(user=self.user)
            context["path"] = {
                "path_type": path.path_type,
                "path_name": path.get_path_type_display(),
                "chosen_at": path.chosen_at.isoformat(),
            }
        except PathChoice.DoesNotExist:
            context["path"] = None
        
        # ── Relationships ──────────────────────────────────────────
        relationships = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True
        )
        context["relationships"] = {
            "total": relationships.count(),
            "close_friends": relationships.filter(
                trust_level__in=["close_friend", "trusted", "bonded", "lifelong"]
            ).count(),
            "trust_levels": list(relationships.values_list("trust_level", flat=True)),
        }
        
        # ── Quests ─────────────────────────────────────────────────
        active_quests = UserQuest.objects.filter(
            user=self.user,
            status__in=["available", "active", "in_progress"]
        )
        completed_quests = QuestCompletion.objects.filter(user=self.user)
        context["quests"] = {
            "active_count": active_quests.count(),
            "completed_count": completed_quests.count(),
            "total_xp": sum(q.xp_awarded for q in completed_quests),
        }
        
        # ── Guilds ─────────────────────────────────────────────────
        guilds = GuildMembership.objects.filter(user=self.user, is_active=True)
        context["guilds"] = {
            "count": guilds.count(),
            "names": [g.guild.name for g in guilds],
        }
        
        # ── Discoveries ────────────────────────────────────────────
        discoveries = UserDiscovery.objects.filter(user=self.user)
        context["discoveries"] = {
            "count": discoveries.count(),
            "recent": list(discoveries.order_by("-discovered_at")[:5].values_list("discovery__name", flat=True)),
        }
        
        # ── Contributions ──────────────────────────────────────────
        contributions = Contribution.objects.filter(user=self.user, verified=True)
        context["contributions"] = {
            "count": contributions.count(),
            "total_points": sum(c.points_earned for c in contributions),
        }
        
        # ── Real-World Impact ──────────────────────────────────────
        impacts = RealWorldImpact.objects.filter(user=self.user)
        context["real_world_impact"] = {
            "count": impacts.count(),
            "total_score": sum(i.impact_score for i in impacts),
            "lives_touched": sum(len(i.related_users) if i.related_users else 0 for i in impacts),
        }
        
        # ── Legacy ─────────────────────────────────────────────────
        try:
            legacy = MemberLegacy.objects.get(user=self.user)
            context["legacy"] = {
                "level": legacy.legacy_level,
                "level_display": legacy.get_legacy_level_display(),
                "total_impact_score": legacy.total_impact_score,
                "creations_count": legacy.creations_count,
                "teachings_count": legacy.teachings_count,
                "mentorship_count": legacy.mentorship_count,
                "friendships_formed": legacy.friendships_formed,
                "lives_touched": legacy.lives_touched,
            }
        except MemberLegacy.DoesNotExist:
            context["legacy"] = {
                "level": "newcomer",
                "level_display": "Newcomer",
                "total_impact_score": 0,
            }
        
        # ── Wellbeing ──────────────────────────────────────────────
        recent_mood = MoodCheck.objects.filter(user=self.user).first()
        context["wellbeing"] = {
            "current_mood": recent_mood.mood_level if recent_mood else "good",
            "has_burnout": BurnoutIndicator.objects.filter(user=self.user, is_resolved=False).exists(),
            "has_overwhelm": OverwhelmSignal.objects.filter(user=self.user, is_resolved=False).exists(),
            "has_loneliness": LonelinessSignal.objects.filter(user=self.user, is_resolved=False).exists(),
        }
        
        # ── Memories ───────────────────────────────────────────────
        memories = LivingMemory.objects.filter(user=self.user)
        context["memories"] = {
            "total_count": memories.count(),
            "recent": list(memories.order_by("-occurred_at")[:5].values("title", "memory_type", "occurred_at")),
        }
        
        # ── Council & Community ────────────────────────────────────
        context["council"] = {
            "is_member": CouncilMember.objects.filter(user=self.user, is_active=True).exists(),
            "roles": list(CouncilMember.objects.filter(user=self.user, is_active=True).values_list("role", flat=True)),
        }
        
        # ── Skills ─────────────────────────────────────────────────
        skills = UserSkill.objects.filter(user=self.user)
        context["skills"] = {
            "count": skills.count(),
            "teaching": skills.filter(proficiency="teaching").count(),
            "proficient": skills.filter(proficiency="proficient").count(),
        }
        
        return context
    
    def get_kingdom_home(self) -> Dict[str, Any]:
        """
        Get the kingdom home page experience.
        Answers the 5 questions every visit.
        """
        return {
            # ── The 5 Questions ─────────────────────────────────────
            "why_am_i_here": self._orchestrate_daily_purpose(),
            "who_needs_me": self._orchestrate_recommendations(),
            "who_remembered_me": self._orchestrate_memories(),
            "what_changed": self._orchestrate_kingdom_status(),
            "what_will_i_create": {
                "opportunities": self._orchestrate_recommendations(),
                "serendipity": self._orchestrate_serendipity(),
            },
            
            # ── Kingdom Life ────────────────────────────────────────
            "kingdom": {
                "greeting": self._get_greeting(),
                "status": self._orchestrate_kingdom_status(),
                "active_events": self._get_active_events(),
                "upcoming_festivals": self._get_upcoming_festivals(),
            },
            
            # ── Connections ─────────────────────────────────────────
            "connections": self._orchestrate_connections(),
            
            # ── Surprises ───────────────────────────────────────────
            "surprises": self._orchestrate_surprises(),
            
            # ── User Context ────────────────────────────────────────
            "user_context": self.context,
            
            # ── Metadata ────────────────────────────────────────────
            "generated_at": datetime.now().isoformat(),
            "cassie_presence": "Cassie is here, watching over the kingdom, connecting hearts and creating moments of meaning.",
        }
    
    def _orchestrate_daily_purpose(self) -> Dict[str, Any]:
        """Generate daily purpose considering everything."""
        # Check wellbeing first
        if self.context.get("wellbeing", {}).get("has_burnout") or self.context.get("wellbeing", {}).get("has_overwhelm"):
            return {
                "message": "Today is about gentle rest and reflection. You've been working hard, and that's valuable.",
                "suggested_action": "Take a moment to breathe, journal, or simply be present with yourself.",
                "cassie_insight": "Cassie noticed you've been pushing yourself. Rest is part of growth.",
                "type": "rest",
            }
        
        # Check mood
        mood = self.context.get("wellbeing", {}).get("current_mood", "good")
        if mood in ["low", "struggling"]:
            return {
                "message": "Even on difficult days, small steps matter. Your presence in the kingdom matters.",
                "suggested_action": "Consider a gentle quest or reach out to someone who cares about you.",
                "cassie_insight": "Cassie is here for you. Sometimes the bravest thing is to ask for help.",
                "type": "support",
            }
        
        # Check for active quests
        if self.context.get("quests", {}).get("active_count", 0) > 0:
            path = (self.context.get("path") or {}).get("path_name", "member")
            return {
                "message": f"Continue your journey as a {path}. The kingdom grows because of you.",
                "suggested_action": "Focus on your active quests, help a friend, or contribute to the community.",
                "cassie_insight": "You're making progress. Every step forward matters.",
                "type": "progress",
            }
        
        # No active quests - suggest new journey
        return {
            "message": "A fresh day in the kingdom awaits. Your unique gifts are needed here.",
            "suggested_action": "Explore the kingdom, connect with a friend, or discover something new.",
            "cassie_insight": "Cassie has been thinking about you. There are new paths waiting to be discovered.",
            "type": "exploration",
        }
    
    def _orchestrate_recommendations(self) -> List[Dict[str, Any]]:
        """Generate recommendations considering everything."""
        recommendations = []
        
        # Quest recommendations
        if self.context.get("quests", {}).get("active_count", 0) < 3:
            recommendations.append({
                "type": "quest",
                "priority": "high",
                "title": "New Quest Available",
                "description": "The kingdom has a new quest for you. Accept it to continue your journey.",
                "action": "view_quests",
                "cassie_note": "Cassie selected this quest based on your strengths and the kingdom's needs.",
            })
        
        # Friendship recommendations
        if self.context.get("relationships", {}).get("total", 0) < 3:
            recommendations.append({
                "type": "social",
                "priority": "medium",
                "title": "Build Connections",
                "description": "The kingdom is more vibrant with friends. Consider connecting with fellow members.",
                "action": "explore_community",
                "cassie_note": "Cassie noticed you might enjoy meeting new people who share your interests.",
            })
        
        # Guild recommendations
        if self.context.get("guilds", {}).get("count", 0) == 0:
            recommendations.append({
                "type": "guild",
                "priority": "medium",
                "title": "Join a Guild",
                "description": "Guilds are communities of shared purpose. Find one that resonates with you.",
                "action": "browse_guilds",
                "cassie_note": "Cassie thinks you'd thrive in a community that shares your passions.",
            })
        
        # Discovery recommendations
        if self.context.get("discoveries", {}).get("count", 0) < 3:
            recommendations.append({
                "type": "exploration",
                "priority": "low",
                "title": "Explore the Kingdom",
                "description": "Hidden discoveries await those who explore. Venture forth and see what you find.",
                "action": "explore",
                "cassie_note": "Cassie senses curiosity in you. The kingdom has secrets waiting to be found.",
            })
        
        # Contribution opportunities
        if self.context.get("contributions", {}).get("count", 0) < 5:
            recommendations.append({
                "type": "contribution",
                "priority": "medium",
                "title": "Share Your Gifts",
                "description": "Your unique skills could help others. Consider making a contribution.",
                "action": "view_opportunities",
                "cassie_note": "Cassie believes your talents could light up someone else's journey.",
            })
        
        # Legacy building
        legacy_level = self.context.get("legacy", {}).get("level", "newcomer")
        if legacy_level in ["newcomer", "member"]:
            recommendations.append({
                "type": "legacy",
                "priority": "low",
                "title": "Build Your Legacy",
                "description": "Start creating something that outlasts you. A teaching, a project, a tradition.",
                "action": "explore_legacy",
                "cassie_note": "Cassie sees potential in you to leave a lasting mark on the kingdom.",
            })
        
        return recommendations
    
    def _orchestrate_memories(self) -> List[Dict[str, Any]]:
        """Surface meaningful memories."""
        memories = []
        
        # Recent memories
        recent_memories = LivingMemory.objects.filter(user=self.user).order_by("-occurred_at")[:5]
        for memory in recent_memories:
            memories.append({
                "type": "recent",
                "title": memory.title,
                "description": memory.description,
                "memory_type": memory.memory_type,
                "occurred_at": memory.occurred_at.isoformat(),
                "cassie_note": self._get_memory_insight(memory),
            })
        
        # Anniversary memories
        today = datetime.now()
        anniversaries = LivingMemory.objects.filter(user=self.user)
        for memory in anniversaries:
            if memory.occurred_at.month == today.month and memory.occurred_at.day == today.day:
                years_ago = today.year - memory.occurred_at.year
                memories.append({
                    "type": "anniversary",
                    "title": f"Anniversary: {memory.title}",
                    "description": f"{years_ago} year{'s' if years_ago > 1 else ''} ago today: {memory.description}",
                    "memory_type": memory.memory_type,
                    "occurred_at": memory.occurred_at.isoformat(),
                    "cassie_note": f"Cassie remembered this moment from {years_ago} year{'s' if years_ago > 1 else ''} ago.",
                })
        
        # Forgotten friendships
        old_relationships = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True,
            last_interaction__lt=datetime.now() - timedelta(days=60)
        ).order_by("last_interaction")[:3]
        
        for rel in old_relationships:
            other_user = rel.user_b if rel.user_a == self.user else rel.user_a
            memories.append({
                "type": "forgotten_friend",
                "title": f"{other_user.username} has been on your mind",
                "description": f"You've been friends for {rel.total_interactions} interactions. It's been a while.",
                "memory_type": "meaningful_conversation",
                "occurred_at": rel.last_interaction.isoformat() if rel.last_interaction else None,
                "cassie_note": f"Cassie noticed you haven't connected with {other_user.username} recently. They might appreciate hearing from you.",
            })
        
        return memories[:10]
    
    def _get_memory_insight(self, memory: LivingMemory) -> str:
        """Generate Cassie's insight about a memory."""
        insights = {
            "first_friend": "This is where your journey in the kingdom began.",
            "first_guild": "You found your community here.",
            "first_quest": "Your first step into the kingdom's adventures.",
            "first_project": "You created something meaningful here.",
            "anniversary": "A moment worth remembering year after year.",
            "meaningful_conversation": "Words that changed both of you.",
            "milestone": "A marker of how far you've come.",
            "achievement": "Your dedication paid off.",
        }
        return insights.get(memory.memory_type, "A moment that shaped your journey.")
    
    def _orchestrate_connections(self) -> List[Dict[str, Any]]:
        """Cassie's invisible connection system."""
        connections = []
        
        # Memory-Person connections
        memories_with_people = LivingMemory.objects.filter(
            user=self.user,
            context_data__has_key="related_user_id"
        )[:5]
        
        for memory in memories_with_people:
            related_user_id = memory.context_data.get("related_user_id")
            if related_user_id and related_user_id != self.user.id:
                related_user = resolve_user_identifier(related_user_id)
                if related_user:
                    connections.append({
                        "type": "memory_person",
                        "connection": f"You share a memory with {related_user.username}",
                        "person": related_user.username,
                        "user_id": related_user.id,
                        "strength": "strong",
                        "cassie_note": f"Cassie remembered this moment you shared with {related_user.username}.",
                    })
        
        # Quest-Person connections
        completed_quests = QuestCompletion.objects.filter(user=self.user)
        quest_types = set(q.quest_template.quest_type for q in completed_quests)
        
        similar_completers = QuestCompletion.objects.filter(
            quest_template__quest_type__in=quest_types
        ).exclude(user=self.user).values('user').distinct()[:5]
        
        for completer in similar_completers:
            try:
                other_user = User.objects.get(id=completer['user'])
                connections.append({
                    "type": "quest_person",
                    "connection": f"{other_user.username} also completed similar quests",
                    "person": other_user.username,
                    "user_id": other_user.id,
                    "strength": "medium",
                    "cassie_note": f"Cassie noticed you and {other_user.username} walk similar paths.",
                })
            except User.DoesNotExist:
                pass
        
        return connections[:15]
    
    def _orchestrate_serendipity(self) -> List[Dict[str, Any]]:
        """Generate meaningful serendipity at the right time."""
        moments = []
        
        # Perfect timing - someone needs help with your strengths
        user_strengths = [s.strength_category for s in StrengthDiscovery.objects.filter(user=self.user)]
        if user_strengths:
            moments.append({
                "type": "perfect_timing",
                "title": "Someone needs your guidance",
                "description": f"Your strengths in {', '.join(user_strengths[:2])} could help someone today.",
                "serendipity_score": 85,
                "cassie_note": "Cassie sensed an opportunity for you to share your gifts.",
            })
        
        # Reconnection - friend from past is active
        old_friends = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True,
            last_interaction__lt=datetime.now() - timedelta(days=30)
        ).order_by("last_interaction")[:1]
        
        for rel in old_friends:
            other_user = rel.user_b if rel.user_a == self.user else rel.user_a
            days_since = (datetime.now() - rel.last_interaction).days if rel.last_interaction else 999
            moments.append({
                "type": "reconnection",
                "title": f"{other_user.username} has been on your mind",
                "description": f"It's been {days_since} days since you connected. They might appreciate hearing from you.",
                "person": other_user.username,
                "user_id": other_user.id,
                "serendipity_score": 90,
                "cassie_note": f"Cassie sensed a connection waiting to be renewed with {other_user.username}.",
            })
        
        return moments[:5]
    
    def _orchestrate_surprises(self) -> List[Dict[str, Any]]:
        """Proactive surprises from real kingdom events."""
        surprises = []
        
        # 1. Someone remembered you
        recent_milestones = RelationshipMilestone.objects.filter(
            relationship__in=Relationship.objects.filter(
                Q(user_a=self.user) | Q(user_b=self.user),
                is_active=True
            ),
            occurred_at__gte=datetime.now() - timedelta(days=7)
        ).order_by("-occurred_at")[:3]
        
        for milestone in recent_milestones:
            rel = milestone.relationship
            other_user = rel.user_b if rel.user_a == self.user else rel.user_a
            surprises.append({
                "type": "remembered",
                "title": f"{other_user.username} remembered you",
                "description": milestone.description,
                "milestone_type": milestone.get_milestone_type_display(),
                "occurred_at": milestone.occurred_at.isoformat(),
                "cassie_note": f"Cassie wanted you to know that {other_user.username} is thinking of you.",
            })
        
        # 2. A friendship grew
        deepened_friendships = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True,
            trust_level__in=["close_friend", "trusted", "bonded", "lifelong"],
            updated_at__gte=datetime.now() - timedelta(days=7)
        ).order_by("-updated_at")[:3]
        
        for rel in deepened_friendships:
            other_user = rel.user_b if rel.user_a == self.user else rel.user_a
            surprises.append({
                "type": "friendship_grew",
                "title": f"Your friendship with {other_user.username} deepened",
                "description": f"You've reached {rel.get_trust_level_display()} level. Trust is built through shared experiences.",
                "trust_level": rel.trust_level,
                "trust_score": rel.trust_score,
                "occurred_at": rel.updated_at.isoformat() if rel.updated_at else None,
                "cassie_note": f"Cassie celebrated this moment of connection with you and {other_user.username}.",
            })
        
        # 3. Your student became a mentor
        graduations = MentorshipGraduation.objects.filter(
            mentor=self.user,
            mentee_became_mentor=True,
            graduated_at__gte=datetime.now() - timedelta(days=30)
        ).order_by("-graduated_at")[:3]
        
        for graduation in graduations:
            surprises.append({
                "type": "student_became_mentor",
                "title": f"{graduation.mentee.username} became a mentor",
                "description": f"Your guidance helped them grow. Now they're passing it forward.",
                "mentee": graduation.mentee.username,
                "mentee_id": graduation.mentee.id,
                "occurred_at": graduation.graduated_at.isoformat(),
                "cassie_note": f"Cassie witnessed your legacy continue through {graduation.mentee.username}.",
            })
        
        # 4. A tree you planted flourished
        flourishing_legacies = LegacyProject.objects.filter(
            creator=self.user,
            status__in=["established", "enduring", "legendary"],
            last_updated__gte=datetime.now() - timedelta(days=30)
        ).order_by("-last_updated")[:3]
        
        for legacy in flourishing_legacies:
            surprises.append({
                "type": "legacy_flourished",
                "title": f"'{legacy.title}' continues to grow",
                "description": f"Your {legacy.get_project_type_display().lower()} has touched {legacy.lives_touched} lives and been used {legacy.times_used} times.",
                "project": legacy.title,
                "status": legacy.get_status_display(),
                "lives_touched": legacy.lives_touched,
                "times_used": legacy.times_used,
                "cassie_note": f"Cassie watched your creation '{legacy.title}' continue to touch lives.",
            })
        
        # 5. A forgotten place reopened
        new_discoveries = UserDiscovery.objects.filter(
            user=self.user,
            discovered_at__gte=datetime.now() - timedelta(days=30)
        ).order_by("-discovered_at")[:3]
        
        for discovery in new_discoveries:
            surprises.append({
                "type": "place_reopened",
                "title": f"You discovered: {discovery.discovery.name}",
                "description": discovery.discovery.lore or discovery.discovery.description[:200],
                "location": discovery.discovery.location,
                "occurred_at": discovery.discovered_at.isoformat(),
                "cassie_note": f"Cassie guided you to a hidden place: {discovery.discovery.name}.",
            })
        
        # 6. A festival begins
        upcoming_festivals = SeasonalFestival.objects.filter(
            started_at__gte=datetime.now() - timedelta(days=7),
            started_at__lte=datetime.now() + timedelta(days=7)
        ).order_by("started_at")[:3]
        
        for festival in upcoming_festivals:
            surprises.append({
                "type": "festival_begins",
                "title": f"{festival.title} is beginning",
                "description": festival.lore or festival.description[:200],
                "festival_type": festival.get_festival_type_display(),
                "started_at": festival.started_at.isoformat(),
                "activities": festival.activities[:3],
                "cassie_note": f"Cassie invites you to celebrate {festival.title} with the kingdom.",
            })
        
        # 7. Your first friend returned
        first_friendship = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True
        ).order_by("created_at").first()
        
        if first_friendship:
            other_user = first_friendship.user_b if first_friendship.user_a == self.user else first_friendship.user_a
            days_since = (datetime.now() - first_friendship.last_interaction).days if first_friendship.last_interaction else 999
            
            if days_since > 14:
                surprises.append({
                    "type": "first_friend_returned",
                    "title": f"{other_user.username} - your first friend - is back",
                    "description": f"You've been friends since {first_friendship.created_at.strftime('%B %Y')}. They've returned to the kingdom.",
                    "person": other_user.username,
                    "user_id": other_user.id,
                    "friendship_date": first_friendship.created_at.isoformat(),
                    "days_since_interaction": days_since,
                    "cassie_note": f"Cassie noticed your first friend {other_user.username} has returned. What a beautiful moment.",
                })
        
        return surprises[:7]
    
    def _orchestrate_kingdom_status(self) -> Dict[str, Any]:
        """Get the current status of the living kingdom."""
        active_events = WorldEvent.objects.filter(
            kingdom=self.kingdom,
            status__in=["upcoming", "active", "ongoing"]
        ).count()
        
        active_guilds = Guild.objects.filter(
            status__in=["active", "growing", "established", "legendary"]
        ).count()
        
        active_relationships = Relationship.objects.filter(is_active=True).count()
        
        recent_memories = LivingMemory.objects.filter(
            occurred_at__gte=datetime.now() - timedelta(days=7)
        ).count()
        
        recent_impacts = RealWorldImpact.objects.filter(
            occurred_at__gte=datetime.now() - timedelta(days=7)
        ).count()
        
        return {
            "kingdom_name": self.kingdom.name,
            "year": self.kingdom.year_count,
            "season": self.kingdom.current_season,
            "season_progress": self.kingdom.season_progress,
            "day": self.kingdom.day_count,
            "world_mood": self.kingdom.world_mood,
            "world_energy": self.kingdom.world_energy,
            "total_members": self.kingdom.total_members,
            "active_world_events": active_events,
            "active_guilds": active_guilds,
            "active_relationships": active_relationships,
            "memories_created_this_week": recent_memories,
            "impacts_made_this_week": recent_impacts,
            "is_alive": True,
            "cassie_watching": True,
        }
    
    def _get_greeting(self) -> Dict[str, Any]:
        """Generate a unique greeting based on user's history."""
        greeting = {
            "type": "standard",
            "message": f"Welcome back, {self.user.username}.",
            "ritual": "Daily Return",
            "cassie_welcome": "Cassie noticed you're back. Your presence matters.",
        }
        
        # Check if first visit
        has_memories = LivingMemory.objects.filter(user=self.user).exists()
        if not has_memories:
            greeting = {
                "type": "first_visit",
                "message": "Welcome, traveler. The kingdom has been waiting for you.",
                "ritual": "Welcome Ceremony",
                "cassie_welcome": "Cassie greets you with open arms. Your journey begins now.",
            }
            return greeting
        
        # Check time since last visit
        last_memory = LivingMemory.objects.filter(user=self.user).order_by("-occurred_at").first()
        if last_memory:
            days_since = (datetime.now() - last_memory.occurred_at).days
            
            if days_since == 0:
                greeting["type"] = "returning_today"
                greeting["message"] = f"Welcome back, {self.user.username}. The kingdom feels brighter with you here."
                greeting["ritual"] = "Daily Return"
                greeting["cassie_welcome"] = "Cassie noticed you're back. Your presence matters."
            elif days_since < 7:
                greeting["type"] = "returning_soon"
                greeting["message"] = f"Welcome back, {self.user.username}. We've missed you."
                greeting["ritual"] = "Friendly Return"
                greeting["cassie_welcome"] = "Cassie is glad you're back. Let's see what changed while you were away."
            elif days_since < 30:
                greeting["type"] = "returning"
                greeting["message"] = f"Welcome home, {self.user.username}. The kingdom has changed in your absence."
                greeting["ritual"] = "Homecoming"
                greeting["cassie_welcome"] = "Cassie has been keeping track of the kingdom's changes for you."
            else:
                greeting["type"] = "long_return"
                greeting["message"] = f"Welcome back, {self.user.username}. It's been too long."
                greeting["ritual"] = "Grand Homecoming"
                greeting["cassie_welcome"] = "Cassie is overjoyed to see you. So much has happened!"
        
        # Check for festivals
        active_festival = SeasonalFestival.objects.filter(
            started_at__lte=datetime.now(),
            ended_at__gte=datetime.now()
        ).first()
        
        if active_festival:
            greeting["message"] += f" {active_festival.title} is underway!"
            greeting["ritual"] = f"Festival Greeting - {active_festival.title}"
        
        return greeting
    
    def _get_active_events(self) -> List[Dict[str, Any]]:
        """Get active kingdom events."""
        events = WorldEvent.objects.filter(
            kingdom=self.kingdom,
            status__in=["upcoming", "active", "ongoing"]
        ).order_by("-started_at")[:5]
        
        return [
            {
                "title": event.title,
                "type": event.get_event_type_display(),
                "description": event.lore or event.description[:200],
                "status": event.get_status_display(),
            }
            for event in events
        ]
    
    def _get_upcoming_festivals(self) -> List[Dict[str, Any]]:
        """Get upcoming festivals."""
        festivals = SeasonalFestival.objects.filter(
            started_at__gte=datetime.now() - timedelta(days=7),
            started_at__lte=datetime.now() + timedelta(days=30)
        ).order_by("started_at")[:5]
        
        return [
            {
                "title": festival.title,
                "type": festival.get_festival_type_display(),
                "season": festival.season,
                "year": festival.year,
                "started_at": festival.started_at.isoformat(),
            }
            for festival in festivals
        ]


# ── View Functions ──────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def kingdom_home_unified(request, user_id: str):
    """
    The unified kingdom home page.
    This is the single source of truth for the home experience.
    Answers the 5 questions every visit.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        experience = UnifiedLivingExperience(user)
        home = experience.get_kingdom_home()
        
        return JsonResponse({"home": home})
        
    except Exception as e:
        logger.error(f"Error generating kingdom home: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def cassie_moment_unified(request, user_id: str, moment_type: str):
    """
    Trigger a specific Cassie moment.
    Moment types: surprise, serendipity, memory, connection
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        experience = UnifiedLivingExperience(user)
        
        if moment_type == "surprise":
            data = {"surprises": experience._orchestrate_surprises()}
        elif moment_type == "serendipity":
            data = {"serendipity": experience._orchestrate_serendipity()}
        elif moment_type == "memory":
            data = {"memories": experience._orchestrate_memories()}
        elif moment_type == "connection":
            data = {"connections": experience._orchestrate_connections()}
        else:
            return JsonResponse({"error": "Unknown moment type"}, status=400)
        
        data["cassie_note"] = "Cassie is always here, creating moments of meaning."
        data["timestamp"] = datetime.now().isoformat()
        
        return JsonResponse(data)
        
    except Exception as e:
        logger.error(f"Error triggering Cassie moment: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def kingdom_culture_unified(request, user_id: str):
    """
    Get the complete kingdom culture and identity.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        from .civilization_system import CivilizationSystem
        civilization = CivilizationSystem()
        culture = civilization.get_community_identity()
        
        return JsonResponse({"culture": culture})
        
    except Exception as e:
        logger.error(f"Error fetching kingdom culture: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def legacy_report_unified(request, user_id: str):
    """
    Get a comprehensive legacy report for a user.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        from .legacy_continuation import LegacyContinuationSystem
        legacy = LegacyContinuationSystem(user)
        report = legacy.get_legacy_impact_report()
        
        return JsonResponse({"legacy_report": report})
        
    except Exception as e:
        logger.error(f"Error generating legacy report: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def record_real_world_impact_unified(request, user_id: str):
    """
    Record a real-world impact.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        import json
        body = json.loads(request.body)
        
        category = body.get("category")
        title = body.get("title")
        description = body.get("description")
        impact_score = body.get("impact_score", 1)
        related_users = body.get("related_users", [])
        evidence = body.get("evidence", {})
        
        if not category or not title or not description:
            return JsonResponse({"error": "Missing required fields"}, status=400)
        
        from .real_world_bridge import RealWorldBridge
        bridge = RealWorldBridge(user)
        result = bridge.record_real_world_impact(
            category=category,
            title=title,
            description=description,
            impact_score=impact_score,
            related_users=related_users,
            evidence=evidence
        )
        
        return JsonResponse(result)
        
    except Exception as e:
        logger.error(f"Error recording real-world impact: {e}")
        return JsonResponse({"error": str(e)}, status=500)

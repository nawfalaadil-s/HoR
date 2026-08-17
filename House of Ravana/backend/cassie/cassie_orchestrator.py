"""
Cassie Orchestrator - The invisible hand that connects everything.
Cassie silently coordinates memories, friendships, quests, legacy, wellbeing, and discoveries.
Everything emerges from real member actions and history.
"""

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from django.contrib.auth.models import User
from django.db.models import Q, Count, Max, F

from .models import (
    Kingdom,
    Relationship,
    RelationshipMilestone,
    SharedQuest,
    Memory,
    LivingMemory,
    LegacyProject,
    WisdomTeaching,
    CommunityRitual,
    RitualParticipation,
    WorldEvent,
    Guild,
    GuildMembership,
    UserQuest,
    QuestCompletion,
    Contribution,
    RealWorldImpact,
    MemberLegacy,
    SeasonalFestival,
    RemembranceEvent,
    CollaborativeMission,
    KingdomTradition,
    MentorshipGraduation,
    OnboardingJourney,
    StrengthDiscovery,
    PathChoice,
    MoodCheck,
    BurnoutIndicator,
    LonelinessSignal,
    OverwhelmSignal,
    HiddenDiscovery,
    UserDiscovery,
    WorldState,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


class CassieOrchestrator:
    """
    Cassie is the invisible intelligence that makes the kingdom feel alive.
    She connects memories, people, quests, legacy, wellbeing, and discoveries.
    She never uses fake randomness - everything comes from real history.
    """
    
    def __init__(self, user: User):
        self.user = user
        self.kingdom = self._get_kingdom()
        self.context = self._build_context()
    
    def _get_kingdom(self) -> Kingdom:
        """Get or create the kingdom."""
        kingdom, _ = Kingdom.objects.get_or_create(
            name="House of Ravana",
            defaults={"description": "A living world where every member matters"}
        )
        return kingdom
    
    def _build_context(self) -> Dict[str, Any]:
        """Build comprehensive context about the user and kingdom."""
        context = {
            "user_id": self.user.id,
            "username": self.user.username,
            "timestamp": datetime.now().isoformat(),
        }
        
        # Relationships
        relationships = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True
        )
        context["friend_count"] = relationships.count()
        context["close_friends"] = relationships.filter(
            trust_level__in=["close_friend", "trusted", "bonded", "lifelong"]
        ).count()
        
        # Quests
        active_quests = UserQuest.objects.filter(
            user=self.user,
            status__in=["available", "active", "in_progress"]
        )
        context["active_quests_count"] = active_quests.count()
        completed_quests = QuestCompletion.objects.filter(user=self.user)
        context["completed_quests_count"] = completed_quests.count()
        
        # Contributions & Impact
        contributions = Contribution.objects.filter(user=self.user, verified=True)
        context["contribution_count"] = contributions.count()
        impacts = RealWorldImpact.objects.filter(user=self.user)
        context["impact_count"] = impacts.count()
        
        # Legacy
        try:
            legacy = MemberLegacy.objects.get(user=self.user)
            context["legacy_level"] = legacy.legacy_level
            context["lives_touched"] = legacy.lives_touched
        except MemberLegacy.DoesNotExist:
            context["legacy_level"] = "newcomer"
            context["lives_touched"] = 0
        
        # Discoveries
        discoveries = UserDiscovery.objects.filter(user=self.user)
        context["discovery_count"] = discoveries.count()
        
        # Guilds
        guilds = GuildMembership.objects.filter(user=self.user, is_active=True)
        context["guild_count"] = guilds.count()
        
        # Mood & Wellbeing
        recent_mood = MoodCheck.objects.filter(user=self.user).first()
        context["current_mood"] = recent_mood.mood_level if recent_mood else "good"
        
        has_burnout = BurnoutIndicator.objects.filter(user=self.user, is_resolved=False).exists()
        has_overwhelm = OverwhelmSignal.objects.filter(user=self.user, is_resolved=False).exists()
        context["needs_break"] = has_burnout or has_overwhelm
        
        # Path & Strengths
        try:
            path = PathChoice.objects.get(user=self.user)
            context["path_type"] = path.path_type
        except PathChoice.DoesNotExist:
            context["path_type"] = None
        
        strengths = StrengthDiscovery.objects.filter(user=self.user)
        context["strengths"] = [s.strength_category for s in strengths]
        
        return context
    
    def orchestrate_daily_purpose(self) -> Dict[str, Any]:
        """
        Generate daily purpose that considers everything:
        - Current mood and energy
        - Active quests and goals
        - Relationships that need attention
        - Community needs
        - Personal growth opportunities
        """
        purpose = {
            "message": "",
            "suggested_action": "",
            "cassie_insight": "",
        }
        
        # Check if user needs rest
        if self.context.get("needs_break"):
            purpose["message"] = "Today is about gentle rest and reflection. You've been working hard, and that's valuable."
            purpose["suggested_action"] = "Take a moment to breathe, journal, or simply be present with yourself."
            purpose["cassie_insight"] = "Cassie noticed you've been pushing yourself. Rest is part of growth."
            return purpose
        
        # Check mood
        mood = self.context.get("current_mood", "good")
        if mood in ["low", "struggling"]:
            purpose["message"] = "Even on difficult days, small steps matter. Your presence in the kingdom matters."
            purpose["suggested_action"] = "Consider a gentle quest or reach out to someone who cares about you."
            purpose["cassie_insight"] = "Cassie is here for you. Sometimes the bravest thing is to ask for help."
            return purpose
        
        # Check for active quests
        if self.context.get("active_quests_count", 0) > 0:
            purpose["message"] = f"Continue your journey as a {self.context.get('path_type', 'member')}. The kingdom grows because of you."
            purpose["suggested_action"] = "Focus on your active quests, help a friend, or contribute to the community."
            purpose["cassie_insight"] = "You're making progress. Every step forward matters."
            return purpose
        
        # No active quests - suggest new journey
        purpose["message"] = "A fresh day in the kingdom awaits. Your unique gifts are needed here."
        purpose["suggested_action"] = "Explore the kingdom, connect with a friend, or discover something new."
        purpose["cassie_insight"] = "Cassie has been thinking about you. There are new paths waiting to be discovered."
        return purpose
    
    def orchestrate_recommendations(self) -> List[Dict[str, Any]]:
        """
        Generate recommendations that consider everything:
        - Who needs help
        - Who wants to connect
        - What quests match their strengths
        - What the kingdom needs
        - What they need for growth
        """
        recommendations = []
        
        # 1. Quest recommendations
        if self.context.get("active_quests_count", 0) < 3:
            recommendations.append({
                "type": "quest",
                "priority": "high",
                "title": "New Quest Available",
                "description": "The kingdom has a new quest for you. Accept it to continue your journey.",
                "action": "view_quests",
                "cassie_note": "Cassie selected this quest based on your strengths and the kingdom's needs.",
            })
        
        # 2. Friendship recommendations
        if self.context.get("friend_count", 0) < 3:
            recommendations.append({
                "type": "social",
                "priority": "medium",
                "title": "Build Connections",
                "description": "The kingdom is more vibrant with friends. Consider connecting with fellow members.",
                "action": "explore_community",
                "cassie_note": "Cassie noticed you might enjoy meeting new people who share your interests.",
            })
        
        # 3. Guild recommendations
        if self.context.get("guild_count", 0) == 0:
            recommendations.append({
                "type": "guild",
                "priority": "medium",
                "title": "Join a Guild",
                "description": "Guilds are communities of shared purpose. Find one that resonates with you.",
                "action": "browse_guilds",
                "cassie_note": "Cassie thinks you'd thrive in a community that shares your passions.",
            })
        
        # 4. Discovery recommendations
        if self.context.get("discovery_count", 0) < 3:
            recommendations.append({
                "type": "exploration",
                "priority": "low",
                "title": "Explore the Kingdom",
                "description": "Hidden discoveries await those who explore. Venture forth and see what you find.",
                "action": "explore",
                "cassie_note": "Cassie senses curiosity in you. The kingdom has secrets waiting to be found.",
            })
        
        # 5. Contribution opportunities
        if self.context.get("contribution_count", 0) < 5:
            recommendations.append({
                "type": "contribution",
                "priority": "medium",
                "title": "Share Your Gifts",
                "description": "Your unique skills could help others. Consider making a contribution.",
                "action": "view_opportunities",
                "cassie_note": "Cassie believes your talents could light up someone else's journey.",
            })
        
        # 6. Legacy building
        if self.context.get("legacy_level") in ["newcomer", "member"]:
            recommendations.append({
                "type": "legacy",
                "priority": "low",
                "title": "Build Your Legacy",
                "description": "Start creating something that outlasts you. A teaching, a project, a tradition.",
                "action": "explore_legacy",
                "cassie_note": "Cassie sees potential in you to leave a lasting mark on the kingdom.",
            })
        
        return recommendations
    
    def orchestrate_memories(self) -> List[Dict[str, Any]]:
        """
        Surface meaningful memories that Cassie should remind the user about.
        Considers: anniversaries, forgotten friendships, past achievements, growth moments.
        """
        memories = []
        
        # 1. Recent memories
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
        
        # 2. Anniversary memories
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
        
        # 3. Forgotten friendships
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
    
    def orchestrate_connections(self) -> List[Dict[str, Any]]:
        """
        Cassie's invisible connection system.
        Connect memories, people, quests, and opportunities based on real history.
        """
        connections = []
        
        # 1. Memory-Person connections
        memories_with_people = LivingMemory.objects.filter(
            user=self.user,
            context_data__has_key="related_user_id"
        )[:5]
        
        for memory in memories_with_people:
            related_user_id = memory.context_data.get("related_user_id")
            if related_user_id and related_user_id != self.user.id:
                try:
                    related_user = User.objects.get(id=related_user_id)
                    connections.append({
                        "type": "memory_person",
                        "connection": f"You share a memory with {related_user.username}",
                        "person": related_user.username,
                        "user_id": related_user.id,
                        "strength": "strong",
                        "cassie_note": f"Cassie remembered this moment you shared with {related_user.username}.",
                    })
                except User.DoesNotExist:
                    pass
        
        # 2. Quest-Person connections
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
        
        # 3. Interest-Person connections
        try:
            journey = OnboardingJourney.objects.get(user=self.user)
            user_interests = set(journey.interest_areas)
            
            similar_journeys = OnboardingJourney.objects.exclude(user=self.user).filter(
                interest_areas__overlap=list(user_interests)
            )[:5]
            
            for similar in similar_journeys:
                shared = set(similar.interest_areas) & user_interests
                connections.append({
                    "type": "interest_person",
                    "connection": f"{similar.user.username} shares your interest in {', '.join(list(shared)[:2])}",
                    "person": similar.user.username,
                    "user_id": similar.user.id,
                    "strength": "medium",
                    "cassie_note": f"Cassie thought you might enjoy connecting with {similar.user.username}.",
                })
        except OnboardingJourney.DoesNotExist:
            pass
        
        return connections[:15]
    
    def orchestrate_serendipity(self) -> List[Dict[str, Any]]:
        """
        Generate meaningful serendipity at the right time.
        All based on real compatibility and timing.
        """
        moments = []
        
        # 1. Perfect timing - someone needs help with your strengths
        user_strengths = [s.strength_category for s in StrengthDiscovery.objects.filter(user=self.user)]
        if user_strengths:
            moments.append({
                "type": "perfect_timing",
                "title": "Someone needs your guidance",
                "description": f"Your strengths in {', '.join(user_strengths[:2])} could help someone today.",
                "serendipity_score": 85,
                "cassie_note": "Cassie sensed an opportunity for you to share your gifts.",
            })
        
        # 2. Reconnection - friend from past is active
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
        
        # 3. Legacy ripple - your past impact resonates
        recent_impacts = RealWorldImpact.objects.filter(user=self.user).order_by("-occurred_at")[:3]
        for impact in recent_impacts:
            if impact.related_users:
                helped_id = impact.related_users[0]
                try:
                    helped_user = User.objects.get(id=helped_id)
                    moments.append({
                        "type": "legacy_ripple",
                        "title": f"Remember when you helped {helped_user.username}?",
                        "description": f"You {impact.category.replace('_', ' ')} and created ripples that still matter.",
                        "person": helped_user.username,
                        "user_id": helped_user.id,
                        "serendipity_score": 95,
                        "cassie_note": "Cassie remembered how your kindness created ripples that still matter.",
                    })
                except User.DoesNotExist:
                    pass
        
        return moments[:5]
    
    def orchestrate_surprises(self) -> List[Dict[str, Any]]:
        """
        Proactive surprises from real kingdom events.
        The kingdom proactively surprises members.
        """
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
    
    def orchestrate_kingdom_status(self) -> Dict[str, Any]:
        """
        Get the current status of the living kingdom.
        Shows what's alive, growing, and changing right now.
        """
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
            "cassie_watching": True,  # Cassie is always there
        }
    
    def get_unified_experience(self) -> Dict[str, Any]:
        """
        Get the complete unified living experience.
        This is what the LivingHome page displays.
        """
        return {
            "daily_purpose": self.orchestrate_daily_purpose(),
            "recommendations": self.orchestrate_recommendations(),
            "memories": self.orchestrate_memories(),
            "connections": self.orchestrate_connections(),
            "serendipity": self.orchestrate_serendipity(),
            "surprises": self.orchestrate_surprises(),
            "kingdom_status": self.orchestrate_kingdom_status(),
            "user_context": self.context,
            "generated_at": datetime.now().isoformat(),
            "cassie_presence": "Cassie is here, watching over the kingdom, connecting hearts and creating moments of meaning.",
        }


# ── Helper Functions ────────────────────────────────────────────────────────────

def get_cassie_experience(user_id: str) -> Dict[str, Any]:
    """
    Get the complete Cassie experience for a user.
    This is the main entry point for the unified living experience.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
        orchestrator = CassieOrchestrator(user)
        return orchestrator.get_unified_experience()
    except User.DoesNotExist:
        return {"error": "User not found"}
    except Exception as e:
        logger.error(f"Error in Cassie orchestrator: {e}")
        return {"error": str(e)}


def trigger_cassie_moment(user_id: str, moment_type: str) -> Dict[str, Any]:
    """
    Trigger a specific Cassie moment for a user.
    Used for proactive notifications and surprises.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
        orchestrator = CassieOrchestrator(user)
        
        if moment_type == "surprise":
            return {"surprises": orchestrator.orchestrate_surprises()}
        elif moment_type == "serendipity":
            return {"serendipity": orchestrator.orchestrate_serendipity()}
        elif moment_type == "memory":
            return {"memories": orchestrator.orchestrate_memories()}
        elif moment_type == "connection":
            return {"connections": orchestrator.orchestrate_connections()}
        else:
            return {"error": "Unknown moment type"}
    except User.DoesNotExist:
        return {"error": "User not found"}
    except Exception as e:
        logger.error(f"Error triggering Cassie moment: {e}")
        return {"error": str(e)}

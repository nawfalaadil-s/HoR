"""
Living Kingdom Engine - Makes the kingdom feel alive through emergent stories,
dynamic NPCs, living places, and meaningful connections.
Everything comes from real history, never fake randomness.
"""

import json
import logging
import random
from datetime import datetime, timedelta
from typing import Any

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db.models import Count, Q, Sum, Max, F

from .auth import authenticate_api

from .models import (
    User as UserModel,
    Kingdom,
    WorldState,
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
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


# ── Helper Functions ────────────────────────────────────────────────────────────

def _get_user(user_id: str) -> User | None:
    """Get user by ID."""
    return resolve_user_identifier(user_id)


def _get_kingdom() -> Kingdom:
    """Get or create the kingdom instance."""
    kingdom, created = Kingdom.objects.get_or_create(
        name="House of Ravana",
        defaults={"description": "A living world where every member matters"}
    )
    return kingdom


# ── Emergent Story System ───────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom_stories(request, user_id: str):
    """
    Generate emergent stories from real member actions.
    These are NOT random - they come from actual kingdom history.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    stories = []
    
    # 1. Friendship stories
    try:
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        ).order_by("-trust_score")[:5]
        
        for rel in relationships:
            other_user = rel.user_b if rel.user_a == user else rel.user_a
            milestones = RelationshipMilestone.objects.filter(relationship=rel).order_by("-occurred_at")[:3]
            
            if milestones:
                latest = milestones[0]
                story = {
                    "type": "friendship",
                    "title": f"Your bond with {other_user.username}",
                    "description": latest.description,
                    "milestone_type": latest.milestone_type,
                    "trust_level": rel.trust_level,
                    "occurred_at": latest.occurred_at.isoformat(),
                    "other_user": other_user.username,
                }
                stories.append(story)
    except Exception as e:
        logger.warning(f"Error loading friendship stories: {e}")
    
    # 2. Quest completion stories
    try:
        completions = QuestCompletion.objects.filter(user=user).order_by("-completed_at")[:5]
        for completion in completions:
            story = {
                "type": "quest",
                "title": f"Completed: {completion.quest_template.name}",
                "description": completion.user_reflection or "A quest completed with dedication.",
                "quest_name": completion.quest_template.name,
                "difficulty": completion.quest_template.difficulty,
                "occurred_at": completion.completed_at.isoformat(),
                "impact": completion.helped_users if completion.helped_users else [],
            }
            stories.append(story)
    except Exception as e:
        logger.warning(f"Error loading quest stories: {e}")
    
    # 3. Legacy and impact stories
    try:
        impacts = RealWorldImpact.objects.filter(user=user).order_by("-occurred_at")[:5]
        for impact in impacts:
            story = {
                "type": "impact",
                "title": impact.title,
                "description": impact.description,
                "category": impact.category,
                "impact_score": impact.impact_score,
                "occurred_at": impact.occurred_at.isoformat(),
                "lives_touched": len(impact.related_users) if impact.related_users else 0,
            }
            stories.append(story)
    except Exception as e:
        logger.warning(f"Error loading impact stories: {e}")
    
    # 4. Memory stories
    try:
        memories = LivingMemory.objects.filter(user=user).order_by("-occurred_at")[:5]
        for memory in memories:
            story = {
                "type": "memory",
                "title": memory.title,
                "description": memory.description,
                "memory_type": memory.memory_type,
                "occurred_at": memory.occurred_at.isoformat(),
                "celebrated": memory.celebrated,
            }
            stories.append(story)
    except Exception as e:
        logger.warning(f"Error loading memory stories: {e}")
    
    # Sort by date
    stories.sort(key=lambda x: x.get("occurred_at", ""), reverse=True)
    
    return JsonResponse({
        "stories": stories[:10],  # Top 10 most recent
        "total_stories": len(stories),
    })


# ── Dynamic NPC System ─────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom_npcs(request, user_id: str):
    """
    Get dynamic NPCs in the kingdom.
    NPCs have memories, relationships, and evolving lives based on real member actions.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    kingdom = _get_kingdom()
    npcs = []
    
    # 1. Keepers - Members who have contributed significantly
    try:
        # Find members with high contribution metrics
        from .models import ContributionMetric
        top_contributors = ContributionMetric.objects.filter(
            total_points__gt=100
        ).order_by("-total_points")[:5]
        
        for metric in top_contributors:
            if metric.user == user:
                continue
            
            # Get their recent contributions
            recent_contributions = Contribution.objects.filter(
                user=metric.user,
                verified=True
            ).order_by("-occurred_at")[:3]
            
            npc = {
                "type": "keeper",
                "name": metric.user.username,
                "user_id": metric.user.id,
                "role": metric.get_reputation_level_display(),
                "reputation": metric.reputation_level,
                "total_contributions": metric.total_contributions,
                "recent_work": [
                    {
                        "title": c.title,
                        "category": c.contribution_type.get_category_display(),
                        "description": c.description[:100],
                    }

                    for c in recent_contributions
                ],
                "memory": f"Has contributed {metric.total_contributions} times to the kingdom",
            }
            npcs.append(npc)
    except Exception as e:
        logger.warning(f"Error loading keepers: {e}")
    
    # 2. Historians - Members who have created wisdom teachings
    try:
        teachers = WisdomTeaching.objects.all().order_by("-times_accessed")[:5]
        seen_teachers = set()
        
        for teaching in teachers:
            if teaching.teacher == user or teaching.teacher.id in seen_teachers:
                continue
            seen_teachers.add(teaching.teacher.id)
            
            npc = {
                "type": "historian",
                "name": teaching.teacher.username,
                "user_id": teaching.teacher.id,
                "teaching_title": teaching.title,
                "teaching_type": teaching.get_teaching_type_display(),
                "times_accessed": teaching.times_accessed,
                "students_count": len(teaching.students) if teaching.students else 0,
                "memory": f"Shared wisdom: {teaching.title}",
            }
            npcs.append(npc)
    except Exception as e:
        logger.warning(f"Error loading historians: {e}")
    
    # 3. Travelers - Members who have made many discoveries
    try:
        from .models import UserDiscovery
        explorers = UserDiscovery.objects.values('user').annotate(
            discovery_count=Count('id')
        ).filter(discovery_count__gte=3).order_by("-discovery_count")[:5]
        
        for explorer in explorers:
            explorer_user = _get_user(str(explorer['user']))
            if not explorer_user or explorer_user == user:
                continue
            
            user_discoveries = UserDiscovery.objects.filter(user=explorer_user).order_by("-discovered_at")[:3]
            
            npc = {
                "type": "traveler",
                "name": explorer_user.username,
                "user_id": explorer_user.id,
                "discoveries_count": explorer['discovery_count'],
                "recent_discoveries": [
                    {
                        "name": ud.discovery.name,
                        "rarity": ud.discovery.get_rarity_display(),
                        "type": ud.discovery.get_discovery_type_display(),
                    }
                    for ud in user_discoveries
                ],
                "memory": f"Discovered {explorer['discovery_count']} hidden places in the kingdom",
            }
            npcs.append(npc)
    except Exception as e:
        logger.warning(f"Error loading travelers: {e}")
    
    # 4. Spirits - Members who have formed deep bonds (legends/immortals)
    try:
        legacy_members = MemberLegacy.objects.filter(
            legacy_level__in=["legend", "immortal", "elder"]
        ).order_by("-total_impact_score")[:5]
        
        for legacy in legacy_members:
            if legacy.user == user:
                continue
            
            npc = {
                "type": "spirit",
                "name": legacy.user.username,
                "user_id": legacy.user.id,
                "legacy_level": legacy.get_legacy_level_display(),
                "lives_touched": legacy.lives_touched,
                "friendships_formed": legacy.friendships_formed,
                "teachings_shared": legacy.wisdom_teachings_count,
                "memory": legacy.legacy_story[:200] if legacy.legacy_story else f"A {legacy.get_legacy_level_display()} of the kingdom",
            }
            npcs.append(npc)
    except Exception as e:
        logger.warning(f"Error loading spirits: {e}")
    
    return JsonResponse({
        "npcs": npcs[:10],  # Top 10 NPCs
        "total_npcs": len(npcs),
    })


# ── Living Places System ────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def living_places(request, user_id: str):
    """
    Get living places in the kingdom that grow, change, and preserve history.
    Places evolve based on member actions and shared experiences.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    kingdom = _get_kingdom()
    places = []
    
    # 1. Guild Halls - Living places created by guilds
    try:
        guilds = Guild.objects.filter(member_count__gt=0).order_by("-member_count")[:10]
        for guild in guilds:
            # Get guild history
            memberships = GuildMembership.objects.filter(guild=guild, is_active=True)
            quests_completed = sum(gm.quests_completed for gm in memberships)
            contributions = sum(gm.contributions for gm in memberships)
            
            place = {
                "type": "guild_hall",
                "name": guild.name,
                "guild_type": guild.get_guild_type_display(),
                "status": guild.get_status_display(),
                "member_count": guild.member_count,
                "level": guild.level,
                "quests_completed": quests_completed,
                "total_contributions": contributions,
                "purpose": guild.purpose[:200],
                "meeting_place": guild.meeting_place,
                "history": f"Founded with {guild.member_count} members, completed {guild.guild_quests_completed} quests together",
                "is_active": guild.status in ["active", "growing", "established", "legendary"],
            }
            places.append(place)
    except Exception as e:
        logger.warning(f"Error loading guild halls: {e}")
    
    # 2. Discovery Locations - Places discovered by members
    try:
        from .models import UserDiscovery
        discoveries = UserDiscovery.objects.filter(
            discovery__is_hidden=False
        ).order_by("-discovered_at")[:10]
        
        seen_discoveries = set()
        for ud in discoveries:
            if ud.discovery.id in seen_discoveries:
                continue
            seen_discoveries.add(ud.discovery.id)
            
            place = {
                "type": "discovery",
                "name": ud.discovery.name,
                "discovery_type": ud.discovery.get_discovery_type_display(),
                "rarity": ud.discovery.get_rarity_display(),
                "description": ud.discovery.description[:200],
                "lore": ud.discovery.lore[:200],
                "location": ud.discovery.location,
                "times_discovered": ud.discovery.times_discovered,
                "first_discovered_by": ud.user.username if ud.was_first else "Unknown",
                "discovered_at": ud.discovered_at.isoformat(),
            }
            places.append(place)
    except Exception as e:
        logger.warning(f"Error loading discovery places: {e}")
    
    # 3. Ritual Spaces - Places where community gathers
    try:
        rituals = CommunityRitual.objects.filter(
            is_tradition=True
        ).order_by("-times_held")[:5]
        
        for ritual in rituals:
            place = {
                "type": "ritual_space",
                "name": ritual.title,
                "ritual_type": ritual.get_ritual_type_display(),
                "frequency": ritual.get_frequency_display(),
                "purpose": ritual.purpose[:200],
                "times_held": ritual.times_held,
                "attendance_count": ritual.attendance_count,
                "is_active": ritual.is_active,
            }
            places.append(place)
    except Exception as e:
        logger.warning(f"Error loading ritual spaces: {e}")
    
    # 4. Legacy Sites - Places of lasting impact
    try:
        legacies = LegacyProject.objects.filter(
            is_active=True,
            status__in=["established", "enduring", "legendary"]
        ).order_by("-total_impact_score")[:5]
        
        for legacy in legacies:
            place = {
                "type": "legacy_site",
                "name": legacy.title,
                "project_type": legacy.get_project_type_display(),
                "status": legacy.get_status_display(),
                "creator": legacy.creator.username,
                "lives_touched": legacy.lives_touched,
                "times_used": legacy.times_used,
                "description": legacy.description[:200],
            }
            places.append(place)
    except Exception as e:
        logger.warning(f"Error loading legacy sites: {e}")
    
    return JsonResponse({
        "places": places[:15],  # Top 15 places
        "total_places": len(places),
    })


# ── Shared Kingdom History ─────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom_history(request, user_id: str):
    """
    Get the shared history of the kingdom remembered across years.
    History is built from real events, not generated content.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    kingdom = _get_kingdom()
    history = []
    
    # 1. Kingdom milestones
    history.append({
        "type": "kingdom_founding",
        "title": "The Kingdom Begins",
        "description": f"House of Ravana was founded in Year 1, {kingdom.current_season.title()}.",
        "year": 1,
        "season": kingdom.current_season,
        "is_legendary": True,
    })
    
    # 2. Seasonal festivals
    try:
        festivals = SeasonalFestival.objects.all().order_by("-year", "-started_at")[:10]
        for festival in festivals:
            history.append({
                "type": "festival",
                "title": festival.title,
                "description": festival.lore or festival.description[:200],
                "festival_type": festival.get_festival_type_display(),
                "year": festival.year,
                "season": festival.season,
                "attendance": festival.attendance_count,
                "is_annual": festival.is_annual,
                "occurred_at": festival.started_at.isoformat(),
            })
    except Exception as e:
        logger.warning(f"Error loading festival history: {e}")
    
    # 3. World events
    try:
        events = WorldEvent.objects.filter(
            kingdom=kingdom,
            status__in=["completed", "legendary"]
        ).order_by("-ended_at")[:10]
        
        for event in events:
            history.append({
                "type": "world_event",
                "title": event.title,
                "description": event.lore or event.description[:200],
                "event_type": event.get_event_type_display(),
                "status": event.get_status_display(),
                "completion_percentage": event.completion_percentage,
                "occurred_at": event.ended_at.isoformat() if event.ended_at else None,
            })
    except Exception as e:
        logger.warning(f"Error loading world event history: {e}")
    
    # 4. Collaborative missions
    try:
        missions = CollaborativeMission.objects.filter(
            status__in=["completed", "legendary"]
        ).order_by("-completed_at")[:10]
        
        for mission in missions:
            history.append({
                "type": "mission",
                "title": mission.title,
                "description": mission.description[:200],
                "mission_type": mission.get_mission_type_display(),
                "participants_count": mission.participants_count,
                "is_legendary": mission.is_legendary,
                "occurred_at": mission.completed_at.isoformat() if mission.completed_at else None,
            })
    except Exception as e:
        logger.warning(f"Error loading mission history: {e}")
    
    # 5. Remembrance events
    try:
        remembrances = RemembranceEvent.objects.all().order_by("-occurred_at")[:10]
        for remembrance in remembrances:
            history.append({
                "type": "remembrance",
                "title": remembrance.title,
                "description": remembrance.description[:200],
                "remembrance_type": remembrance.get_remembrance_type_display(),
                "participants_count": remembrance.participants_count,
                "occurred_at": remembrance.remembered_at.isoformat(),
            })
    except Exception as e:
        logger.warning(f"Error loading remembrance history: {e}")
    
    # 6. Member milestones (aggregated)
    try:
        # Count total members, friendships, quests, etc.
        total_members = User.objects.count()
        total_friendships = Relationship.objects.filter(is_active=True).count()
        total_quests = QuestCompletion.objects.count()
        total_impacts = RealWorldImpact.objects.count()
        
        history.append({
            "type": "community_milestone",
            "title": f"Year {kingdom.year_count} - {kingdom.current_season.title()}",
            "description": f"The kingdom has {total_members} members, {total_friendships} friendships, {total_quests} quests completed, and {total_impacts} real-world impacts.",
            "year": kingdom.year_count,
            "season": kingdom.current_season,
            "stats": {
                "members": total_members,
                "friendships": total_friendships,
                "quests": total_quests,
                "impacts": total_impacts,
            },
        })
    except Exception as e:
        logger.warning(f"Error loading community milestones: {e}")
    
    # Sort by date
    history.sort(key=lambda x: x.get("occurred_at", "") or x.get("year", 0), reverse=True)
    
    return JsonResponse({
        "history": history[:20],  # Top 20 historical events
        "kingdom_year": kingdom.year_count,
        "kingdom_season": kingdom.current_season,
        "total_history": len(history),
    })


# ── Invisible Cassie Connection System ─────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def cassie_connections(request, user_id: str):
    """
    Cassie's invisible connection system.
    Naturally connects memories, people, quests, and opportunities.
    All connections are based on real history, never random.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    connections = []
    
    # 1. Memory-Person connections
    try:
        # Find people mentioned in user's memories
        memories = LivingMemory.objects.filter(user=user).order_by("-occurred_at")[:10]
        mentioned_people = set()
        
        for memory in memories:
            # Check if memory mentions other users
            if memory.context_data and "related_user_id" in memory.context_data:
                related_user_id = memory.context_data["related_user_id"]
                if related_user_id != user.id:
                    mentioned_people.add(related_user_id)
        
        for person_id in mentioned_people:
            person = _get_user(str(person_id))
            if person:
                connections.append({
                    "type": "memory_person",
                    "connection": f"You share a memory with {person.username}",
                    "person": person.username,
                    "user_id": person.id,
                    "strength": "strong",
                })
    except Exception as e:
        logger.warning(f"Error finding memory-person connections: {e}")
    
    # 2. Quest-Person connections
    try:
        # Find people who have completed similar quests
        user_quests = UserQuest.objects.filter(user=user, status="completed")
        user_quest_types = set(q.quest_template.quest_type for q in user_quests)
        
        similar_quest_completions = QuestCompletion.objects.filter(
            quest_template__quest_type__in=user_quest_types
        ).exclude(user=user).order_by("-completed_at")[:10]
        
        seen_people = set()
        for completion in similar_quest_completions:
            if completion.user.id not in seen_people:
                seen_people.add(completion.user.id)
                connections.append({
                    "type": "quest_person",
                    "connection": f"{completion.user.username} also completed '{completion.quest_template.name}'",
                    "person": completion.user.username,
                    "user_id": completion.user.id,
                    "quest": completion.quest_template.name,
                    "strength": "medium",
                })
    except Exception as e:
        logger.warning(f"Error finding quest-person connections: {e}")
    
    # 3. Interest-Person connections
    try:
        from .models import OnboardingJourney, StrengthDiscovery
        user_journey = OnboardingJourney.objects.get(user=user)
        user_interests = set(user_journey.interest_areas)
        user_strengths = set(
            sd.strength_category for sd in StrengthDiscovery.objects.filter(user=user)
        )
        
        # Find people with similar interests/strengths
        similar_users = OnboardingJourney.objects.exclude(user=user).filter(
            interest_areas__overlap=list(user_interests)
        )[:5]
        
        for similar in similar_users:
            shared_interests = set(similar.interest_areas) & user_interests
            if shared_interests:
                connections.append({
                    "type": "interest_person",
                    "connection": f"{similar.user.username} shares your interest in {', '.join(list(shared_interests)[:2])}",
                    "person": similar.user.username,
                    "user_id": similar.user.id,
                    "shared_interests": list(shared_interests),
                    "strength": "medium",
                })
    except Exception as e:
        logger.warning(f"Error finding interest-person connections: {e}")
    
    # 4. Opportunity connections
    try:
        # Find quests that match user's strengths
        user_strengths = set(
            sd.strength_category for sd in StrengthDiscovery.objects.filter(user=user)
        )
        
        matching_quests = QuestTemplate.objects.filter(
            personality_fit__overlap=list(user_strengths),
            is_active=True
        )[:3]
        
        for quest in matching_quests:
            connections.append({
                "type": "opportunity",
                "connection": f"Quest '{quest.name}' matches your strengths",
                "quest": quest.name,
                "quest_id": quest.id,
                "matching_strengths": list(set(quest.personality_fit) & user_strengths),
                "strength": "high",
            })
    except Exception as e:
        logger.warning(f"Error finding opportunity connections: {e}")
    
    # 5. Legacy connections
    try:
        # Find people whose legacy projects align with user's interests
        user_journey = OnboardingJourney.objects.get(user=user)
        user_interests = set(user_journey.interest_areas)
        
        relevant_legacies = LegacyProject.objects.filter(
            is_active=True,
            status__in=["established", "enduring", "legendary"]
        )[:5]
        
        for legacy in relevant_legacies:
            # Check if legacy aligns with user interests
            legacy_tags = set(legacy.content.get("tags", [])) if legacy.content else set()
            if legacy_tags & user_interests:
                connections.append({
                    "type": "legacy",
                    "connection": f"'{legacy.title}' by {legacy.creator.username} aligns with your interests",
                    "project": legacy.title,
                    "creator": legacy.creator.username,
                    "creator_id": legacy.creator.id,
                    "lives_touched": legacy.lives_touched,
                    "strength": "medium",
                })
    except Exception as e:
        logger.warning(f"Error finding legacy connections: {e}")
    
    return JsonResponse({
        "connections": connections[:15],  # Top 15 connections
        "total_connections": len(connections),
    })


# ── Serendipity Engine ─────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def serendipity_moments(request, user_id: str):
    """
    Generate meaningful serendipity by connecting compatible members at the right time.
    All connections are based on real compatibility, never random.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    moments = []
    
    # 1. Perfect timing - Someone needs help with something you're good at
    try:
        from .models import StrengthDiscovery, OnboardingJourney
        user_strengths = [
            sd.strength_category for sd in StrengthDiscovery.objects.filter(user=user)
        ]
        
        if user_strengths:
            # Find people who recently requested help in areas you're strong in
            # This would integrate with a help-request system
            # For now, find people with complementary strengths
            other_journeys = OnboardingJourney.objects.exclude(user=user).filter(
                interest_areas__overlap=user_strengths[:3]
            )[:3]
            
            for journey in other_journeys:
                moments.append({
                    "type": "perfect_timing",
                    "title": f"{journey.user.username} is exploring interests you understand",
                    "description": f"They're interested in areas where you have strength. Your guidance could help them.",
                    "person": journey.user.username,
                    "user_id": journey.user.id,
                    "shared_interests": list(set(journey.interest_areas) & set(user_strengths)),
                    "serendipity_score": 85,
                })
    except Exception as e:
        logger.warning(f"Error finding perfect timing moments: {e}")
    
    # 2. Reconnection - Someone from your past is active again
    try:
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True,
            last_interaction__lt=datetime.now() - timedelta(days=30)
        ).order_by("last_interaction")[:3]
        
        for rel in relationships:
            other_user = rel.user_b if rel.user_a == user else rel.user_a
            days_since = (datetime.now() - rel.last_interaction).days if rel.last_interaction else 999
            
            moments.append({
                "type": "reconnection",
                "title": f"{other_user.username} has been on your mind",
                "description": f"It's been {days_since} days since you connected. They might appreciate hearing from you.",
                "person": other_user.username,
                "user_id": other_user.id,
                "trust_level": rel.trust_level,
                "days_since_interaction": days_since,
                "serendipity_score": 90,
            })
    except Exception as e:
        logger.warning(f"Error finding reconnection moments: {e}")
    
    # 3. Synchronicity - Two separate threads connect
    try:
        # Find people who have similar quest completions AND relationship potential
        user_completed_quests = set(
            qc.quest_template.id for qc in QuestCompletion.objects.filter(user=user)
        )
        
        similar_completers = QuestCompletion.objects.filter(
            quest_template__id__in=user_completed_quests
        ).exclude(user=user).values('user').distinct()[:5]
        
        for completer in similar_completers:
            other_user = _get_user(str(completer['user']))
            if other_user and other_user != user:
                # Check if they're not already connected
                existing_rel = Relationship.objects.filter(
                    Q(user_a=user, user_b=other_user) | Q(user_a=other_user, user_b=user),
                    is_active=True
                ).exists()
                
                if not existing_rel:
                    moments.append({
                        "type": "synchronicity",
                        "title": f"You and {other_user.username} walk similar paths",
                        "description": f"You've both completed the same quests. There's a connection here worth exploring.",
                        "person": other_user.username,
                        "user_id": other_user.id,
                        "serendipity_score": 75,
                    })
    except Exception as e:
        logger.warning(f"Error finding synchronicity moments: {e}")
    
    # 4. Legacy moment - Your past impact ripples forward
    try:
        # Find impacts you've made that are still resonating
        impacts = RealWorldImpact.objects.filter(user=user).order_by("-occurred_at")[:5]
        
        for impact in impacts:
            if impact.related_users and len(impact.related_users) > 0:
                # Find one of the people you helped
                helped_user_id = impact.related_users[0]
                helped_user = _get_user(str(helped_user_id))
                
                if helped_user and helped_user != user:
                    moments.append({
                        "type": "legacy_ripple",
                        "title": f"Remember when you helped {helped_user.username}?",
                        "description": f"You {impact.category.replace('_', ' ')} and created ripples that still matter.",
                        "person": helped_user.username,
                        "user_id": helped_user.id,
                        "impact": impact.title,
                        "occurred_at": impact.occurred_at.isoformat(),
                        "serendipity_score": 95,
                    })
    except Exception as e:
        logger.warning(f"Error finding legacy moments: {e}")
    
    # Sort by serendipity score
    moments.sort(key=lambda x: x.get("serendipity_score", 0), reverse=True)
    
    return JsonResponse({
        "moments": moments[:5],  # Top 5 serendipitous moments
        "total_moments": len(moments),
    })


# ── Proactive Surprise System ──────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom_surprises(request, user_id: str):
    """
    Generate proactive surprises for the user.
    These are real moments from kingdom history, never fake.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    surprises = []
    
    # 1. Someone remembered you
    try:
        # Find recent memories where this user was mentioned by others
        # This would require a more complex memory system
        # For now, check if friends have recent milestones
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        )
        
        for rel in relationships:
            other_user = rel.user_b if rel.user_a == user else rel.user_a
            recent_milestones = RelationshipMilestone.objects.filter(
                relationship=rel
            ).order_by("-occurred_at")[:1]
            
            if recent_milestones:
                milestone = recent_milestones[0]
                days_ago = (datetime.now() - milestone.occurred_at).days
                
                if days_ago <= 7:  # Within last week
                    surprises.append({
                        "type": "remembered",
                        "title": f"{other_user.username} remembered you",
                        "description": milestone.description,
                        "milestone_type": milestone.get_milestone_type_display(),
                        "occurred_at": milestone.occurred_at.isoformat(),
                        "days_ago": days_ago,
                    })
    except Exception as e:
        logger.warning(f"Error finding 'remembered you' surprises: {e}")
    
    # 2. A friendship grew
    try:
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        ).order_by("-updated_at")[:5]
        
        for rel in relationships:
            if rel.trust_level in ["close_friend", "trusted", "bonded", "lifelong"]:
                other_user = rel.user_b if rel.user_a == user else rel.user_a
                days_ago = (datetime.now() - rel.updated_at).days if rel.updated_at else 0
                
                if days_ago <= 7:
                    surprises.append({
                        "type": "friendship_grew",
                        "title": f"Your friendship with {other_user.username} deepened",
                        "description": f"You've reached {rel.get_trust_level_display()} level. Trust is built through shared experiences.",
                        "trust_level": rel.trust_level,
                        "trust_score": rel.trust_score,
                        "occurred_at": rel.updated_at.isoformat() if rel.updated_at else None,
                    })
    except Exception as e:
        logger.warning(f"Error finding 'friendship grew' surprises: {e}")
    
    # 3. Your student became a mentor
    try:
        from .models import MentorshipRelationship, MentorshipGraduation
        # Find mentees who have graduated
        graduations = MentorshipGraduation.objects.filter(mentor=user).order_by("-graduated_at")[:5]
        
        for graduation in graduations:
            days_ago = (datetime.now() - graduation.graduated_at).days
            
            if days_ago <= 30 and graduation.mentee_became_mentor:
                surprises.append({
                    "type": "student_became_mentor",
                    "title": f"{graduation.mentee.username} became a mentor",
                    "description": f"Your guidance helped them grow. Now they're passing it forward.",
                    "mentee": graduation.mentee.username,
                    "mentee_id": graduation.mentee.id,
                    "occurred_at": graduation.graduated_at.isoformat(),
                    "days_ago": days_ago,
                })
    except Exception as e:
        logger.warning(f"Error finding 'student became mentor' surprises: {e}")
    
    # 4. A tree you planted flourished
    try:
        # Find legacy projects created by user that have grown
        legacies = LegacyProject.objects.filter(creator=user).order_by("-last_updated")[:5]
        
        for legacy in legacies:
            if legacy.status in ["established", "enduring", "legendary"]:
                surprises.append({
                    "type": "legacy_flourished",
                    "title": f"'{legacy.title}' continues to grow",
                    "description": f"Your {legacy.get_project_type_display().lower()} has touched {legacy.lives_touched} lives and been used {legacy.times_used} times.",
                    "project": legacy.title,
                    "status": legacy.get_status_display(),
                    "lives_touched": legacy.lives_touched,
                    "times_used": legacy.times_used,
                })
    except Exception as e:
        logger.warning(f"Error finding 'legacy flourished' surprises: {e}")
    
    # 5. A forgotten place reopened
    try:
        from .models import WorldState
        # Find recently revealed discoveries or reopened places
        recent_states = WorldState.objects.filter(
            state_type="discovery",
            started_at__gte=datetime.now() - timedelta(days=30)
        ).order_by("-started_at")[:5]
        
        for state in recent_states:
            surprises.append({
                "type": "place_reopened",
                "title": state.title,
                "description": state.description,
                "location": state.location,
                "occurred_at": state.started_at.isoformat(),
            })
    except Exception as e:
        logger.warning(f"Error finding 'place reopened' surprises: {e}")
    
    # 6. A festival begins
    try:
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
            })
    except Exception as e:
        logger.warning(f"Error finding 'festival begins' surprises: {e}")
    
    # 7. Your first friend returned
    try:
        # Find user's first friend
        first_friendship = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        ).order_by("created_at").first()
        
        if first_friendship:
            other_user = first_friendship.user_b if first_friendship.user_a == user else first_friendship.user_a
            days_since = (datetime.now() - first_friendship.last_interaction).days if first_friendship.last_interaction else 999
            
            if days_since > 14:  # Haven't interacted in 2 weeks
                surprises.append({
                    "type": "first_friend_returned",
                    "title": f"{other_user.username} - your first friend - is back",
                    "description": f"You've been friends since {first_friendship.created_at.strftime('%B %Y')}. They've returned to the kingdom.",
                    "person": other_user.username,
                    "user_id": other_user.id,
                    "friendship_date": first_friendship.created_at.isoformat(),
                    "days_since_interaction": days_since,
                })
    except Exception as e:
        logger.warning(f"Error finding 'first friend returned' surprises: {e}")
    
    # Sort by relevance (not randomness!)
    surprises.sort(key=lambda x: x.get("type", ""), reverse=True)
    
    return JsonResponse({
        "surprises": surprises[:7],  # Top 7 surprises
        "total_surprises": len(surprises),
    })


# ── Personal Legends System ────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def personal_legend(request, user_id: str):
    """
    Get a member's personal legend earned through actions, not levels.
    Legends are built from real achievements and impact.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        legacy = MemberLegacy.objects.get(user=user)
    except MemberLegacy.DoesNotExist:
        legacy = MemberLegacy.objects.create(user=user)
    
    # Build legend from real actions
    legend = {
        "legend_level": legacy.get_legacy_level_display(),
        "legacy_story": legacy.legacy_story or "Your story is still being written...",
        "epitaph": legacy.epitaph or "A member of the kingdom, contributing in their own unique way.",
        
        # Actions that built this legend
        "creations": legacy.creations_count,
        "teachings": legacy.teachings_count,
        "mentorships": legacy.mentorship_count,
        "friendships_formed": legacy.friendships_formed,
        "lives_touched": legacy.lives_touched,
        
        # Impact metrics
        "total_impact_score": legacy.total_impact_score,
        "kingdom_contributions": legacy.kingdom_contributions,
        
        # Legacy projects
        "active_projects": legacy.active_legacy_projects,
        "completed_projects": legacy.completed_legacy_projects,
        "inherited_projects": legacy.legacy_projects_inherited,
        
        # Wisdom
        "wisdom_teachings": legacy.wisdom_teachings_count,
        "wisdom_impact": legacy.wisdom_impact_score,
        
        # Traditions
        "traditions_established": legacy.traditions_established,
        "traditions_practiced": legacy.traditions_practiced,
        
        # Journey
        "joined_at": legacy.joined_at.isoformat(),
        "legacy_established_at": legacy.legacy_established_at.isoformat() if legacy.legacy_established_at else None,
        "last_legacy_activity": legacy.last_legacy_activity.isoformat() if legacy.last_legacy_activity else None,
    }
    
    # Add recent achievements
    try:
        recent_impacts = RealWorldImpact.objects.filter(user=user).order_by("-occurred_at")[:5]
        legend["recent_achievements"] = [
            {
                "title": impact.title,
                "category": impact.get_category_display(),
                "impact_score": impact.impact_score,
                "occurred_at": impact.occurred_at.isoformat(),
            }
            for impact in recent_impacts
        ]
    except Exception as e:
        logger.warning(f"Error loading recent achievements: {e}")
        legend["recent_achievements"] = []
    
    return JsonResponse({"legend": legend})


# ── Contribution Economy ───────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def contribution_leaderboard(request, user_id: str):
    """
    Show contribution leaderboard based on real impact, not popularity.
    Rewards kindness, wisdom, mentoring, creativity, and service.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        from .models import ContributionMetric
        
        # Get top contributors by reputation level
        top_contributors = ContributionMetric.objects.all().order_by("-total_points")[:20]
        
        leaderboard = []
        for metric in top_contributors:
            leaderboard.append({
                "user_id": metric.user.id,
                "username": metric.user.username,
                "reputation_level": metric.get_reputation_level_display(),
                "total_contributions": metric.total_contributions,
                "total_points": metric.total_points,
                "helping_count": metric.helping_count,
                "creating_count": metric.creating_count,
                "teaching_count": metric.teaching_count,
                "is_current_user": metric.user == user,
            })
        
        # Get user's rank
        user_metric = ContributionMetric.objects.get(user=user)
        user_rank = list(ContributionMetric.objects.filter(
            total_points__gt=user_metric.total_points
        )).__len__() + 1
        
        return JsonResponse({
            "leaderboard": leaderboard,
            "user_rank": user_rank,
            "user_contributions": {
                "reputation_level": user_metric.get_reputation_level_display(),
                "total_contributions": user_metric.total_contributions,
                "total_points": user_metric.total_points,
            },
        })
    except Exception as e:
        logger.warning(f"Error loading contribution leaderboard: {e}")
        return JsonResponse({
            "leaderboard": [],
            "user_rank": 0,
            "user_contributions": {},
        })


# ── Legacy Passing System ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
def pass_legacy(request, user_id: str):
    """
    Allow members to pass their legacy to successors.
    Ensures creations and wisdom continue beyond their creator.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        body = json.loads(request.body)
        to_user_id = body.get("to_user_id")
        passing_type = body.get("passing_type")
        legacy_project_id = body.get("legacy_project_id")
        description = body.get("description")
        
        to_user = _get_user(str(to_user_id))
        if not to_user:
            return JsonResponse({"error": "Recipient not found"}, status=404)
        
        # Create legacy passing
        from .models import LegacyPassing, LegacyProject
        
        legacy_project = None
        if legacy_project_id:
            try:
                legacy_project = LegacyProject.objects.get(id=legacy_project_id)
            except LegacyProject.DoesNotExist:
                return JsonResponse({"error": "Legacy project not found"}, status=404)
        
        passing = LegacyPassing.objects.create(
            from_member=user,
            to_member=to_user,
            passing_type=passing_type,
            legacy_project=legacy_project,
            description=description,
        )
        
        # Update legacy project steward if applicable
        if legacy_project:
            legacy_project.stewards.add(to_user)
            legacy_project.save()
        
        logger.info(f"User {user.username} passed legacy to {to_user.username}")
        
        return JsonResponse({
            "success": True,
            "passing_id": str(passing.id),
            "message": f"Legacy passed to {to_user.username}",
        })
    except Exception as e:
        logger.error(f"Error passing legacy: {e}")
        return JsonResponse({"error": str(e)}, status=500)


# ── Living Kingdom Status ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom_status(request, user_id: str):
    """
    Get the current status of the living kingdom.
    Shows what's alive, growing, and changing right now.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    kingdom = _get_kingdom()
    
    # Active elements
    active_events = WorldEvent.objects.filter(
        kingdom=kingdom,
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
    
    status = {
        "kingdom_name": kingdom.name,
        "year": kingdom.year_count,
        "season": kingdom.current_season,
        "season_progress": kingdom.season_progress,
        "day": kingdom.day_count,
        "world_mood": kingdom.world_mood,
        "world_energy": kingdom.world_energy,
        "total_members": kingdom.total_members,
        "active_world_events": active_events,
        "active_guilds": active_guilds,
        "active_relationships": active_relationships,
        "memories_created_this_week": recent_memories,
        "impacts_made_this_week": recent_impacts,
        "is_alive": True,  # The kingdom is always alive
    }
    
    return JsonResponse({"status": status})

"""
Living Experience Engine - The heart of House of Ravana's dynamic world.
Generates personalized quests, evolves the kingdom, and creates unique experiences.
"""

import json
import logging
import random
from datetime import datetime, timedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q

from .auth import AuthorizationManager, InputSanitizer

from .models import (
    # Core models
    User as UserModel,
    # Quest system
    QuestTemplate,
    UserQuest,
    QuestCompletion,
    QuestStreak,
    # Kingdom system
    Kingdom,
    Season,
    WorldEvent,
    Guild,
    GuildMembership,
    HiddenDiscovery,
    UserDiscovery,
    WorldState,
    # Relationship system
    Relationship,
    RelationshipMilestone,
    SharedQuest,
    Memory,
    # Memory & Journey
    LivingMemory,
    OnboardingJourney,
    PathChoice,
    StrengthDiscovery,
    # Emotional system
    MoodCheck,
    BurnoutIndicator,
    LonelinessSignal,
    OverwhelmSignal,
    # Legacy system
    LegacyProject,
    WisdomTeaching,
    CommunityRitual,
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


def _serialize_quest(quest: UserQuest) -> dict:
    """Serialize a UserQuest instance to dict."""
    return {
        "id": str(quest.id),
        "user_id": quest.user.id,
        "quest_template_id": str(quest.quest_template.id),
        "quest_template_name": quest.quest_template.name,
        "quest_type": quest.quest_template.quest_type,
        "quest_type_display": quest.quest_template.get_quest_type_display(),
        "category": quest.quest_template.category,
        "category_display": quest.quest_template.get_category_display(),
        "difficulty": quest.quest_template.difficulty,
        "difficulty_display": quest.quest_template.get_difficulty_display(),
        "title": quest.custom_title or quest.quest_template.name,
        "description": quest.custom_description or quest.quest_template.description_template,
        "objectives": quest.quest_template.objectives,
        "objectives_progress": quest.objectives_progress,
        "status": quest.status,
        "xp_reward": quest.quest_template.xp_reward,
        "contribution_points": quest.quest_template.contribution_points,
        "special_rewards": quest.quest_template.special_rewards,
        "started_at": quest.started_at.isoformat() if quest.started_at else None,
        "completed_at": quest.completed_at.isoformat() if quest.completed_at else None,
        "expires_at": quest.expires_at.isoformat() if quest.expires_at else None,
        "assigned_by": quest.assigned_by,
        "assignment_reason": quest.assignment_reason,
        "personalization_data": quest.personalization_data,
        "created_at": quest.created_at.isoformat(),
    }


def _get_user_context(user: User) -> dict:
    """
    Gather comprehensive context about a user for quest personalization.
    This is the foundation of the Living Experience Engine.
    """
    context = {
        "user_id": user.id,
        "username": user.username,
    }
    
    # 1. Personality & Strengths
    try:
        strength_discoveries = StrengthDiscovery.objects.filter(user=user)
        context["strengths"] = [sd.strength_category for sd in strength_discoveries]
        context["strength_scores"] = {sd.strength_category: sd.strength_score for sd in strength_discoveries}
    except Exception as e:
        logger.warning(f"Error loading strengths for user {user.id}: {e}")
        context["strengths"] = []
        context["strength_scores"] = {}
    
    # 2. Path & Journey
    try:
        path_choice = PathChoice.objects.get(user=user)
        context["path_type"] = path_choice.path_type
        context["path_attributes"] = path_choice.path_attributes
    except PathChoice.DoesNotExist:
        context["path_type"] = None
        context["path_attributes"] = {}
    
    try:
        onboarding = OnboardingJourney.objects.get(user=user)
        context["onboarding_stage"] = onboarding.current_stage
        context["interest_areas"] = onboarding.interest_areas
    except OnboardingJourney.DoesNotExist:
        context["onboarding_stage"] = None
        context["interest_areas"] = []
    
    # 3. Mood & Emotional State
    try:
        recent_mood = MoodCheck.objects.filter(user=user).first()
        if recent_mood:
            context["current_mood"] = recent_mood.mood_level
            context["mood_score"] = recent_mood.mood_score
    except Exception as e:
        logger.warning(f"Error loading mood for user {user.id}: {e}")
        context["current_mood"] = None
    
    # Check for burnout/overwhelm
    try:
        has_burnout = BurnoutIndicator.objects.filter(user=user, is_resolved=False).exists()
        has_overwhelm = OverwhelmSignal.objects.filter(user=user, is_resolved=False).exists()
        context["needs_break"] = has_burnout or has_overwhelm
    except Exception:
        context["needs_break"] = False
    
    # 4. Relationships
    try:
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        )
        context["friend_count"] = relationships.count()
        context["close_friends"] = relationships.filter(trust_level__in=["close_friend", "trusted", "bonded"]).count()
    except Exception as e:
        logger.warning(f"Error loading relationships for user {user.id}: {e}")
        context["friend_count"] = 0
        context["close_friends"] = 0
    
    # 5. Guild Memberships
    try:
        guild_memberships = GuildMembership.objects.filter(user=user, is_active=True)
        context["guilds"] = [gm.guild_id for gm in guild_memberships]
        context["guild_count"] = guild_memberships.count()
    except Exception as e:
        logger.warning(f"Error loading guilds for user {user.id}: {e}")
        context["guilds"] = []
        context["guild_count"] = 0
    
    # 6. Previous Quests (to avoid repetition)
    try:
        recent_completed = QuestCompletion.objects.filter(
            user=user,
            completed_at__gte=datetime.now() - timedelta(days=90)
        )
        context["recently_completed_quests"] = list(
            recent_completed.values_list('quest_template__id', flat=True)
        )
        context["recent_quest_types"] = list(
            recent_completed.values_list('quest_template__quest_type', flat=True)
        )
    except Exception as e:
        logger.warning(f"Error loading quest history for user {user.id}: {e}")
        context["recently_completed_quests"] = []
        context["recent_quest_types"] = []
    
    # 7. Current Active Quests
    try:
        active_quests = UserQuest.objects.filter(
            user=user,
            status__in=["available", "active", "in_progress"]
        )
        context["active_quest_count"] = active_quests.count()
        context["active_quest_types"] = list(active_quests.values_list('quest_template__quest_type', flat=True))
    except Exception as e:
        logger.warning(f"Error loading active quests for user {user.id}: {e}")
        context["active_quest_count"] = 0
        context["active_quest_types"] = []
    
    # 8. Discoveries
    try:
        discoveries = UserDiscovery.objects.filter(user=user)
        context["discoveries_made"] = [ud.discovery_id for ud in discoveries]
    except Exception as e:
        logger.warning(f"Error loading discoveries for user {user.id}: {e}")
        context["discoveries_made"] = []
    
    # 9. Kingdom Context
    try:
        kingdom = _get_kingdom()
        context["kingdom_season"] = kingdom.current_season
        context["kingdom_mood"] = kingdom.world_mood
        context["kingdom_energy"] = kingdom.world_energy
        
        # Active world events
        active_events = WorldEvent.objects.filter(
            kingdom=kingdom,
            status__in=["upcoming", "active", "ongoing"]
        )
        context["active_world_events"] = [
            {
                "id": str(event.id),
                "type": event.event_type,
                "title": event.title,
                "description": event.description,
            }
            for event in active_events
        ]
    except Exception as e:
        logger.warning(f"Error loading kingdom context for user {user.id}: {e}")
        context["kingdom_season"] = "spring"
        context["kingdom_mood"] = "peaceful"
        context["kingdom_energy"] = 50
        context["active_world_events"] = []
    
    # 10. Community Needs (based on kingdom state)
    try:
        kingdom = _get_kingdom()
        context["community_needs"] = []
        
        # Check if community needs more connections
        if kingdom.total_friendships < kingdom.total_members * 2:
            context["community_needs"].append("connections")
        
        # Check if community needs more contributions
        if kingdom.total_impact_score < kingdom.total_members * 10:
            context["community_needs"].append("contributions")
        
        # Check if community needs more quests
        if kingdom.total_quests_completed < kingdom.total_members * 5:
            context["community_needs"].append("quests")
    except Exception as e:
        logger.warning(f"Error loading community needs for user {user.id}: {e}")
        context["community_needs"] = []
    
    return context


def _calculate_quest_suitability(quest_template: QuestTemplate, user_context: dict) -> tuple[int, dict]:
    """
    Calculate how suitable a quest is for a user based on their context.
    Returns (score, reasons).
    """
    score = 0
    reasons = {}
    
    # 1. Personality/Strength fit
    if quest_template.personality_fit:
        matching_strengths = set(quest_template.personality_fit) & set(user_context.get("strengths", []))
        if matching_strengths:
            score += 30
            reasons["strength_match"] = list(matching_strengths)
    
    # 2. Interest areas
    if quest_template.interest_areas:
        matching_interests = set(quest_template.interest_areas) & set(user_context.get("interest_areas", []))
        if matching_interests:
            score += 20
            reasons["interest_match"] = list(matching_interests)
    
    # 3. Path alignment
    if quest_template.category and user_context.get("path_type"):
        # Helper path prefers helping/teaching quests
        if user_context["path_type"] == "helper" and quest_template.category in ["helping", "teaching"]:
            score += 25
            reasons["path_alignment"] = f"Matches {user_context['path_type']} path"
        # Creator path prefers creating quests
        elif user_context["path_type"] == "creator" and quest_template.category == "creating":
            score += 25
            reasons["path_alignment"] = f"Matches {user_context['path_type']} path"
        # Explorer path prefers exploring/learning
        elif user_context["path_type"] == "explorer" and quest_template.category in ["exploring", "learning"]:
            score += 25
            reasons["path_alignment"] = f"Matches {user_context['path_type']} path"
    
    # 4. Mood suitability
    if quest_template.mood_suitability and user_context.get("current_mood"):
        if user_context["current_mood"] in quest_template.mood_suitability:
            score += 15
            reasons["mood_match"] = user_context["current_mood"]
    
    # 5. Avoid if user needs a break
    if user_context.get("needs_break"):
        if quest_template.difficulty in ["hard", "epic", "legendary"]:
            score -= 50
            reasons["difficulty_penalty"] = "User needs rest"
    
    # 6. Kingdom season alignment
    if quest_template.quest_type == "seasonal":
        score += 20
        reasons["seasonal_bonus"] = "Current season quest"
    
    # 7. World event alignment
    if quest_template.quest_type == "world_event" and user_context.get("active_world_events"):
        score += 25
        reasons["world_event"] = "Active world event"
    
    # 8. Community needs
    if quest_template.category in user_context.get("community_needs", []):
        score += 20
        reasons["community_need"] = quest_template.category
    
    # 9. Avoid repetition
    if quest_template.id in user_context.get("recently_completed_quests", []):
        score -= 100  # Heavy penalty for recent completion
        reasons["recently_completed"] = True
    
    # 10. Quest type variety
    if quest_template.quest_type in user_context.get("recent_quest_types", []):
        score -= 10  # Slight penalty for same type
        reasons["type_variety"] = "Prefer different quest types"
    
    # 11. Guild requirements
    if quest_template.required_guilds:
        user_guilds = set(user_context.get("guilds", []))
        required_guilds = set(quest_template.required_guilds)
        if not required_guilds.intersection(user_guilds):
            score -= 50  # Can't complete if not in guild
            reasons["guild_requirement"] = "Not in required guild"
    
    # 12. Friendship requirements
    if quest_template.min_friendships > user_context.get("friend_count", 0):
        score -= 30
        reasons["friendship_requirement"] = f"Needs {quest_template.min_friendships} friends"
    
    return score, reasons


def _personalize_quest_description(quest_template: QuestTemplate, user_context: dict) -> str:
    """Personalize quest description based on user context."""
    description = quest_template.description_template
    
    # Replace {username} placeholder
    if "{username}" in description:
        description = description.replace("{username}", user_context.get("username", "Traveler"))
    
    # Replace {path} placeholder
    if "{path}" in description:
        path = user_context.get("path_type", "wanderer")
        description = description.replace("{path}", path.replace("_", " ").title())
    
    # Replace {strength} placeholder
    if "{strength}" in description and user_context.get("strengths"):
        strength = random.choice(user_context["strengths"])
        description = description.replace("{strength}", strength.replace("_", " ").title())
    
    # Replace {friend} placeholder
    if "{friend}" in description and user_context.get("close_friends", 0) > 0:
        description = description.replace("{friend}", "a friend")
    elif "{friend}" in description:
        description = description.replace("{friend}", "someone new")
    
    return description


def _generate_quest_personalization(quest_template: QuestTemplate, user_context: dict) -> dict:
    """Generate personalization data for a quest."""
    personalization = {
        "user_context_snapshot": {
            "path_type": user_context.get("path_type"),
            "strengths": user_context.get("strengths", [])[:3],  # Top 3 strengths
            "mood": user_context.get("current_mood"),
            "friend_count": user_context.get("friend_count", 0),
        },
        "suitability_score": 0,
        "suitability_reasons": {},
        "generated_at": datetime.now().isoformat(),
    }
    
    score, reasons = _calculate_quest_suitability(quest_template, user_context)
    personalization["suitability_score"] = score
    personalization["suitability_reasons"] = reasons
    
    return personalization


# ── Living Quest Engine ─────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def generate_quest(request, user_id: str):
    """
    Generate a personalized quest for a user.
    This is the core of the Living Quest Engine.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    # Get user context
    user_context = _get_user_context(user)
    
    # Get all active quest templates
    quest_templates = QuestTemplate.objects.filter(is_active=True, is_hidden=False)
    
    # Score each quest template
    scored_quests = []
    for template in quest_templates:
        score, reasons = _calculate_quest_suitability(template, user_context)
        if score > 0:  # Only consider suitable quests
            scored_quests.append((score, template, reasons))
    
    # Sort by score (highest first)
    scored_quests.sort(key=lambda x: x[0], reverse=True)
    
    # Take top 3 candidates
    top_candidates = scored_quests[:3]
    
    if not top_candidates:
        # Fallback: generate a simple exploration quest
        return JsonResponse({
            "error": "No suitable quests found",
            "message": "Keep exploring the kingdom! New quests will appear as you grow."
        }, status=404)
    
    # Randomly select from top 3 (with weighted probability)
    weights = [score for score, _, _ in top_candidates]
    selected_score, selected_template, selected_reasons = random.choices(
        top_candidates,
        weights=weights,
        k=1
    )[0]
    
    # Create personalized quest
    user_quest = UserQuest.objects.create(
        user=user,
        quest_template=selected_template,
        custom_title=selected_template.name,  # Could be further personalized
        custom_description=_personalize_quest_description(selected_template, user_context),
        personalization_data=_generate_quest_personalization(selected_template, user_context),
        status="available",
        assigned_by="system",
        assignment_reason=f"Matched based on your {user_context.get('path_type', 'journey')} and current kingdom needs",
        expires_at=datetime.now() + timedelta(days=7),  # Quest expires in 7 days
    )
    
    logger.info(f"Generated quest '{selected_template.name}' for user {user.username} (score: {selected_score})")
    
    return JsonResponse({
        "quest": _serialize_quest(user_quest),
        "suitability_score": selected_score,
        "suitability_reasons": selected_reasons,
    })


@csrf_exempt
@require_http_methods(["GET"])
def user_quests(request, user_id: str):
    """Get all quests for a user."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    quests = UserQuest.objects.filter(user=user).order_by("-created_at")
    
    # Filter by status if provided
    status_filter = request.GET.get("status")
    if status_filter:
        quests = quests.filter(status=status_filter)
    
    quest_list = [_serialize_quest(quest) for quest in quests]
    
    return JsonResponse({
        "quests": quest_list,
        "count": len(quest_list),
    })


@csrf_exempt
@require_http_methods(["PATCH"])
def update_quest_progress(request, quest_id: str):
    """Update quest progress."""
    try:
        quest = UserQuest.objects.get(id=quest_id)
    except UserQuest.DoesNotExist:
        return JsonResponse({"error": "Quest not found"}, status=404)
    
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    
    # Update status
    if "status" in body:
        status = body["status"]
        valid_statuses = {choice[0] for choice in UserQuest.QUEST_STATUS}
        if status not in valid_statuses:
            return JsonResponse({"error": "Invalid status", "valid_statuses": sorted(valid_statuses)}, status=400)
        if status == "completed":
            return JsonResponse({"error": "Use the quest completion endpoint to complete a quest"}, status=400)

        quest.status = status

        if status == "in_progress" and not quest.started_at:
            quest.started_at = datetime.now()
    
    # Update objectives progress (validate dict/list structure)
    if "objectives_progress" in body:
        progress = body["objectives_progress"]
        if not isinstance(progress, (dict, list)):
            return JsonResponse({"error": "objectives_progress must be an object or list"}, status=400)
        quest.objectives_progress = progress

    quest.save()

    return JsonResponse({"quest": _serialize_quest(quest)})


def _are_quest_objectives_completed(quest: UserQuest) -> bool:
    """Verify required quest objectives are satisfied before awarding quest XP."""
    template_objectives = quest.quest_template.objectives if isinstance(quest.quest_template.objectives, list) else []
    if not template_objectives:
        return True

    progress = quest.objectives_progress
    if isinstance(progress, dict):
        if progress.get("completed") is True:
            return True
        if len(progress) >= len(template_objectives):
            return all(
                bool(val.get("completed")) if isinstance(val, dict) else bool(val)
                for val in progress.values()
            )
        return False
    if isinstance(progress, list):
        return len(progress) >= len(template_objectives) and all(
            bool(item.get("completed")) if isinstance(item, dict) else bool(item)
            for item in progress
        )
    return False


@csrf_exempt
@require_http_methods(["POST"])
def complete_quest(request, quest_id: str):
    """Complete a quest atomically after verifying ownership and objective completion."""
    try:
        body = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        body = {}

    with transaction.atomic():
        try:
            quest = UserQuest.objects.select_for_update().select_related("quest_template", "user").get(id=quest_id)
        except UserQuest.DoesNotExist:
            return JsonResponse({"error": "Quest not found"}, status=404)

        if quest.user_id != request.user.pk and not AuthorizationManager.has_role(request.user, "admin", request):
            return JsonResponse({"error": "Forbidden"}, status=403)

        if quest.status == "completed":
            return JsonResponse({"error": "Quest already completed"}, status=400)

        if not _are_quest_objectives_completed(quest):
            return JsonResponse(
                {"error": "Quest objectives are not yet completed"},
                status=400,
            )

        # Mark quest as completed
        quest.status = "completed"
        quest.completed_at = datetime.now()
        quest.xp_earned = quest.quest_template.xp_reward
        quest.contribution_points_earned = quest.quest_template.contribution_points
        quest.save()

        # Create completion record
        rating = body.get("rating")
        if rating is not None:
            rating = InputSanitizer.sanitize_integer(rating, min_val=1, max_val=5)

        completion = QuestCompletion.objects.create(
            user=quest.user,
            quest=quest,
            quest_template=quest.quest_template,
            xp_awarded=quest.quest_template.xp_reward,
            contribution_points_awarded=quest.quest_template.contribution_points,
            special_rewards_earned=quest.quest_template.special_rewards,
            objectives_completed=quest.objectives_progress,
            user_reflection=InputSanitizer.sanitize_string(body.get("reflection", ""), max_length=2000),
            user_rating=rating,
        )

        # Update quest streak
        streak, _ = QuestStreak.objects.select_for_update().get_or_create(
            user=quest.user,
            streak_type="daily",
            defaults={"current_streak": 0, "longest_streak": 0},
        )
        streak.current_streak += 1
        streak.total_completions += 1
        streak.last_completion_date = datetime.now().date()
        if streak.current_streak > streak.longest_streak:
            streak.longest_streak = streak.current_streak
        streak.save()

        # Update kingdom stats
        kingdom = _get_kingdom()
        kingdom.total_quests_completed += 1
        kingdom.save(update_fields=["total_quests_completed"])

        # Create memory if it's a significant quest
        if quest.quest_template.difficulty in ["epic", "legendary"]:
            LivingMemory.objects.create(
                user=quest.user,
                memory_type="first_quest",
                title=f"Completed {quest.quest_template.get_difficulty_display()} Quest",
                description=f"Completed quest: {quest.custom_title or quest.quest_template.name}",
                context_data={
                    "quest_id": str(quest.id),
                    "difficulty": quest.quest_template.difficulty,
                    "xp_earned": quest.xp_earned,
                },
                occurred_at=datetime.now(),
            )
    
    logger.info(f"User {quest.user.username} completed quest: {quest.custom_title or quest.quest_template.name}")
    
    return JsonResponse({
        "completion": {
            "id": str(completion.id),
            "xp_awarded": completion.xp_awarded,
            "contribution_points_awarded": completion.contribution_points_awarded,
            "special_rewards": completion.special_rewards_earned,
        },
        "streak": {
            "current_streak": streak.current_streak,
            "longest_streak": streak.longest_streak,
        },
        "quest": _serialize_quest(quest),
    })


# ── Living Experience Dashboard API ─────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def living_dashboard(request, user_id: str):
    """
    The main Living Experience Dashboard API.
    Returns everything a member needs to see about their living world.
    """
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    
    user_context = _get_user_context(user)
    kingdom = _get_kingdom()
    
    # 1. Daily Purpose
    daily_purpose = _generate_daily_purpose(user, user_context, kingdom)
    
    # 2. Cassie Memories
    cassie_memories = _get_cassie_memories(user)
    
    # 3. Relationship Updates
    relationship_updates = _get_relationship_updates(user)
    
    # 4. Kingdom/World Changes
    kingdom_changes = _get_kingdom_changes(kingdom, user_context)
    
    # 5. Recommendations
    recommendations = _generate_recommendations(user, user_context, kingdom)
    
    # 6. Return Summary
    summary = _generate_summary(user, user_context, kingdom)
    
    dashboard = {
        "daily_purpose": daily_purpose,
        "cassie_memories": cassie_memories,
        "relationship_updates": relationship_updates,
        "kingdom_changes": kingdom_changes,
        "recommendations": recommendations,
        "summary": summary,
        "generated_at": datetime.now().isoformat(),
    }
    
    return JsonResponse({"dashboard": dashboard})


def _generate_daily_purpose(user: User, context: dict, kingdom: Kingdom) -> dict:
    """Generate a daily purpose message for the user."""
    # Check if user has active quests
    try:
        active_quests = UserQuest.objects.filter(
            user=user,
            status__in=["available", "active", "in_progress"]
        )
        has_active_quests = active_quests.exists()
    except Exception:
        has_active_quests = False
    
    # Check mood
    mood = context.get("current_mood", "good")
    
    # Generate purpose based on context
    if context.get("needs_break"):
        purpose = "Today is about gentle rest and reflection. You've been working hard, and that's valuable."
        action = "Take a moment to breathe, journal, or simply be present with yourself."
    elif not has_active_quests:
        purpose = "A fresh day in the kingdom awaits. Your unique gifts are needed here."
        action = "Explore the kingdom, connect with a friend, or discover something new."
    elif mood in ["low", "struggling"]:
        purpose = "Even on difficult days, small steps matter. Your presence in the kingdom matters."
        action = "Consider a gentle quest or reach out to someone who cares about you."
    else:
        purpose = f"Continue your journey as a {context.get('path_type', 'member')}. The kingdom grows because of you."
        action = "Focus on your active quests, help a friend, or contribute to the community."
    
    return {
        "message": purpose,
        "suggested_action": action,
        "mood_aware": mood,
        "has_active_quests": has_active_quests,
    }


def _get_cassie_memories(user: User) -> list[dict]:
    """Get recent Cassie memories for the user."""
    try:
        memories = LivingMemory.objects.filter(user=user).order_by("-occurred_at")[:10]
        return [
            {
                "id": str(memory.id),
                "type": memory.memory_type,
                "type_display": memory.get_memory_type_display(),
                "title": memory.title,
                "description": memory.description,
                "occurred_at": memory.occurred_at.isoformat(),
                "celebrated": memory.celebrated,
            }
            for memory in memories
        ]
    except Exception as e:
        logger.warning(f"Error loading memories for user {user.id}: {e}")
        return []


def _get_relationship_updates(user: User) -> dict:
    """Get recent relationship updates for the user."""
    try:
        # Get active relationships
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        ).order_by("-last_interaction")[:10]
        
        relationship_list = []
        for rel in relationships:
            other_user = rel.user_b if rel.user_a == user else rel.user_a
            relationship_list.append({
                "id": str(rel.id),
                "other_user_id": other_user.id,
                "other_username": other_user.username,
                "relationship_type": rel.relationship_type,
                "trust_level": rel.trust_level,
                "trust_score": rel.trust_score,
                "last_interaction": rel.last_interaction.isoformat() if rel.last_interaction else None,
                "total_interactions": rel.total_interactions,
            })
        
        # Get recent milestones
        recent_milestones = RelationshipMilestone.objects.filter(
            relationship__in=relationships
        ).order_by("-occurred_at")[:5]
        
        milestone_list = [
            {
                "id": str(milestone.id),
                "relationship_id": str(milestone.relationship.id),
                "type": milestone.milestone_type,
                "title": milestone.title,
                "description": milestone.description,
                "occurred_at": milestone.occurred_at.isoformat(),
            }
            for milestone in recent_milestones
        ]
        
        return {
            "relationships": relationship_list,
            "recent_milestones": milestone_list,
            "total_relationships": len(relationship_list),
        }
    except Exception as e:
        logger.warning(f"Error loading relationships for user {user.id}: {e}")
        return {"relationships": [], "recent_milestones": [], "total_relationships": 0}


def _get_kingdom_changes(kingdom: Kingdom, user_context: dict) -> dict:
    """Get recent kingdom and world changes."""
    try:
        # Active world events
        active_events = WorldEvent.objects.filter(
            kingdom=kingdom,
            status__in=["upcoming", "active", "ongoing"]
        ).order_by("-created_at")[:5]
        
        events_list = [
            {
                "id": str(event.id),
                "type": event.event_type,
                "title": event.title,
                "description": event.description,
                "status": event.status,
                "completion_percentage": event.completion_percentage,
                "started_at": event.started_at.isoformat() if event.started_at else None,
            }
            for event in active_events
        ]
        
        # Recent world states
        recent_states = WorldState.objects.filter(
            kingdom=kingdom
        ).order_by("-started_at")[:5]
        
        states_list = [
            {
                "id": str(state.id),
                "type": state.state_type,
                "title": state.title,
                "description": state.description,
                "location": state.location,
                "started_at": state.started_at.isoformat(),
                "is_permanent": state.is_permanent,
            }
            for state in recent_states
        ]
        
        # Current season
        current_season = kingdom.current_season
        
        return {
            "current_season": current_season,
            "season_progress": kingdom.season_progress,
            "world_mood": kingdom.world_mood,
            "world_energy": kingdom.world_energy,
            "active_events": events_list,
            "recent_world_states": states_list,
            "day_count": kingdom.day_count,
            "year_count": kingdom.year_count,
        }
    except Exception as e:
        logger.warning(f"Error loading kingdom changes: {e}")
        return {}


def _generate_recommendations(user: User, context: dict, kingdom: Kingdom) -> list[dict]:
    """Generate personalized recommendations for the user."""
    recommendations = []
    
    # 1. Quest recommendation
    try:
        active_quests = UserQuest.objects.filter(
            user=user,
            status__in=["available", "active", "in_progress"]
        )
        if active_quests.count() < 3:
            recommendations.append({
                "type": "quest",
                "priority": "high",
                "title": "New Quest Available",
                "description": "The kingdom has a new quest for you. Accept it to continue your journey.",
                "action": "view_quests",
            })
    except Exception:
        pass
    
    # 2. Friendship recommendation
    if context.get("friend_count", 0) < 3:
        recommendations.append({
            "type": "social",
            "priority": "medium",
            "title": "Build Connections",
            "description": "The kingdom is more vibrant with friends. Consider connecting with fellow members.",
            "action": "explore_community",
        })
    
    # 3. Guild recommendation
    if context.get("guild_count", 0) == 0:
        recommendations.append({
            "type": "guild",
            "priority": "medium",
            "title": "Join a Guild",
            "description": "Guilds are communities of shared purpose. Find one that resonates with you.",
            "action": "browse_guilds",
        })
    
    # 4. Discovery recommendation
    if len(context.get("discoveries_made", [])) < 3:
        recommendations.append({
            "type": "exploration",
            "priority": "low",
            "title": "Explore the Kingdom",
            "description": "Hidden discoveries await those who explore. Venture forth and see what you find.",
            "action": "explore",
        })
    
    # 5. World event recommendation
    if context.get("active_world_events"):
        recommendations.append({
            "type": "world_event",
            "priority": "high",
            "title": "Kingdom Event Active",
            "description": f"A {context['active_world_events'][0]['type']} is underway. Participate to shape the kingdom's future.",
            "action": "view_events",
        })
    
    # 6. Reflection recommendation
    try:
        last_reflection = MoodCheck.objects.filter(user=user).first()
        if not last_reflection or (datetime.now() - last_reflection.checked_at).days > 7:
            recommendations.append({
                "type": "wellbeing",
                "priority": "medium",
                "title": "Time for Reflection",
                "description": "How are you feeling? A quick check-in helps Cassie support you better.",
                "action": "mood_checkin",
            })
    except Exception:
        pass
    
    return recommendations


def _generate_summary(user: User, context: dict, kingdom: Kingdom) -> dict:
    """Generate a summary of the user's current state."""
    try:
        # Quest stats
        total_quests = UserQuest.objects.filter(user=user).count()
        completed_quests = UserQuest.objects.filter(user=user, status="completed").count()
        
        # Relationship stats
        relationship_count = context.get("friend_count", 0)
        
        # Guild stats
        guild_count = context.get("guild_count", 0)
        
        # Discovery stats
        discovery_count = len(context.get("discoveries_made", []))
        
        return {
            "username": user.username,
            "path_type": context.get("path_type", "wanderer"),
            "strengths": context.get("strengths", [])[:3],
            "total_quests": total_quests,
            "completed_quests": completed_quests,
            "completion_rate": round((completed_quests / total_quests * 100) if total_quests > 0 else 0, 1),
            "relationships": relationship_count,
            "close_friends": context.get("close_friends", 0),
            "guilds": guild_count,
            "discoveries": discovery_count,
            "current_mood": context.get("current_mood", "good"),
            "kingdom_day": kingdom.day_count,
            "kingdom_year": kingdom.year_count,
        }
    except Exception as e:
        logger.warning(f"Error generating summary for user {user.id}: {e}")
        return {"username": user.username}


# ── Offline Evolution System ────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST"])
@AuthorizationManager.require_role("admin")
@AuthorizationManager.require_admin_mfa
def evolve_kingdom(request):
    """
    Evolve the kingdom while members are offline.
    This endpoint triggers kingdom evolution (seasons, events, guilds, etc.).
    In production, this would be called by a scheduled job (Celery, cron, etc.).
    """
    kingdom = _get_kingdom()
    
    evolution_log = {
        "timestamp": datetime.now().isoformat(),
        "changes": [],
    }
    
    # 1. Evolve seasons
    try:
        season_change = _evolve_seasons(kingdom)
        if season_change:
            evolution_log["changes"].append(season_change)
    except Exception as e:
        logger.error(f"Error evolving seasons: {e}")
    
    # 2. Evolve world events
    try:
        event_changes = _evolve_world_events(kingdom)
        evolution_log["changes"].extend(event_changes)
    except Exception as e:
        logger.error(f"Error evolving world events: {e}")
    
    # 3. Evolve guilds
    try:
        guild_changes = _evolve_guilds()
        evolution_log["changes"].extend(guild_changes)
    except Exception as e:
        logger.error(f"Error evolving guilds: {e}")
    
    # 4. Evolve relationships
    try:
        relationship_changes = _evolve_relationships()
        evolution_log["changes"].extend(relationship_changes)
    except Exception as e:
        logger.error(f"Error evolving relationships: {e}")
    
    # 5. Evolve discoveries
    try:
        discovery_changes = _evolve_discoveries()
        evolution_log["changes"].extend(discovery_changes)
    except Exception as e:
        logger.error(f"Error evolving discoveries: {e}")
    
    # 6. Evolve quests (expire old ones, generate new templates)
    try:
        quest_changes = _evolve_quests()
        evolution_log["changes"].extend(quest_changes)
    except Exception as e:
        logger.error(f"Error evolving quests: {e}")
    
    logger.info(f"Kingdom evolution completed: {len(evolution_log['changes'])} changes")
    
    return JsonResponse({
        "evolution": evolution_log,
        "changes_count": len(evolution_log["changes"]),
    })


def _evolve_seasons(kingdom: Kingdom) -> dict | None:
    """Evolve kingdom seasons."""
    # Increment day count
    kingdom.day_count += 1
    
    # Check if season should change (every 90 days)
    if kingdom.day_count % 90 == 0:
        seasons = ["spring", "summer", "autumn", "winter"]
        current_index = seasons.index(kingdom.current_season)
        next_index = (current_index + 1) % len(seasons)
        old_season = kingdom.current_season
        kingdom.current_season = seasons[next_index]
        
        # Increment year if winter
        if kingdom.current_season == "spring":
            kingdom.year_count += 1
        
        kingdom.season_progress = 0
        
        # Create world state for season change
        WorldState.objects.create(
            kingdom=kingdom,
            state_type="weather",
            title=f"Season Changed: {old_season.title()} to {kingdom.current_season.title()}",
            description=f"The kingdom has entered {kingdom.current_season}. New adventures await!",
            started_at=datetime.now(),
            is_permanent=False,
            impact_score=10,
        )
        
        return {
            "type": "season_change",
            "from": old_season,
            "to": kingdom.current_season,
            "year": kingdom.year_count,
        }
    else:
        # Increment season progress
        kingdom.season_progress = min(100, kingdom.season_progress + 1)
    
    kingdom.save()
    return None


def _evolve_world_events(kingdom: Kingdom) -> list[dict]:
    """Evolve world events."""
    changes = []
    
    # Check for completed events
    active_events = WorldEvent.objects.filter(kingdom=kingdom, status="ongoing")
    for event in active_events:
        if event.deadline and datetime.now() >= event.deadline:
            if event.completion_percentage >= 100:
                event.status = "completed"
                event.ended_at = datetime.now()
                event.save()
                changes.append({
                    "type": "event_completed",
                    "event_id": str(event.id),
                    "event_title": event.title,
                })
            else:
                event.status = "completed"
                event.ended_at = datetime.now()
                event.save()
                changes.append({
                    "type": "event_failed",
                    "event_id": str(event.id),
                    "event_title": event.title,
                })
    
    # Randomly activate upcoming events (10% chance)
    upcoming_events = WorldEvent.objects.filter(kingdom=kingdom, status="upcoming")
    for event in upcoming_events:
        if random.random() < 0.1:  # 10% chance
            event.status = "active"
            event.started_at = datetime.now()
            event.save()
            changes.append({
                "type": "event_activated",
                "event_id": str(event.id),
                "event_title": event.title,
            })
    
    return changes


def _evolve_guilds() -> list[dict]:
    """Evolve guilds."""
    changes = []
    
    # Update guild activity
    inactive_guilds = Guild.objects.filter(last_active__lt=datetime.now() - timedelta(days=30))
    for guild in inactive_guilds[:5]:  # Process 5 at a time
        guild.status = "forming" if guild.status == "active" else guild.status
        guild.save()
        changes.append({
            "type": "guild_inactive",
            "guild_id": str(guild.id),
            "guild_name": guild.name,
        })
    
    return changes


def _evolve_relationships() -> list[dict]:
    """Evolve relationships."""
    changes = []
    
    # Decay inactive relationships slightly
    inactive_relationships = Relationship.objects.filter(
        last_interaction__lt=datetime.now() - timedelta(days=60),
        trust_score__gt=0
    )
    
    for rel in inactive_relationships[:10]:  # Process 10 at a time
        rel.trust_score = max(0, rel.trust_score - 1)
        rel.save()
        changes.append({
            "type": "relationship_decay",
            "relationship_id": str(rel.id),
            "new_trust_score": rel.trust_score,
        })
    
    return changes


def _evolve_discoveries() -> list[dict]:
    """Evolve discoveries."""
    changes = []
    
    # Randomly reveal hidden discoveries (5% chance for undiscovered ones)
    undiscovered = HiddenDiscovery.objects.filter(is_hidden=True)
    for discovery in undiscovered:
        if random.random() < 0.05:  # 5% chance
            discovery.is_hidden = False
            discovery.save()
            changes.append({
                "type": "discovery_revealed",
                "discovery_id": str(discovery.id),
                "discovery_name": discovery.name,
            })
    
    return changes


def _evolve_quests() -> list[dict]:
    """Evolve quests."""
    changes = []
    
    # Expire old quests
    expired_quests = UserQuest.objects.filter(
        expires_at__lt=datetime.now(),
        status__in=["available", "active", "in_progress"]
    )
    
    for quest in expired_quests:
        quest.status = "expired"
        quest.save()
        changes.append({
            "type": "quest_expired",
            "quest_id": str(quest.id),
            "user_id": quest.user.id,
        })
    
    return changes


# ── Scheduled Jobs Configuration ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def evolution_status(request):
    """Get the status of the evolution system."""
    return JsonResponse({
        "status": "active",
        "last_evolution": datetime.now().isoformat(),
        "next_evolution": (datetime.now() + timedelta(hours=1)).isoformat(),
        "evolution_frequency": "hourly",
        "features": {
            "season_evolution": True,
            "world_event_evolution": True,
            "guild_evolution": True,
            "relationship_evolution": True,
            "discovery_evolution": True,
            "quest_evolution": True,
        }
    })

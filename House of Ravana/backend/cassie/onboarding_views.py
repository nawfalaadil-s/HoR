"""
API endpoints for First Arrival Onboarding System.
Guides new members through discovering strengths, choosing a path, 
completing their first quest, and meeting compatible companions.
"""

import json
import logging
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db.models import Q

from .auth import AuthorizationManager, InputSanitizer
from .models import (
    OnboardingJourney,
    StrengthDiscovery,
    PathChoice,
    CompanionMatch,
    Relationship,
    TrustLevel,
    SharedQuest,
    RelationshipMilestone,
    Memory,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


# ── Helper Functions ───────────────────────────────────────────────────────────

def _get_user(user_id: str) -> User | None:
    """Get user by ID."""
    return resolve_user_identifier(user_id)


def _require_relationship_member(request, relationship_id: str):
    """Fetch a Relationship and verify the authenticated caller is user_a, user_b, or admin."""
    try:
        relationship = Relationship.objects.get(id=relationship_id)
    except (Relationship.DoesNotExist, ValueError, TypeError):
        return None, JsonResponse({"error": "Relationship not found"}, status=404)

    if (
        request.user.pk not in (relationship.user_a_id, relationship.user_b_id)
        and not AuthorizationManager.has_role(request.user, "admin", request)
    ):
        logger.warning(
            "Blocked unauthorized relationship access: user %s -> relationship %s",
            request.user.pk,
            relationship_id,
        )
        return None, JsonResponse({"error": "Forbidden"}, status=403)

    return relationship, None


def _clamp_int(value, min_val: int, max_val: int, default: int) -> int:
    parsed = InputSanitizer.sanitize_integer(value, min_val=min_val, max_val=max_val)
    return parsed if parsed is not None else default


def _serialize_onboarding_journey(journey: OnboardingJourney) -> dict:
    """Serialize an OnboardingJourney instance to dict."""
    return {
        "id": str(journey.id),
        "user_id": journey.user.id,
        "username": journey.user.username,
        "current_stage": journey.current_stage,
        "stages_completed": journey.stages_completed,
        "discovered_strengths": journey.discovered_strengths,
        "personality_insights": journey.personality_insights,
        "interest_areas": journey.interest_areas,
        "chosen_path": journey.chosen_path,
        "path_reasoning": journey.path_reasoning,
        "first_quest_assigned_id": str(journey.first_quest_assigned.id) if journey.first_quest_assigned else None,
        "first_quest_completed": journey.first_quest_completed,
        "first_quest_reflection": journey.first_quest_reflection,
        "matched_companions": journey.matched_companions,
        "companion_connections": journey.companion_connections,
        "started_at": journey.started_at.isoformat(),
        "completed_at": journey.completed_at.isoformat() if journey.completed_at else None,
        "time_to_complete_minutes": journey.time_to_complete_minutes,
        "cassie_guidance_received": journey.cassie_guidance_received,
        "breakthrough_moments": journey.breakthrough_moments,
        "created_at": journey.created_at.isoformat(),
        "updated_at": journey.updated_at.isoformat(),
    }


def _serialize_strength_discovery(strength: StrengthDiscovery) -> dict:
    """Serialize a StrengthDiscovery instance to dict."""
    return {
        "id": str(strength.id),
        "strength_category": strength.strength_category,
        "strength_category_display": strength.get_strength_category_display(),
        "strength_score": strength.strength_score,
        "evidence": strength.evidence,
        "cassie_insight": strength.cassie_insight,
        "assessment_type": strength.assessment_type,
        "assessment_data": strength.assessment_data,
        "discovered_at": strength.discovered_at.isoformat(),
    }


def _serialize_path_choice(path: PathChoice) -> dict:
    """Serialize a PathChoice instance to dict."""
    return {
        "id": str(path.id),
        "path_type": path.path_type,
        "path_type_display": path.get_path_type_display(),
        "reasoning": path.reasoning,
        "personal_goals": path.personal_goals,
        "path_attributes": path.path_attributes,
        "cassie_recommendation": path.cassie_recommendation,
        "council_approval": path.council_approval,
        "original_path": path.original_path,
        "path_changes": path.path_changes,
        "chosen_at": path.chosen_at.isoformat(),
        "updated_at": path.updated_at.isoformat(),
    }


def _serialize_companion_match(match: CompanionMatch) -> dict:
    """Serialize a CompanionMatch instance to dict."""
    return {
        "id": str(match.id),
        "user_a_id": match.user_a.id,
        "user_a_username": match.user_a.username,
        "user_b_id": match.user_b.id,
        "user_b_username": match.user_b.username,
        "compatibility_score": match.compatibility_score,
        "match_reasons": match.match_reasons,
        "shared_interests": match.shared_interests,
        "complementary_strengths": match.complementary_strengths,
        "status": match.status,
        "suggested_by": match.suggested_by,
        "introduction_message": match.introduction_message,
        "introduced_at": match.introduced_at.isoformat() if match.introduced_at else None,
        "connection_established": match.connection_established,
        "created_at": match.created_at.isoformat(),
        "updated_at": match.updated_at.isoformat(),
    }


# ── Onboarding Journey Endpoints ──────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def onboarding_journey(request):
    """Get or create an onboarding journey for a user."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        # Get or create onboarding journey
        journey, created = OnboardingJourney.objects.get_or_create(user=user)
        data = _serialize_onboarding_journey(journey)

        return JsonResponse({"onboarding_journey": data, "created": created})

    # POST - Create or update onboarding journey
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    current_stage = body.get("current_stage")
    stages_completed = body.get("stages_completed", [])
    discovered_strengths = body.get("discovered_strengths", [])
    personality_insights = body.get("personality_insights", {})
    interest_areas = body.get("interest_areas", [])
    chosen_path = body.get("chosen_path")
    path_reasoning = body.get("path_reasoning")
    first_quest_completed = body.get("first_quest_completed", False)
    first_quest_reflection = body.get("first_quest_reflection")
    matched_companions = body.get("matched_companions", [])
    companion_connections = body.get("companion_connections", [])

    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get or create journey
    journey, created = OnboardingJourney.objects.get_or_create(user=user)

    # Update fields
    if current_stage:
        journey.current_stage = current_stage
    if stages_completed:
        journey.stages_completed = stages_completed
    if discovered_strengths:
        journey.discovered_strengths = discovered_strengths
    if personality_insights:
        journey.personality_insights = personality_insights
    if interest_areas:
        journey.interest_areas = interest_areas
    if chosen_path:
        journey.chosen_path = chosen_path
    if path_reasoning:
        journey.path_reasoning = path_reasoning
    if first_quest_completed:
        journey.first_quest_completed = first_quest_completed
    if first_quest_reflection:
        journey.first_quest_reflection = first_quest_reflection
    if matched_companions:
        journey.matched_companions = matched_companions
    if companion_connections:
        journey.companion_connections = companion_connections

    # Check if onboarding is complete
    if current_stage == "completed":
        journey.completed_at = datetime.now()
        journey.time_to_complete_minutes = int((journey.completed_at - journey.started_at).total_seconds() / 60)

    journey.save()

    logger.info(f"[onboarding] {'Created' if created else 'Updated'} journey for {user.username}: {current_stage}")

    return JsonResponse({"onboarding_journey": _serialize_onboarding_journey(journey)}, status=201 if created else 200)


@csrf_exempt
@require_http_methods(["PATCH"])
def onboarding_journey_detail(request, journey_id):
    """Update a specific onboarding journey."""
    try:
        journey = OnboardingJourney.objects.get(id=journey_id)
    except OnboardingJourney.DoesNotExist:
        return JsonResponse({"error": "Onboarding journey not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    # Update fields
    for field in ["current_stage", "stages_completed", "discovered_strengths", 
                  "personality_insights", "interest_areas", "chosen_path",
                  "path_reasoning", "first_quest_completed", "first_quest_reflection",
                  "matched_companions", "companion_connections"]:
        if field in body:
            setattr(journey, field, body[field])

    # Check if onboarding is complete
    if body.get("current_stage") == "completed":
        journey.completed_at = datetime.now()
        journey.time_to_complete_minutes = int((journey.completed_at - journey.started_at).total_seconds() / 60)

    journey.save()

    return JsonResponse({"onboarding_journey": _serialize_onboarding_journey(journey)})


# ── Strength Discovery Endpoints ───────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def strength_discoveries(request):
    """Get all strength discoveries for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        onboarding_journey_id = request.GET.get("onboarding_journey_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        strengths = StrengthDiscovery.objects.filter(user=user)

        if onboarding_journey_id:
            strengths = strengths.filter(onboarding_journey_id=onboarding_journey_id)

        data = [_serialize_strength_discovery(s) for s in strengths]

        return JsonResponse({"strength_discoveries": data, "count": len(data)})

    # POST - Create new strength discovery
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    onboarding_journey_id = body.get("onboarding_journey_id")
    strength_category = body.get("strength_category")
    strength_score = _clamp_int(body.get("strength_score", 0), 0, 100, 0)
    evidence = body.get("evidence")
    cassie_insight = body.get("cassie_insight")
    assessment_type = body.get("assessment_type")
    assessment_data = body.get("assessment_data", {})

    if not all([user_id, strength_category, evidence, assessment_type]):
        return JsonResponse(
            {"error": "user_id, strength_category, evidence, and assessment_type are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get onboarding journey and verify ownership
    onboarding_journey = None
    if onboarding_journey_id:
        try:
            onboarding_journey = OnboardingJourney.objects.get(id=onboarding_journey_id)
        except OnboardingJourney.DoesNotExist:
            return JsonResponse({"error": "Onboarding journey not found"}, status=404)
        if onboarding_journey.user_id != request.user.pk and not AuthorizationManager.has_role(request.user, "admin", request):
            return JsonResponse({"error": "Forbidden"}, status=403)

    defaults: dict = {
        "strength_score": strength_score,
        "evidence": evidence,
        "cassie_insight": cassie_insight,
        "assessment_type": assessment_type,
        "assessment_data": assessment_data,
    }

    # StrengthDiscovery.onboarding_journey is required (non-null FK in models).
    # If onboarding_journey_id is absent, do not pass onboarding_journey=None.
    if onboarding_journey is not None:
        defaults["onboarding_journey"] = onboarding_journey
    else:
        return JsonResponse({"error": "onboarding_journey_id is required"}, status=400)


    strength, created = StrengthDiscovery.objects.update_or_create(
        user=user,
        strength_category=strength_category,
        defaults=defaults,
    )

    logger.info(f"[strengths] {'Created' if created else 'Updated'} strength {strength_category} for {user.username}")

    return JsonResponse({"strength_discovery": _serialize_strength_discovery(strength)}, status=201 if created else 200)


# ── Path Choice Endpoints ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def path_choices(request):
    """Get or create a path choice for a user."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        try:
            path = user.path_choice
            data = _serialize_path_choice(path)
        except PathChoice.DoesNotExist:
            return JsonResponse({"path_choice": None})

        return JsonResponse({"path_choice": data})

    # POST - Create or update path choice
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    path_type = body.get("path_type")
    reasoning = body.get("reasoning")
    personal_goals = body.get("personal_goals", [])
    path_attributes = body.get("path_attributes", {})
    cassie_recommendation = body.get("cassie_recommendation")

    if not all([user_id, path_type, reasoning]):
        return JsonResponse({"error": "user_id, path_type, and reasoning are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Create or update path choice
    path, created = PathChoice.objects.update_or_create(
        user=user,
        defaults={
            "path_type": path_type,
            "reasoning": reasoning,
            "personal_goals": personal_goals,
            "path_attributes": path_attributes,
            "cassie_recommendation": cassie_recommendation,
        }
    )

    logger.info(f"[path_choice] {'Created' if created else 'Updated'} path {path_type} for {user.username}")

    return JsonResponse({"path_choice": _serialize_path_choice(path)}, status=201 if created else 200)


# ── Companion Matching Endpoints ───────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def companion_matches(request):
    """Get companion matches for a user or create a new match."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        status = request.GET.get("status")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        # Get matches where user is either user_a or user_b
        matches = CompanionMatch.objects.filter(
            Q(user_a=user) | Q(user_b=user)
        )

        if status:
            matches = matches.filter(status=status)

        matches = matches.order_by("-compatibility_score", "-created_at")
        data = [_serialize_companion_match(m) for m in matches]

        return JsonResponse({"companion_matches": data, "count": len(data)})

    # POST - Create new companion match
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_a_id = body.get("user_a_id")
    user_b_id = body.get("user_b_id")
    compatibility_score = _clamp_int(body.get("compatibility_score", 0), 0, 100, 0)
    match_reasons = body.get("match_reasons", [])
    shared_interests = body.get("shared_interests", [])
    complementary_strengths = body.get("complementary_strengths", [])
    introduction_message = body.get("introduction_message")

    if not all([user_a_id, user_b_id]):
        return JsonResponse({"error": "user_a_id and user_b_id are required"}, status=400)

    user_a = _get_user(user_a_id)
    user_b = _get_user(user_b_id)

    if not user_a or not user_b:
        return JsonResponse({"error": "User not found"}, status=404)

    if request.user.pk not in (user_a.pk, user_b.pk) and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Forbidden"}, status=403)

    if request.user.pk not in (user_a.pk, user_b.pk) and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Forbidden"}, status=403)

    # Check if match already exists
    existing = CompanionMatch.objects.filter(
        Q(user_a=user_a, user_b=user_b) | Q(user_a=user_b, user_b=user_a)
    ).first()

    if existing:
        return JsonResponse({"error": "Companion match already exists", "match": _serialize_companion_match(existing)}, status=400)

    # Create match
    match = CompanionMatch.objects.create(
        user_a=user_a,
        user_b=user_b,
        compatibility_score=compatibility_score,
        match_reasons=match_reasons,
        shared_interests=shared_interests,
        complementary_strengths=complementary_strengths,
        introduction_message=introduction_message,
    )

    logger.info(f"[companion_match] Created match: {user_a.username} & {user_b.username} - {compatibility_score}%")

    return JsonResponse({"companion_match": _serialize_companion_match(match)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
def companion_match_detail(request, match_id):
    """Update a companion match (e.g., change status)."""
    try:
        match = CompanionMatch.objects.get(id=match_id)
    except CompanionMatch.DoesNotExist:
        return JsonResponse({"error": "Companion match not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    # Update fields
    for field in ["status", "introduction_message", "connection_established"]:
        if field in body:
            setattr(match, field, body[field])

    # Set introduced_at if status changed to introduced
    if body.get("status") == "introduced" and not match.introduced_at:
        match.introduced_at = datetime.now()

    # Create relationship if connected
    if body.get("status") == "connected" and not match.relationship_formed:
        relationship = Relationship.objects.create(
            user_a=match.user_a,
            user_b=match.user_b,
            relationship_type="companion",
            how_they_met="Matched by Cassie during onboarding",
            meeting_context={"match_id": str(match.id), "compatibility_score": match.compatibility_score},
        )
        match.relationship_formed = relationship
        match.connection_established = True

    match.save()

    return JsonResponse({"companion_match": _serialize_companion_match(match)})


# ── Relationship Endpoints ─────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def relationships(request):
    """Get relationships for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        relationship_type = request.GET.get("relationship_type")
        trust_level = request.GET.get("trust_level")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        # Get relationships where user is either user_a or user_b
        relationships = Relationship.objects.filter(
            Q(user_a=user) | Q(user_b=user),
            is_active=True
        )

        if relationship_type:
            relationships = relationships.filter(relationship_type=relationship_type)

        if trust_level:
            relationships = relationships.filter(trust_level=trust_level)

        relationships = relationships.order_by("-trust_score", "-last_interaction")

        # Serialize with partner info
        data = []
        for rel in relationships:
            partner = rel.user_b if rel.user_a == user else rel.user_a
            data.append({
                "id": str(rel.id),
                "partner_id": partner.id,
                "partner_username": partner.username,
                "partner_display_name": partner.profile.display_name if hasattr(partner, 'profile') else partner.username,
                "partner_avatar_url": partner.profile.avatar_url if hasattr(partner, 'profile') else None,
                "relationship_type": rel.relationship_type,
                "trust_level": rel.trust_level,
                "trust_score": rel.trust_score,
                "total_interactions": rel.total_interactions,
                "times_helped_each_other": rel.times_helped_each_other,
                "collaborations_completed": rel.collaborations_completed,
                "last_interaction": rel.last_interaction.isoformat() if rel.last_interaction else None,
                "is_mutual": rel.is_mutual,
                "created_at": rel.created_at.isoformat(),
            })

        return JsonResponse({"relationships": data, "count": len(data)})

    # POST - Create new relationship
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_a_id = body.get("user_a_id")
    user_b_id = body.get("user_b_id")
    relationship_type = body.get("relationship_type", "friendship")
    how_they_met = body.get("how_they_met")
    meeting_context = body.get("meeting_context", {})

    if not all([user_a_id, user_b_id]):
        return JsonResponse({"error": "user_a_id and user_b_id are required"}, status=400)

    user_a = _get_user(user_a_id)
    user_b = _get_user(user_b_id)

    if not user_a or not user_b:
        return JsonResponse({"error": "User not found"}, status=404)

    if request.user.pk not in (user_a.pk, user_b.pk) and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Forbidden"}, status=403)

    # Check if relationship already exists
    existing = Relationship.objects.filter(
        Q(user_a=user_a, user_b=user_b) | Q(user_a=user_b, user_b=user_a)
    ).first()

    if existing:
        return JsonResponse({"error": "Relationship already exists"}, status=400)

    # Create relationship
    relationship = Relationship.objects.create(
        user_a=user_a,
        user_b=user_b,
        relationship_type=relationship_type,
        how_they_met=how_they_met,
        meeting_context=meeting_context,
    )

    logger.info(f"[relationships] Created relationship: {user_a.username} & {user_b.username}")

    return JsonResponse({"relationship": {
        "id": str(relationship.id),
        "user_a_id": relationship.user_a.id,
        "user_b_id": relationship.user_b.id,
        "relationship_type": relationship.relationship_type,
        "trust_level": relationship.trust_level,
        "trust_score": relationship.trust_score,
        "how_they_met": relationship.how_they_met,
        "is_active": relationship.is_active,
        "is_mutual": relationship.is_mutual,
        "created_at": relationship.created_at.isoformat(),
    }}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
def relationship_detail(request, relationship_id):
    """Update a relationship (only participants or admin)."""
    relationship, err = _require_relationship_member(request, relationship_id)
    if err is not None:
        return err

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    is_admin = AuthorizationManager.has_role(request.user, "admin", request)
    # Non-admin participants may toggle active/mutual state or record bounded interaction increments,
    # not fabricate arbitrary trust_score jumps.
    if "is_active" in body and isinstance(body["is_active"], bool):
        relationship.is_active = body["is_active"]
    if "is_mutual" in body and isinstance(body["is_mutual"], bool):
        relationship.is_mutual = body["is_mutual"]
    if body.get("increment_interaction"):
        relationship.total_interactions += 1
        relationship.last_interaction = datetime.now()
    if is_admin:
        for field in ["trust_score", "trust_level", "total_interactions",
                      "times_helped_each_other", "collaborations_completed",
                      "growth_support_score"]:
            if field in body:
                setattr(relationship, field, body[field])
        if "total_interactions" in body:
            relationship.last_interaction = datetime.now()

    relationship.save()

    return JsonResponse({
        "id": str(relationship.id),
        "trust_score": relationship.trust_score,
        "trust_level": relationship.trust_level,
        "total_interactions": relationship.total_interactions,
        "last_interaction": relationship.last_interaction.isoformat() if relationship.last_interaction else None,
    })


# ── Trust Level Endpoints ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def trust_levels(request):
    """Get or create trust levels for a relationship."""
    if request.method == "GET":
        relationship_id = request.GET.get("relationship_id")

        if not relationship_id:
            return JsonResponse({"error": "relationship_id is required"}, status=400)

        relationship, err = _require_relationship_member(request, relationship_id)
        if err is not None:
            return err

        try:
            trust_level = relationship.trust_levels
            data = {
                "id": str(trust_level.id),
                "relationship_id": str(relationship.id),
                "trust_score": trust_level.trust_score,
                "vulnerability_score": trust_level.vulnerability_score,
                "support_score": trust_level.support_score,
                "communication_score": trust_level.communication_score,
                "times_vulnerable": trust_level.times_vulnerable,
                "times_supported": trust_level.times_supported,
                "times_conflicted": trust_level.times_conflicted,
                "times_reconciled": trust_level.times_reconciled,
                "current_level": trust_level.current_level,
                "level_achieved_at": trust_level.level_achieved_at.isoformat(),
                "level_history": trust_level.level_history,
            }
        except TrustLevel.DoesNotExist:
            # Create default trust level
            trust_level = TrustLevel.objects.create(relationship=relationship)
            data = {
                "id": str(trust_level.id),
                "relationship_id": str(relationship.id),
                "trust_score": 0,
                "current_level": "acquaintance",
            }

        return JsonResponse({"trust_level": data})

    # POST - Create or update trust level
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    relationship_id = body.get("relationship_id")
    if not relationship_id:
        return JsonResponse({"error": "relationship_id is required"}, status=400)

    relationship, err = _require_relationship_member(request, relationship_id)
    if err is not None:
        return err

    trust_score = body.get("trust_score")
    vulnerability_score = body.get("vulnerability_score")
    support_score = body.get("support_score")
    communication_score = body.get("communication_score")

    # Get or create trust level
    trust_level, created = TrustLevel.objects.get_or_create(relationship=relationship)

    if vulnerability_score is not None:
        trust_level.vulnerability_score = _clamp_int(vulnerability_score, 0, 100, trust_level.vulnerability_score)
    if support_score is not None:
        trust_level.support_score = _clamp_int(support_score, 0, 100, trust_level.support_score)
    if communication_score is not None:
        trust_level.communication_score = _clamp_int(communication_score, 0, 100, trust_level.communication_score)

    # Bound non-admin trust_score delta to +10 per call, clamped 0..100
    if trust_score is not None:
        clamped_score = _clamp_int(trust_score, 0, 100, trust_level.trust_score)
        if not AuthorizationManager.has_role(request.user, "admin", request):
            clamped_score = min(clamped_score, trust_level.trust_score + 10)
        trust_level.trust_score = clamped_score

        new_level = "acquaintance"
        if clamped_score >= 96:
            new_level = "lifelong"
        elif clamped_score >= 81:
            new_level = "bonded"
        elif clamped_score >= 61:
            new_level = "trusted"
        elif clamped_score >= 41:
            new_level = "close_friend"
        elif clamped_score >= 21:
            new_level = "friend"

        if new_level != trust_level.current_level:
            if not trust_level.level_history:
                trust_level.level_history = []
            trust_level.level_history.append({
                "from": trust_level.current_level,
                "to": new_level,
                "score": clamped_score,
                "achieved_at": datetime.now().isoformat(),
            })
            trust_level.current_level = new_level
            trust_level.level_achieved_at = datetime.now()

    trust_level.save()

    return JsonResponse({"trust_level": {
        "id": str(trust_level.id),
        "relationship_id": str(relationship.id),
        "trust_score": trust_level.trust_score,
        "current_level": trust_level.current_level,
        "level_history": trust_level.level_history,
    }}, status=201 if created else 200)


# ── Shared Quest Endpoints ─────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def shared_quests(request):
    """Get shared quests for a relationship or create a new one."""
    if request.method == "GET":
        relationship_id = request.GET.get("relationship_id")

        if not relationship_id:
            return JsonResponse({"error": "relationship_id is required"}, status=400)

        relationship, err = _require_relationship_member(request, relationship_id)
        if err is not None:
            return err

        shared_quests_qs = relationship.quests_shared.all().order_by("-completed_at")
        data = []
        for sq in shared_quests_qs:
            data.append({
                "id": str(sq.id),
                "quest_id": str(sq.quest.id),
                "quest_title": sq.quest.custom_title or sq.quest.quest_template.name,
                "participants": sq.participants,
                "completed_at": sq.completed_at.isoformat(),
                "completion_reflection": sq.completion_reflection,
                "trust_gained": sq.trust_gained,
                "memory_created": sq.memory_created,
            })

        return JsonResponse({"shared_quests": data, "count": len(data)})

    # POST - Create new shared quest
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    relationship_id = body.get("relationship_id")
    quest_id = body.get("quest_id")
    participants = body.get("participants", [])
    completion_reflection = body.get("completion_reflection", {})
    trust_gained = _clamp_int(body.get("trust_gained", 0), 0, 15, 0)

    if not all([relationship_id, quest_id]):
        return JsonResponse({"error": "relationship_id and quest_id are required"}, status=400)

    relationship, err = _require_relationship_member(request, relationship_id)
    if err is not None:
        return err

    from .models import UserQuest
    try:
        quest = UserQuest.objects.get(id=quest_id)
    except UserQuest.DoesNotExist:
        return JsonResponse({"error": "Quest not found"}, status=404)

    if quest.user_id not in (relationship.user_a_id, relationship.user_b_id):
        return JsonResponse({"error": "Forbidden"}, status=403)

    shared_quest = SharedQuest.objects.create(
        relationship=relationship,
        quest=quest,
        participants=participants if isinstance(participants, list) else [],
        completed_at=datetime.now(),
        completion_reflection=completion_reflection if isinstance(completion_reflection, dict) else {},
        trust_gained=trust_gained,
    )

    # Update relationship stats
    relationship.total_interactions += len(shared_quest.participants) or 1
    relationship.last_interaction = datetime.now()
    relationship.save()

    logger.info(f"[shared_quest] Created shared quest for {relationship}")

    return JsonResponse({"shared_quest": {
        "id": str(shared_quest.id),
        "relationship_id": str(relationship.id),
        "quest_id": str(quest.id),
        "participants": shared_quest.participants,
        "completed_at": shared_quest.completed_at.isoformat(),
        "trust_gained": shared_quest.trust_gained,
    }}, status=201)


# ── Memory Endpoints ───────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def relationship_memories(request):
    """Get memories for a relationship or create a new one."""
    if request.method == "GET":
        relationship_id = request.GET.get("relationship_id")
        memory_type = request.GET.get("memory_type")

        if not relationship_id:
            return JsonResponse({"error": "relationship_id is required"}, status=400)

        relationship, err = _require_relationship_member(request, relationship_id)
        if err is not None:
            return err

        memories_qs = relationship.shared_memories.all()

        if memory_type:
            memories_qs = memories_qs.filter(memory_type=memory_type)

        memories_qs = memories_qs.order_by("-significance_score", "-occurred_at")
        data = []
        for memory in memories_qs:
            data.append({
                "id": str(memory.id),
                "memory_type": memory.memory_type,
                "memory_type_display": memory.get_memory_type_display(),
                "title": memory.title,
                "description": memory.description,
                "emotional_impact": memory.emotional_impact,
                "significance_score": memory.significance_score,
                "shared_by_both": memory.shared_by_both,
                "member_a_reflection": memory.member_a_reflection,
                "member_b_reflection": memory.member_b_reflection,
                "occurred_at": memory.occurred_at.isoformat(),
                "created_at": memory.created_at.isoformat(),
            })

        return JsonResponse({"memories": data, "count": len(data)})

    # POST - Create new memory
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    relationship_id = body.get("relationship_id")
    memory_type = body.get("memory_type")
    title = body.get("title")
    description = body.get("description")
    emotional_impact = body.get("emotional_impact")
    significance_score = _clamp_int(body.get("significance_score", 5), 1, 10, 5)
    context_data = body.get("context_data", {})

    if not all([relationship_id, memory_type, title, description, emotional_impact]):
        return JsonResponse({"error": "relationship_id, memory_type, title, description, and emotional_impact are required"}, status=400)

    relationship, err = _require_relationship_member(request, relationship_id)
    if err is not None:
        return err

    memory = Memory.objects.create(
        relationship=relationship,
        memory_type=memory_type,
        title=title,
        description=description,
        emotional_impact=emotional_impact,
        significance_score=significance_score,
        context_data=context_data if isinstance(context_data, dict) else {},
        occurred_at=datetime.now(),
    )

    logger.info(f"[memory] Created memory for {relationship}: {memory_type} - {title}")

    return JsonResponse({"memory": {
        "id": str(memory.id),
        "relationship_id": str(relationship.id),
        "memory_type": memory.memory_type,
        "title": memory.title,
        "description": memory.description,
        "emotional_impact": memory.emotional_impact,
        "significance_score": memory.significance_score,
        "occurred_at": memory.occurred_at.isoformat(),
    }}, status=201)


# ── Milestone Endpoints ────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def relationship_milestones(request):
    """Get milestones for a relationship or create a new one."""
    if request.method == "GET":
        relationship_id = request.GET.get("relationship_id")
        milestone_type = request.GET.get("milestone_type")

        if not relationship_id:
            return JsonResponse({"error": "relationship_id is required"}, status=400)

        relationship, err = _require_relationship_member(request, relationship_id)
        if err is not None:
            return err

        milestones_qs = relationship.relationship_milestones.all()

        if milestone_type:
            milestones_qs = milestones_qs.filter(milestone_type=milestone_type)

        milestones_qs = milestones_qs.order_by("-occurred_at")
        data = []
        for milestone in milestones_qs:
            data.append({
                "id": str(milestone.id),
                "milestone_type": milestone.milestone_type,
                "milestone_type_display": milestone.get_milestone_type_display(),
                "title": milestone.title,
                "description": milestone.description,
                "trust_gained": milestone.trust_gained,
                "memory_strength": milestone.memory_strength,
                "occurred_at": milestone.occurred_at.isoformat(),
                "created_at": milestone.created_at.isoformat(),
            })

        return JsonResponse({"milestones": data, "count": len(data)})

    # POST - Create new milestone
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    relationship_id = body.get("relationship_id")
    milestone_type = body.get("milestone_type")
    title = body.get("title")
    description = body.get("description")
    trust_gained = _clamp_int(body.get("trust_gained", 0), 0, 15, 0)
    memory_strength = _clamp_int(body.get("memory_strength", 5), 1, 10, 5)
    context_data = body.get("context_data", {})

    if not all([relationship_id, milestone_type, title, description]):
        return JsonResponse({"error": "relationship_id, milestone_type, title, and description are required"}, status=400)

    relationship, err = _require_relationship_member(request, relationship_id)
    if err is not None:
        return err

    milestone = RelationshipMilestone.objects.create(
        relationship=relationship,
        milestone_type=milestone_type,
        title=title,
        description=description,
        trust_gained=trust_gained,
        memory_strength=memory_strength,
        context_data=context_data if isinstance(context_data, dict) else {},
        occurred_at=datetime.now(),
    )

    # Update trust score safely
    relationship.trust_score = min(100, relationship.trust_score + trust_gained)
    relationship.save()

    logger.info(f"[milestone] Created milestone for {relationship}: {milestone_type} - {title}")

    return JsonResponse({"milestone": {
        "id": str(milestone.id),
        "relationship_id": str(relationship.id),
        "milestone_type": milestone.milestone_type,
        "title": milestone.title,
        "description": milestone.description,
        "trust_gained": milestone.trust_gained,
        "occurred_at": milestone.occurred_at.isoformat(),
    }}, status=201)

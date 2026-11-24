"""
API endpoints for Emotional Safety & Happiness Engine.
Handles mood tracking, burnout detection, loneliness signals, and support systems.
"""

import json
import logging
import uuid
from datetime import datetime, timedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db.models import Count, Q

from .auth import InputSanitizer

from .models import (
    MoodCheck,
    BurnoutIndicator,
    LonelinessSignal,
    SupportInteraction,
    HappinessMetric,
    WellbeingCheck,
    OverwhelmSignal,
    SupportResource,
    HappinessJourney,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


# ── Helper Functions ───────────────────────────────────────────────────────────

def _get_user(user_id: str) -> User | None:
    """Get user by ID."""
    return resolve_user_identifier(user_id)


def _serialize_mood_check(mood: MoodCheck) -> dict:
    """Serialize a MoodCheck instance to dict."""
    return {
        "id": str(mood.id),
        "mood_level": mood.mood_level,
        "mood_level_display": mood.get_mood_level_display(),
        "mood_score": mood.mood_score,
        "energy_level": mood.energy_level,
        "stress_level": mood.stress_level,
        "context": mood.context,
        "triggers": mood.triggers,
        "needs": mood.needs,
        "cassie_response": mood.cassie_response,
        "support_offered": mood.support_offered,
        "resources_shared": mood.resources_shared,
        "follow_up_needed": mood.follow_up_needed,
        "follow_up_completed": mood.follow_up_completed,
        "checked_at": mood.checked_at.isoformat(),
        "created_at": mood.created_at.isoformat(),
    }


def _serialize_burnout_indicator(burnout: BurnoutIndicator) -> dict:
    """Serialize a BurnoutIndicator instance to dict."""
    return {
        "id": str(burnout.id),
        "sign_type": burnout.sign_type,
        "sign_type_display": burnout.get_sign_type_display(),
        "severity": burnout.severity,
        "severity_display": burnout.get_severity_display(),
        "evidence": burnout.evidence,
        "patterns": burnout.patterns,
        "cassie_guidance": burnout.cassie_guidance,
        "suggestions": burnout.suggestions,
        "resources_shared": burnout.resources_shared,
        "is_resolved": burnout.is_resolved,
        "resolution_notes": burnout.resolution_notes,
        "detected_at": burnout.detected_at.isoformat(),
        "resolved_at": burnout.resolved_at.isoformat() if burnout.resolved_at else None,
        "created_at": burnout.created_at.isoformat(),
    }


def _serialize_loneliness_signal(signal: LonelinessSignal) -> dict:
    """Serialize a LonelinessSignal instance to dict."""
    return {
        "id": str(signal.id),
        "indicator_type": signal.indicator_type,
        "indicator_type_display": signal.get_indicator_type_display(),
        "confidence": signal.confidence,
        "evidence": signal.evidence,
        "social_metrics": signal.social_metrics,
        "cassie_response": signal.cassie_response,
        "connection_suggestions": signal.connection_suggestions,
        "community_suggestions": signal.community_suggestions,
        "support_accepted": signal.support_accepted,
        "connections_made": signal.connections_made,
        "is_resolved": signal.is_resolved,
        "detected_at": signal.detected_at.isoformat(),
        "resolved_at": signal.resolved_at.isoformat() if signal.resolved_at else None,
        "created_at": signal.created_at.isoformat(),
    }


def _serialize_support_interaction(interaction: SupportInteraction) -> dict:
    """Serialize a SupportInteraction instance to dict."""
    return {
        "id": str(interaction.id),
        "support_type": interaction.support_type,
        "support_type_display": interaction.get_support_type_display(),
        "message": interaction.message,
        "tone": interaction.tone,
        "tone_display": interaction.get_tone_display(),
        "triggered_by": interaction.triggered_by,
        "context_data": interaction.context_data,
        "member_response": interaction.member_response,
        "member_reaction": interaction.member_reaction,
        "interaction_quality": interaction.interaction_quality,
        "follow_up_scheduled": interaction.follow_up_scheduled,
        "follow_up_completed": interaction.follow_up_completed,
        "was_pressuring": interaction.was_pressuring,
        "member_felt_pressure": interaction.member_felt_pressure,
        "interacted_at": interaction.interacted_at.isoformat(),
        "created_at": interaction.created_at.isoformat(),
    }


def _serialize_happiness_metric(metric: HappinessMetric) -> dict:
    """Serialize a HappinessMetric instance to dict."""
    return {
        "id": str(metric.id),
        "indicator": metric.indicator,
        "indicator_display": metric.get_indicator_display(),
        "score": metric.score,
        "notes": metric.notes,
        "measured_via": metric.measured_via,
        "context_data": metric.context_data,
        "previous_score": metric.previous_score,
        "trend": metric.trend,
        "measured_at": metric.measured_at.isoformat(),
        "created_at": metric.created_at.isoformat(),
    }


def _serialize_wellbeing_check(check: WellbeingCheck) -> dict:
    """Serialize a WellbeingCheck instance to dict."""
    return {
        "id": str(check.id),
        "check_type": check.check_type,
        "check_type_display": check.get_check_type_display(),
        "overall_wellbeing": check.overall_wellbeing,
        "belonging_score": check.belonging_score,
        "happiness_score": check.happiness_score,
        "stress_score": check.stress_score,
        "what_going_well": check.what_going_well,
        "what_could_improve": check.what_could_improve,
        "support_needed": check.support_needed,
        "gratitude": check.gratitude,
        "cassie_insights": check.cassie_insights,
        "action_items": check.action_items,
        "resources_suggested": check.resources_suggested,
        "follow_up_date": check.follow_up_date.isoformat() if check.follow_up_date else None,
        "follow_up_completed": check.follow_up_completed,
        "checked_at": check.checked_at.isoformat(),
        "created_at": check.created_at.isoformat(),
    }


def _serialize_overwhelm_signal(signal: OverwhelmSignal) -> dict:
    """Serialize an OverwhelmSignal instance to dict."""
    return {
        "id": str(signal.id),
        "trigger_type": signal.trigger_type,
        "trigger_type_display": signal.get_trigger_type_display(),
        "severity": signal.severity,
        "severity_display": signal.get_severity_display(),
        "evidence": signal.evidence,
        "current_load": signal.current_load,
        "cassie_guidance": signal.cassie_guidance,
        "simplifications": signal.simplifications,
        "load_reduced": signal.load_reduced,
        "member_felt_supported": signal.member_felt_supported,
        "load_adjusted": signal.load_adjusted,
        "is_resolved": signal.is_resolved,
        "detected_at": signal.detected_at.isoformat(),
        "resolved_at": signal.resolved_at.isoformat() if signal.resolved_at else None,
        "created_at": signal.created_at.isoformat(),
    }


def _serialize_support_resource(resource: SupportResource) -> dict:
    """Serialize a SupportResource instance to dict."""
    return {
        "id": str(resource.id),
        "title": resource.title,
        "description": resource.description,
        "resource_type": resource.resource_type,
        "resource_type_display": resource.get_resource_type_display(),
        "content": resource.content,
        "steps": resource.steps,
        "estimated_time": resource.estimated_time,
        "for_mood": resource.for_mood,
        "for_situations": resource.for_situations,
        "for_needs": resource.for_needs,
        "times_used": resource.times_used,
        "is_active": resource.is_active,
        "created_at": resource.created_at.isoformat(),
    }


def _serialize_happiness_journey(journey: HappinessJourney) -> dict:
    """Serialize a HappinessJourney instance to dict."""
    return {
        "id": str(journey.id),
        "current_happiness_score": journey.current_happiness_score,
        "current_belonging_score": journey.current_belonging_score,
        "current_wellbeing_score": journey.current_wellbeing_score,
        "happiness_trend": journey.happiness_trend,
        "friendships_formed": journey.friendships_formed,
        "meaningful_interactions": journey.meaningful_interactions,
        "creations_shared": journey.creations_shared,
        "kindness_given": journey.kindness_given,
        "kindness_received": journey.kindness_received,
        "growth_moments": journey.growth_moments,
        "collaborations": journey.collaborations,
        "support_sessions": journey.support_sessions,
        "burnout_episodes": journey.burnout_episodes,
        "loneliness_episodes": journey.loneliness_episodes,
        "overwhelm_episodes": journey.overwhelm_episodes,
        "joined_at": journey.joined_at.isoformat(),
        "last_check_in": journey.last_check_in.isoformat() if journey.last_check_in else None,
        "total_days_active": journey.total_days_active,
        "created_at": journey.created_at.isoformat(),
        "updated_at": journey.updated_at.isoformat(),
    }


# ── Mood Check Endpoints ───────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def mood_checks(request):
    """Get mood checks for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        moods = MoodCheck.objects.filter(user=user)[offset:offset + limit]
        data = [_serialize_mood_check(m) for m in moods]

        return JsonResponse({"mood_checks": data, "count": len(data)})

    # POST - Create new mood check
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    mood_level = body.get("mood_level")
    mood_score = body.get("mood_score")
    energy_level = body.get("energy_level")
    stress_level = body.get("stress_level")
    context = body.get("context", {})
    triggers = body.get("triggers", [])
    needs = body.get("needs", [])

    if not all([user_id, mood_level, mood_score]):
        return JsonResponse({"error": "user_id, mood_level, and mood_score are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    mood = MoodCheck.objects.create(
        user=user,
        mood_level=mood_level,
        mood_score=mood_score,
        energy_level=energy_level,
        stress_level=stress_level,
        context=context,
        triggers=triggers,
        needs=needs,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.last_check_in = datetime.now()
    journey.total_days_active += 1
    journey.save()

    logger.info(f"[mood_checks] {user.username} checked in: {mood_level}")

    return JsonResponse({"mood_check": _serialize_mood_check(mood)}, status=201)


# ── Burnout Indicator Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def burnout_indicators(request):
    """Get burnout indicators for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        is_resolved = request.GET.get("is_resolved", "false").lower() == "true"

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        indicators = BurnoutIndicator.objects.filter(user=user, is_resolved=is_resolved)
        data = [_serialize_burnout_indicator(i) for i in indicators]

        return JsonResponse({"burnout_indicators": data, "count": len(data)})

    # POST - Create new burnout indicator
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    sign_type = body.get("sign_type")
    severity = body.get("severity", "mild")
    evidence = body.get("evidence", [])
    patterns = body.get("patterns", {})

    if not all([user_id, sign_type]):
        return JsonResponse({"error": "user_id and sign_type are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    indicator = BurnoutIndicator.objects.create(
        user=user,
        sign_type=sign_type,
        severity=severity,
        evidence=evidence,
        patterns=patterns,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.burnout_episodes += 1
    journey.save()

    logger.info(f"[burnout_indicators] Detected {sign_type} for {user.username}")

    return JsonResponse({"burnout_indicator": _serialize_burnout_indicator(indicator)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
def burnout_indicator_detail(request, indicator_id):
    """Update a burnout indicator."""
    try:
        indicator = BurnoutIndicator.objects.get(id=indicator_id)
    except BurnoutIndicator.DoesNotExist:
        return JsonResponse({"error": "Burnout indicator not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    for field in ["severity", "cassie_guidance", "suggestions", "resources_shared", "is_resolved", "resolution_notes"]:
        if field in body:
            setattr(indicator, field, body[field])

    if body.get("is_resolved") and not indicator.resolved_at:
        indicator.resolved_at = datetime.now()

    indicator.save()

    return JsonResponse({"burnout_indicator": _serialize_burnout_indicator(indicator)})


# ── Loneliness Signal Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def loneliness_signals(request):
    """Get loneliness signals for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        is_resolved = request.GET.get("is_resolved", "false").lower() == "true"

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        signals = LonelinessSignal.objects.filter(user=user, is_resolved=is_resolved)
        data = [_serialize_loneliness_signal(s) for s in signals]

        return JsonResponse({"loneliness_signals": data, "count": len(data)})

    # POST - Create new loneliness signal
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    indicator_type = body.get("indicator_type")
    confidence = body.get("confidence", 50)
    evidence = body.get("evidence", [])
    social_metrics = body.get("social_metrics", {})

    if not all([user_id, indicator_type]):
        return JsonResponse({"error": "user_id and indicator_type are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    signal = LonelinessSignal.objects.create(
        user=user,
        indicator_type=indicator_type,
        confidence=confidence,
        evidence=evidence,
        social_metrics=social_metrics,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.loneliness_episodes += 1
    journey.save()

    logger.info(f"[loneliness_signals] Detected {indicator_type} for {user.username}")

    return JsonResponse({"loneliness_signal": _serialize_loneliness_signal(signal)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
def loneliness_signal_detail(request, signal_id):
    """Update a loneliness signal."""
    try:
        signal = LonelinessSignal.objects.get(id=signal_id)
    except LonelinessSignal.DoesNotExist:
        return JsonResponse({"error": "Loneliness signal not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    for field in ["cassie_response", "connection_suggestions", "community_suggestions", "support_accepted", "connections_made", "is_resolved"]:
        if field in body:
            setattr(signal, field, body[field])

    if body.get("is_resolved") and not signal.resolved_at:
        signal.resolved_at = datetime.now()

    signal.save()

    return JsonResponse({"loneliness_signal": _serialize_loneliness_signal(signal)})


# ── Support Interaction Endpoints ──────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def support_interactions(request):
    """Get support interactions for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        support_type = request.GET.get("support_type")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        interactions = SupportInteraction.objects.filter(user=user)

        if support_type:
            interactions = interactions.filter(support_type=support_type)

        interactions = interactions[offset:offset + limit]
        data = [_serialize_support_interaction(i) for i in interactions]

        return JsonResponse({"support_interactions": data, "count": len(data)})

    # POST - Create new support interaction
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    support_type = body.get("support_type")
    message = body.get("message")
    tone = body.get("tone", "gentle")
    triggered_by = body.get("triggered_by")
    context_data = body.get("context_data", {})

    if not all([user_id, support_type, message, triggered_by]):
        return JsonResponse({"error": "user_id, support_type, message, and triggered_by are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    interaction = SupportInteraction.objects.create(
        user=user,
        support_type=support_type,
        message=message,
        tone=tone,
        triggered_by=triggered_by,
        context_data=context_data,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.support_sessions += 1
    journey.save()

    logger.info(f"[support_interactions] {support_type} for {user.username}")

    return JsonResponse({"support_interaction": _serialize_support_interaction(interaction)}, status=201)


# ── Happiness Metric Endpoints ─────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def happiness_metrics(request):
    """Get happiness metrics for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        indicator = request.GET.get("indicator")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        metrics = HappinessMetric.objects.filter(user=user)

        if indicator:
            metrics = metrics.filter(indicator=indicator)

        metrics = metrics[offset:offset + limit]
        data = [_serialize_happiness_metric(m) for m in metrics]

        return JsonResponse({"happiness_metrics": data, "count": len(data)})

    # POST - Create new happiness metric
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    indicator = body.get("indicator")
    score = body.get("score")
    notes = body.get("notes")
    measured_via = body.get("measured_via")
    context_data = body.get("context_data", {})

    if not all([user_id, indicator, score, measured_via]):
        return JsonResponse({"error": "user_id, indicator, score, and measured_via are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get previous score for trend
    previous = HappinessMetric.objects.filter(user=user, indicator=indicator).first()
    previous_score = previous.score if previous else None

    # Calculate trend
    trend = None
    if previous_score:
        if score > previous_score:
            trend = "improving"
        elif score < previous_score:
            trend = "declining"
        else:
            trend = "stable"

    metric = HappinessMetric.objects.create(
        user=user,
        indicator=indicator,
        score=score,
        notes=notes,
        measured_via=measured_via,
        context_data=context_data,
        previous_score=previous_score,
        trend=trend,
        measured_at=datetime.now(),
    )

    logger.info(f"[happiness_metrics] {user.username} - {indicator}: {score}/10")

    return JsonResponse({"happiness_metric": _serialize_happiness_metric(metric)}, status=201)


# ── Wellbeing Check Endpoints ──────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def wellbeing_checks(request):
    """Get wellbeing checks for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        check_type = request.GET.get("check_type")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        checks = WellbeingCheck.objects.filter(user=user)

        if check_type:
            checks = checks.filter(check_type=check_type)

        checks = checks[offset:offset + limit]
        data = [_serialize_wellbeing_check(c) for c in checks]

        return JsonResponse({"wellbeing_checks": data, "count": len(data)})

    # POST - Create new wellbeing check
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    check_type = body.get("check_type")
    overall_wellbeing = body.get("overall_wellbeing")
    belonging_score = body.get("belonging_score")
    happiness_score = body.get("happiness_score")
    stress_score = body.get("stress_score")
    what_going_well = body.get("what_going_well")
    what_could_improve = body.get("what_could_improve")
    support_needed = body.get("support_needed")
    gratitude = body.get("gratitude")

    if not all([user_id, check_type, overall_wellbeing, belonging_score, happiness_score, stress_score]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    check = WellbeingCheck.objects.create(
        user=user,
        check_type=check_type,
        overall_wellbeing=overall_wellbeing,
        belonging_score=belonging_score,
        happiness_score=happiness_score,
        stress_score=stress_score,
        what_going_well=what_going_well,
        what_could_improve=what_could_improve,
        support_needed=support_needed,
        gratitude=gratitude,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.current_happiness_score = happiness_score
    journey.current_belonging_score = belonging_score
    journey.current_wellbeing_score = overall_wellbeing
    journey.last_check_in = datetime.now()
    journey.save()

    logger.info(f"[wellbeing_checks] {user.username} - {check_type}: {overall_wellbeing}/10")

    return JsonResponse({"wellbeing_check": _serialize_wellbeing_check(check)}, status=201)


# ── Overwhelm Signal Endpoints ─────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def overwhelm_signals(request):
    """Get overwhelm signals for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        is_resolved = request.GET.get("is_resolved", "false").lower() == "true"

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        signals = OverwhelmSignal.objects.filter(user=user, is_resolved=is_resolved)
        data = [_serialize_overwhelm_signal(s) for s in signals]

        return JsonResponse({"overwhelm_signals": data, "count": len(data)})

    # POST - Create new overwhelm signal
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    trigger_type = body.get("trigger_type")
    severity = body.get("severity", "mild")
    evidence = body.get("evidence", [])
    current_load = body.get("current_load", {})

    if not all([user_id, trigger_type]):
        return JsonResponse({"error": "user_id and trigger_type are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    signal = OverwhelmSignal.objects.create(
        user=user,
        trigger_type=trigger_type,
        severity=severity,
        evidence=evidence,
        current_load=current_load,
    )

    # Update happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey.overwhelm_episodes += 1
    journey.save()

    logger.info(f"[overwhelm_signals] Detected {trigger_type} for {user.username}")

    return JsonResponse({"overwhelm_signal": _serialize_overwhelm_signal(signal)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
def overwhelm_signal_detail(request, signal_id):
    """Update an overwhelm signal."""
    try:
        signal = OverwhelmSignal.objects.get(id=signal_id)
    except OverwhelmSignal.DoesNotExist:
        return JsonResponse({"error": "Overwhelm signal not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    for field in ["severity", "cassie_guidance", "simplifications", "load_reduced", "member_felt_supported", "load_adjusted", "is_resolved"]:
        if field in body:
            setattr(signal, field, body[field])

    if body.get("is_resolved") and not signal.resolved_at:
        signal.resolved_at = datetime.now()

    signal.save()

    return JsonResponse({"overwhelm_signal": _serialize_overwhelm_signal(signal)})


# ── Support Resource Endpoints ─────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def support_resources(request):
    """Get all support resources."""
    resource_type = request.GET.get("resource_type")
    mood = request.GET.get("mood")
    situation = request.GET.get("situation")

    resources = SupportResource.objects.filter(is_active=True)

    if resource_type:
        resources = resources.filter(resource_type=resource_type)

    if mood:
        resources = resources.filter(for_mood__contains=[mood])

    if situation:
        resources = resources.filter(for_situations__contains=[situation])

    resources = resources.order_by("-times_used")
    data = [_serialize_support_resource(r) for r in resources]

    return JsonResponse({"support_resources": data, "count": len(data)})


@csrf_exempt
@require_http_methods(["POST"])
def support_resource_usage(request, resource_id):
    """Record usage of a support resource."""
    try:
        resource = SupportResource.objects.get(id=resource_id)
    except SupportResource.DoesNotExist:
        return JsonResponse({"error": "Support resource not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    helpful = body.get("helpful", True)

    resource.times_used += 1
    if helpful:
        resource.helpful_ratings += 1
    else:
        resource.not_helpful_ratings += 1
    resource.save()

    return JsonResponse({"support_resource": _serialize_support_resource(resource)})


# ── Happiness Journey Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def happiness_journey(request, user_id):
    """Get a user's happiness journey."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    data = _serialize_happiness_journey(journey)

    return JsonResponse({"happiness_journey": data})


@csrf_exempt
@require_http_methods(["GET"])
def wellbeing_dashboard(request, user_id):
    """Get a comprehensive wellbeing dashboard for a user."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get recent mood checks
    recent_moods = MoodCheck.objects.filter(user=user)[:10]
    moods_data = [_serialize_mood_check(m) for m in recent_moods]

    # Get active burnout indicators
    burnout = BurnoutIndicator.objects.filter(user=user, is_resolved=False)
    burnout_data = [_serialize_burnout_indicator(b) for b in burnout]

    # Get active loneliness signals
    loneliness = LonelinessSignal.objects.filter(user=user, is_resolved=False)
    loneliness_data = [_serialize_loneliness_signal(s) for s in loneliness]

    # Get active overwhelm signals
    overwhelm = OverwhelmSignal.objects.filter(user=user, is_resolved=False)
    overwhelm_data = [_serialize_overwhelm_signal(s) for s in overwhelm]

    # Get recent support interactions
    support = SupportInteraction.objects.filter(user=user)[:10]
    support_data = [_serialize_support_interaction(s) for s in support]

    # Get happiness journey
    journey, _ = HappinessJourney.objects.get_or_create(user=user)
    journey_data = _serialize_happiness_journey(journey)

    # Get recent happiness metrics
    metrics = HappinessMetric.objects.filter(user=user)[:10]
    metrics_data = [_serialize_happiness_metric(m) for m in metrics]

    return JsonResponse({
        "recent_mood_checks": moods_data,
        "active_burnout_indicators": burnout_data,
        "active_loneliness_signals": loneliness_data,
        "active_overwhelm_signals": overwhelm_data,
        "recent_support_interactions": support_data,
        "happiness_journey": journey_data,
        "recent_happiness_metrics": metrics_data,
    })

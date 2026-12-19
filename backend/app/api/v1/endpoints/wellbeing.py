# Developer: Nawfal Aadil S (Co-Founder)
"""Emotional Safety, Wellbeing, and Happiness Engine endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer, assert_record_owner, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.wellbeing import (
    BurnoutIndicator,
    HappinessJourney,
    HappinessMetric,
    LonelinessSignal,
    MoodCheck,
    OverwhelmSignal,
    SupportInteraction,
    SupportResource,
    WellbeingCheck,
)
from app.utils.helpers import parse_json_body, parse_uuid, resolve_authorized_user

router = APIRouter(tags=["Wellbeing & Happiness"])
logger = logging.getLogger("cassie")


def _get_or_create_happiness_journey(db: Session, user_id: int) -> HappinessJourney:
    j = db.scalar(select(HappinessJourney).where(HappinessJourney.user_id == user_id))
    if j is None:
        j = HappinessJourney(user_id=user_id)
        db.add(j)
        db.flush()
    return j


def _serialize_mood(m: MoodCheck) -> dict:
    return {
        "id": str(m.id),
        "mood_level": m.mood_level,
        "mood_level_display": m._display_for("mood_level"),
        "mood_score": m.mood_score,
        "energy_level": m.energy_level,
        "stress_level": m.stress_level,
        "context": m.context,
        "triggers": m.triggers,
        "needs": m.needs,
        "cassie_response": m.cassie_response,
        "support_offered": m.support_offered,
        "resources_shared": m.resources_shared,
        "follow_up_needed": m.follow_up_needed,
        "follow_up_completed": m.follow_up_completed,
        "checked_at": m.checked_at.isoformat(),
        "created_at": m.created_at.isoformat(),
    }


def _serialize_burnout(b: BurnoutIndicator) -> dict:
    return {
        "id": str(b.id),
        "sign_type": b.sign_type,
        "sign_type_display": b._display_for("sign_type"),
        "severity": b.severity,
        "severity_display": b._display_for("severity"),
        "evidence": b.evidence,
        "patterns": b.patterns,
        "cassie_guidance": b.cassie_guidance,
        "suggestions": b.suggestions,
        "resources_shared": b.resources_shared,
        "is_resolved": b.is_resolved,
        "resolution_notes": b.resolution_notes,
        "detected_at": b.detected_at.isoformat(),
        "resolved_at": b.resolved_at.isoformat() if b.resolved_at else None,
        "created_at": b.created_at.isoformat(),
    }


def _serialize_loneliness(s: LonelinessSignal) -> dict:
    return {
        "id": str(s.id),
        "indicator_type": s.indicator_type,
        "indicator_type_display": s._display_for("indicator_type"),
        "confidence": s.confidence,
        "evidence": s.evidence,
        "social_metrics": s.social_metrics,
        "cassie_response": s.cassie_response,
        "connection_suggestions": s.connection_suggestions,
        "community_suggestions": s.community_suggestions,
        "support_accepted": s.support_accepted,
        "connections_made": s.connections_made,
        "is_resolved": s.is_resolved,
        "detected_at": s.detected_at.isoformat(),
        "resolved_at": s.resolved_at.isoformat() if s.resolved_at else None,
        "created_at": s.created_at.isoformat(),
    }


def _serialize_support_interaction(i: SupportInteraction) -> dict:
    tone_map = {"gentle": "Gentle", "encouraging": "Encouraging", "supportive": "Supportive", "celebratory": "Celebratory", "calming": "Calming"}
    return {
        "id": str(i.id),
        "support_type": i.support_type,
        "support_type_display": i._display_for("support_type"),
        "message": i.message,
        "tone": i.tone,
        "tone_display": tone_map.get(i.tone, i.tone),
        "triggered_by": i.triggered_by,
        "context_data": i.context_data,
        "member_response": i.member_response,
        "member_reaction": i.member_reaction,
        "interaction_quality": i.interaction_quality,
        "follow_up_scheduled": i.follow_up_scheduled,
        "follow_up_completed": i.follow_up_completed,
        "was_pressuring": i.was_pressuring,
        "member_felt_pressure": i.member_felt_pressure,
        "interacted_at": i.interacted_at.isoformat(),
        "created_at": i.created_at.isoformat(),
    }


def _serialize_happiness_metric(m: HappinessMetric) -> dict:
    return {
        "id": str(m.id),
        "indicator": m.indicator,
        "indicator_display": m._display_for("indicator"),
        "score": m.score,
        "notes": m.notes,
        "measured_via": m.measured_via,
        "context_data": m.context_data,
        "previous_score": m.previous_score,
        "trend": m.trend,
        "measured_at": m.measured_at.isoformat(),
        "created_at": m.created_at.isoformat(),
    }


def _serialize_wellbeing_check(c: WellbeingCheck) -> dict:
    return {
        "id": str(c.id),
        "check_type": c.check_type,
        "check_type_display": c._display_for("check_type"),
        "overall_wellbeing": c.overall_wellbeing,
        "belonging_score": c.belonging_score,
        "happiness_score": c.happiness_score,
        "stress_score": c.stress_score,
        "what_going_well": c.what_going_well,
        "what_could_improve": c.what_could_improve,
        "support_needed": c.support_needed,
        "gratitude": c.gratitude,
        "cassie_insights": c.cassie_insights,
        "action_items": c.action_items,
        "resources_suggested": c.resources_suggested,
        "follow_up_date": c.follow_up_date.isoformat() if c.follow_up_date else None,
        "follow_up_completed": c.follow_up_completed,
        "checked_at": c.checked_at.isoformat(),
        "created_at": c.created_at.isoformat(),
    }


def _serialize_overwhelm(s: OverwhelmSignal) -> dict:
    sev_map = {"mild": "Mild - Simplify", "moderate": "Moderate - Reduce Load", "severe": "Severe - Pause & Support"}
    return {
        "id": str(s.id),
        "trigger_type": s.trigger_type,
        "trigger_type_display": s._display_for("trigger_type"),
        "severity": s.severity,
        "severity_display": sev_map.get(s.severity, s.severity),
        "evidence": s.evidence,
        "current_load": s.current_load,
        "cassie_guidance": s.cassie_guidance,
        "simplifications": s.simplifications,
        "load_reduced": s.load_reduced,
        "member_felt_supported": s.member_felt_supported,
        "load_adjusted": s.load_adjusted,
        "is_resolved": s.is_resolved,
        "detected_at": s.detected_at.isoformat(),
        "resolved_at": s.resolved_at.isoformat() if s.resolved_at else None,
        "created_at": s.created_at.isoformat(),
    }


def _serialize_support_resource(r: SupportResource) -> dict:
    return {
        "id": str(r.id),
        "title": r.title,
        "description": r.description,
        "resource_type": r.resource_type,
        "resource_type_display": r._display_for("resource_type"),
        "content": r.content,
        "steps": r.steps,
        "estimated_time": r.estimated_time,
        "for_mood": r.for_mood,
        "for_situations": r.for_situations,
        "for_needs": r.for_needs,
        "times_used": r.times_used,
        "is_active": r.is_active,
        "created_at": r.created_at.isoformat(),
    }


def _serialize_happiness_journey(j: HappinessJourney) -> dict:
    return {
        "id": str(j.id),
        "current_happiness_score": j.current_happiness_score,
        "current_belonging_score": j.current_belonging_score,
        "current_wellbeing_score": j.current_wellbeing_score,
        "happiness_trend": j.happiness_trend,
        "friendships_formed": j.friendships_formed,
        "meaningful_interactions": j.meaningful_interactions,
        "creations_shared": j.creations_shared,
        "kindness_given": j.kindness_given,
        "kindness_received": j.kindness_received,
        "growth_moments": j.growth_moments,
        "collaborations": j.collaborations,
        "support_sessions": j.support_sessions,
        "burnout_episodes": j.burnout_episodes,
        "loneliness_episodes": j.loneliness_episodes,
        "overwhelm_episodes": j.overwhelm_episodes,
        "joined_at": j.joined_at.isoformat(),
        "last_check_in": j.last_check_in.isoformat() if j.last_check_in else None,
        "total_days_active": j.total_days_active,
        "created_at": j.created_at.isoformat(),
        "updated_at": j.updated_at.isoformat(),
    }


@router.get("/mood-checks")
def list_mood_checks(
    request: Request,
    user_id: str | None = None,
    limit: int = 30,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    cl = InputSanitizer.sanitize_integer(limit, 1, 100) or 30
    co = InputSanitizer.sanitize_integer(offset, 0, 100_000) or 0
    rows = db.scalars(select(MoodCheck).where(MoodCheck.user_id == user.id).order_by(MoodCheck.checked_at.desc()).offset(co).limit(cl)).all()
    data = [_serialize_mood(m) for m in rows]
    return {"mood_checks": data, "count": len(data)}


@router.post("/mood-checks", status_code=201)
async def create_mood_check(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, mood_level, mood_score = body.get("user_id"), body.get("mood_level"), body.get("mood_score")
    if not all([user_id, mood_level, mood_score]):
        return JSONResponse({"error": "user_id, mood_level, and mood_score are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    mood = MoodCheck(
        user_id=user.id,
        mood_level=mood_level,
        mood_score=int(mood_score),
        energy_level=body.get("energy_level"),
        stress_level=body.get("stress_level"),
        context=body.get("context", {}),
        triggers=body.get("triggers", []),
        needs=body.get("needs", []),
    )
    db.add(mood)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.last_check_in = datetime.now(timezone.utc)
    journey.total_days_active += 1
    db.commit()
    db.refresh(mood)
    return {"mood_check": _serialize_mood(mood)}


@router.get("/burnout-indicators")
def list_burnout_indicators(
    request: Request,
    user_id: str | None = None,
    is_resolved: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(
        select(BurnoutIndicator).where(BurnoutIndicator.user_id == user.id, BurnoutIndicator.is_resolved.is_(is_resolved)).order_by(BurnoutIndicator.detected_at.desc())
    ).all()
    data = [_serialize_burnout(b) for b in rows]
    return {"burnout_indicators": data, "count": len(data)}


@router.post("/burnout-indicators", status_code=201)
async def create_burnout_indicator(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, sign_type = body.get("user_id"), body.get("sign_type")
    if not all([user_id, sign_type]):
        return JSONResponse({"error": "user_id and sign_type are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    ind = BurnoutIndicator(
        user_id=user.id,
        sign_type=sign_type,
        severity=body.get("severity", "mild"),
        evidence=body.get("evidence", []),
        patterns=body.get("patterns", {}),
    )
    db.add(ind)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.burnout_episodes += 1
    db.commit()
    db.refresh(ind)
    return {"burnout_indicator": _serialize_burnout(ind)}


@router.patch("/burnout-indicators/{indicator_id}")
async def update_burnout_indicator(
    indicator_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ind = db.get(BurnoutIndicator, parse_uuid(indicator_id, "indicator_id"))
    if ind is None:
        return JSONResponse({"error": "Burnout indicator not found"}, status_code=404)
    assert_record_owner(db, current_user, ind, ("user",), getattr(request.state, "auth_payload", None))
    body = await parse_json_body(request)
    for field in ("severity", "cassie_guidance", "suggestions", "resources_shared", "is_resolved", "resolution_notes"):
        if field in body:
            setattr(ind, field, body[field])
    if body.get("is_resolved") and not ind.resolved_at:
        ind.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(ind)
    return {"burnout_indicator": _serialize_burnout(ind)}


@router.get("/loneliness-signals")
def list_loneliness_signals(
    request: Request,
    user_id: str | None = None,
    is_resolved: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(
        select(LonelinessSignal).where(LonelinessSignal.user_id == user.id, LonelinessSignal.is_resolved.is_(is_resolved)).order_by(LonelinessSignal.detected_at.desc())
    ).all()
    data = [_serialize_loneliness(s) for s in rows]
    return {"loneliness_signals": data, "count": len(data)}


@router.post("/loneliness-signals", status_code=201)
async def create_loneliness_signal(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, indicator_type = body.get("user_id"), body.get("indicator_type")
    if not all([user_id, indicator_type]):
        return JSONResponse({"error": "user_id and indicator_type are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    sig = LonelinessSignal(
        user_id=user.id,
        indicator_type=indicator_type,
        confidence=int(body.get("confidence", 50) or 50),
        evidence=body.get("evidence", []),
        social_metrics=body.get("social_metrics", {}),
    )
    db.add(sig)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.loneliness_episodes += 1
    db.commit()
    db.refresh(sig)
    return {"loneliness_signal": _serialize_loneliness(sig)}


@router.patch("/loneliness-signals/{signal_id}")
async def update_loneliness_signal(
    signal_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sig = db.get(LonelinessSignal, parse_uuid(signal_id, "signal_id"))
    if sig is None:
        return JSONResponse({"error": "Loneliness signal not found"}, status_code=404)
    assert_record_owner(db, current_user, sig, ("user",), getattr(request.state, "auth_payload", None))
    body = await parse_json_body(request)
    for field in ("cassie_response", "connection_suggestions", "community_suggestions", "support_accepted", "connections_made", "is_resolved"):
        if field in body:
            setattr(sig, field, body[field])
    if body.get("is_resolved") and not sig.resolved_at:
        sig.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sig)
    return {"loneliness_signal": _serialize_loneliness(sig)}


@router.get("/support-interactions")
def list_support_interactions(
    request: Request,
    user_id: str | None = None,
    support_type: str | None = None,
    limit: int = 30,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    cl = InputSanitizer.sanitize_integer(limit, 1, 100) or 30
    co = InputSanitizer.sanitize_integer(offset, 0, 100_000) or 0
    stmt = select(SupportInteraction).where(SupportInteraction.user_id == user.id).order_by(SupportInteraction.interacted_at.desc())
    if support_type:
        stmt = stmt.where(SupportInteraction.support_type == support_type)
    rows = db.scalars(stmt.offset(co).limit(cl)).all()
    data = [_serialize_support_interaction(i) for i in rows]
    return {"support_interactions": data, "count": len(data)}


@router.post("/support-interactions", status_code=201)
async def create_support_interaction(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, support_type, message, triggered_by = (
        body.get("user_id"),
        body.get("support_type"),
        body.get("message"),
        body.get("triggered_by"),
    )
    if not all([user_id, support_type, message, triggered_by]):
        return JSONResponse({"error": "user_id, support_type, message, and triggered_by are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    si = SupportInteraction(
        user_id=user.id,
        support_type=support_type,
        message=message,
        tone=body.get("tone", "gentle"),
        triggered_by=triggered_by,
        context_data=body.get("context_data", {}),
    )
    db.add(si)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.support_sessions += 1
    db.commit()
    db.refresh(si)
    return {"support_interaction": _serialize_support_interaction(si)}


@router.get("/happiness-metrics")
def list_happiness_metrics(
    request: Request,
    user_id: str | None = None,
    indicator: str | None = None,
    limit: int = 30,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    cl = InputSanitizer.sanitize_integer(limit, 1, 100) or 30
    co = InputSanitizer.sanitize_integer(offset, 0, 100_000) or 0
    stmt = select(HappinessMetric).where(HappinessMetric.user_id == user.id).order_by(HappinessMetric.measured_at.desc())
    if indicator:
        stmt = stmt.where(HappinessMetric.indicator == indicator)
    rows = db.scalars(stmt.offset(co).limit(cl)).all()
    data = [_serialize_happiness_metric(m) for m in rows]
    return {"happiness_metrics": data, "count": len(data)}


@router.post("/happiness-metrics", status_code=201)
async def create_happiness_metric(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, indicator, score, measured_via = (
        body.get("user_id"),
        body.get("indicator"),
        body.get("score"),
        body.get("measured_via"),
    )
    if not all([user_id, indicator, score, measured_via]):
        return JSONResponse({"error": "user_id, indicator, score, and measured_via are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    score_int = int(score)
    prev = db.scalar(
        select(HappinessMetric).where(HappinessMetric.user_id == user.id, HappinessMetric.indicator == indicator).order_by(HappinessMetric.measured_at.desc())
    )
    prev_score = prev.score if prev else None
    trend = None
    if prev_score is not None:
        trend = "improving" if score_int > prev_score else ("declining" if score_int < prev_score else "stable")

    m = HappinessMetric(
        user_id=user.id,
        indicator=indicator,
        score=score_int,
        notes=body.get("notes"),
        measured_via=measured_via,
        context_data=body.get("context_data", {}),
        previous_score=prev_score,
        trend=trend,
        measured_at=datetime.now(timezone.utc),
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"happiness_metric": _serialize_happiness_metric(m)}


@router.get("/wellbeing-checks")
def list_wellbeing_checks(
    request: Request,
    user_id: str | None = None,
    check_type: str | None = None,
    limit: int = 30,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    cl = InputSanitizer.sanitize_integer(limit, 1, 100) or 30
    co = InputSanitizer.sanitize_integer(offset, 0, 100_000) or 0
    stmt = select(WellbeingCheck).where(WellbeingCheck.user_id == user.id).order_by(WellbeingCheck.checked_at.desc())
    if check_type:
        stmt = stmt.where(WellbeingCheck.check_type == check_type)
    rows = db.scalars(stmt.offset(co).limit(cl)).all()
    data = [_serialize_wellbeing_check(c) for c in rows]
    return {"wellbeing_checks": data, "count": len(data)}


@router.post("/wellbeing-checks", status_code=201)
async def create_wellbeing_check(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    check_type = body.get("check_type")
    overall = body.get("overall_wellbeing")
    belonging = body.get("belonging_score")
    happiness = body.get("happiness_score")
    stress = body.get("stress_score")
    if not all([user_id, check_type, overall, belonging, happiness, stress]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    wc = WellbeingCheck(
        user_id=user.id,
        check_type=check_type,
        overall_wellbeing=int(overall),
        belonging_score=int(belonging),
        happiness_score=int(happiness),
        stress_score=int(stress),
        what_going_well=body.get("what_going_well"),
        what_could_improve=body.get("what_could_improve"),
        support_needed=body.get("support_needed"),
        gratitude=body.get("gratitude"),
    )
    db.add(wc)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.current_happiness_score = int(happiness)
    journey.current_belonging_score = int(belonging)
    journey.current_wellbeing_score = int(overall)
    journey.last_check_in = datetime.now(timezone.utc)
    db.commit()
    db.refresh(wc)
    return {"wellbeing_check": _serialize_wellbeing_check(wc)}


@router.get("/overwhelm-signals")
def list_overwhelm_signals(
    request: Request,
    user_id: str | None = None,
    is_resolved: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(
        select(OverwhelmSignal).where(OverwhelmSignal.user_id == user.id, OverwhelmSignal.is_resolved.is_(is_resolved)).order_by(OverwhelmSignal.detected_at.desc())
    ).all()
    data = [_serialize_overwhelm(s) for s in rows]
    return {"overwhelm_signals": data, "count": len(data)}


@router.post("/overwhelm-signals", status_code=201)
async def create_overwhelm_signal(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, trigger_type = body.get("user_id"), body.get("trigger_type")
    if not all([user_id, trigger_type]):
        return JSONResponse({"error": "user_id and trigger_type are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    sig = OverwhelmSignal(
        user_id=user.id,
        trigger_type=trigger_type,
        severity=body.get("severity", "mild"),
        evidence=body.get("evidence", []),
        current_load=body.get("current_load", {}),
    )
    db.add(sig)
    journey = _get_or_create_happiness_journey(db, user.id)
    journey.overwhelm_episodes += 1
    db.commit()
    db.refresh(sig)
    return {"overwhelm_signal": _serialize_overwhelm(sig)}


@router.patch("/overwhelm-signals/{signal_id}")
async def update_overwhelm_signal(
    signal_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sig = db.get(OverwhelmSignal, parse_uuid(signal_id, "signal_id"))
    if sig is None:
        return JSONResponse({"error": "Overwhelm signal not found"}, status_code=404)
    assert_record_owner(db, current_user, sig, ("user",), getattr(request.state, "auth_payload", None))
    body = await parse_json_body(request)
    for field in ("severity", "cassie_guidance", "simplifications", "load_reduced", "member_felt_supported", "load_adjusted", "is_resolved"):
        if field in body:
            setattr(sig, field, body[field])
    if body.get("is_resolved") and not sig.resolved_at:
        sig.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sig)
    return {"overwhelm_signal": _serialize_overwhelm(sig)}


@router.get("/support-resources")
def list_support_resources(
    resource_type: str | None = None,
    mood: str | None = None,
    situation: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(SupportResource).where(SupportResource.is_active.is_(True)).order_by(SupportResource.times_used.desc())
    if resource_type:
        stmt = stmt.where(SupportResource.resource_type == resource_type)
    rows = db.scalars(stmt).all()
    if mood:
        rows = [r for r in rows if mood in (r.for_mood or [])]
    if situation:
        rows = [r for r in rows if situation in (r.for_situations or [])]
    data = [_serialize_support_resource(r) for r in rows]
    return {"support_resources": data, "count": len(data)}


@router.post("/support-resources/{resource_id}/usage")
async def record_support_resource_usage(
    resource_id: str,
    request: Request,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = db.get(SupportResource, parse_uuid(resource_id, "resource_id"))
    if res is None:
        return JSONResponse({"error": "Support resource not found"}, status_code=404)
    body = await parse_json_body(request)
    helpful = bool(body.get("helpful", True))
    res.times_used += 1
    if helpful:
        res.helpful_ratings += 1
    else:
        res.not_helpful_ratings += 1
    db.commit()
    db.refresh(res)
    return {"support_resource": _serialize_support_resource(res)}


@router.get("/happiness-journey/{user_id}")
def get_happiness_journey(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    journey = _get_or_create_happiness_journey(db, user.id)
    db.commit()
    return {"happiness_journey": _serialize_happiness_journey(journey)}


@router.get("/wellbeing-dashboard/{user_id}")
def get_wellbeing_dashboard(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    moods = db.scalars(select(MoodCheck).where(MoodCheck.user_id == user.id).order_by(MoodCheck.checked_at.desc()).limit(10)).all()
    burnout = db.scalars(select(BurnoutIndicator).where(BurnoutIndicator.user_id == user.id, BurnoutIndicator.is_resolved.is_(False))).all()
    loneliness = db.scalars(select(LonelinessSignal).where(LonelinessSignal.user_id == user.id, LonelinessSignal.is_resolved.is_(False))).all()
    overwhelm = db.scalars(select(OverwhelmSignal).where(OverwhelmSignal.user_id == user.id, OverwhelmSignal.is_resolved.is_(False))).all()
    support = db.scalars(select(SupportInteraction).where(SupportInteraction.user_id == user.id).order_by(SupportInteraction.interacted_at.desc()).limit(10)).all()
    journey = _get_or_create_happiness_journey(db, user.id)
    db.commit()
    metrics = db.scalars(select(HappinessMetric).where(HappinessMetric.user_id == user.id).order_by(HappinessMetric.measured_at.desc()).limit(10)).all()

    return {
        "recent_mood_checks": [_serialize_mood(m) for m in moods],
        "active_burnout_indicators": [_serialize_burnout(b) for b in burnout],
        "active_loneliness_signals": [_serialize_loneliness(s) for s in loneliness],
        "active_overwhelm_signals": [_serialize_overwhelm(s) for s in overwhelm],
        "recent_support_interactions": [_serialize_support_interaction(i) for i in support],
        "happiness_journey": _serialize_happiness_journey(journey),
        "recent_happiness_metrics": [_serialize_happiness_metric(m) for m in metrics],
    }

# Developer: Nawfal Aadil S (Co-Founder)
"""First Arrival Onboarding and Living Relationship endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import AuthorizationManager, assert_record_owner, get_current_user
from app.db.session import get_db
from app.models.onboarding import (
    CompanionMatch,
    Memory,
    OnboardingJourney,
    PathChoice,
    Relationship,
    RelationshipMilestone,
    SharedQuest,
    StrengthDiscovery,
    TrustLevel,
)
from app.models.quest import UserQuest
from app.models.user import User
from app.services.supabase_service import resolve_user_identifier
from app.utils.helpers import clamp_int, parse_json_body, parse_uuid, resolve_authorized_user

router = APIRouter(tags=["Onboarding & Relationships"])
logger = logging.getLogger("cassie")


def _require_relationship_member(
    db: Session,
    request: Request,
    current_user: User,
    relationship_id: str,
) -> tuple[Relationship | None, JSONResponse | None]:
    rel_uuid = parse_uuid(relationship_id, "relationship_id")
    rel = db.get(Relationship, rel_uuid)
    if rel is None:
        return None, JSONResponse({"error": "Relationship not found"}, status_code=404)
    payload = getattr(request.state, "auth_payload", None)
    if current_user.id not in (rel.user_a_id, rel.user_b_id) and not AuthorizationManager.has_role(
        db, current_user, "admin", payload
    ):
        logger.warning("Blocked unauthorized relationship access: user %s -> %s", current_user.id, relationship_id)
        return None, JSONResponse({"error": "Forbidden"}, status_code=403)
    return rel, None


def _serialize_onboarding_journey(j: OnboardingJourney) -> dict:
    return {
        "id": str(j.id),
        "user_id": j.user_id,
        "username": j.user.username if j.user else None,
        "current_stage": j.current_stage,
        "stages_completed": j.stages_completed,
        "discovered_strengths": j.discovered_strengths,
        "personality_insights": j.personality_insights,
        "interest_areas": j.interest_areas,
        "chosen_path": j.chosen_path,
        "path_reasoning": j.path_reasoning,
        "first_quest_assigned_id": str(j.first_quest_assigned_id) if j.first_quest_assigned_id else None,
        "first_quest_completed": j.first_quest_completed,
        "first_quest_reflection": j.first_quest_reflection,
        "matched_companions": j.matched_companions,
        "companion_connections": j.companion_connections,
        "started_at": j.started_at.isoformat(),
        "completed_at": j.completed_at.isoformat() if j.completed_at else None,
        "time_to_complete_minutes": j.time_to_complete_minutes,
        "cassie_guidance_received": j.cassie_guidance_received,
        "breakthrough_moments": j.breakthrough_moments,
        "created_at": j.created_at.isoformat(),
        "updated_at": j.updated_at.isoformat(),
    }


def _serialize_strength(s: StrengthDiscovery) -> dict:
    return {
        "id": str(s.id),
        "strength_category": s.strength_category,
        "strength_category_display": s.get_strength_category_display(),
        "strength_score": s.strength_score,
        "evidence": s.evidence,
        "cassie_insight": s.cassie_insight,
        "assessment_type": s.assessment_type,
        "assessment_data": s.assessment_data,
        "discovered_at": s.discovered_at.isoformat(),
    }


def _serialize_path_choice(p: PathChoice) -> dict:
    return {
        "id": str(p.id),
        "path_type": p.path_type,
        "path_type_display": p.get_path_type_display(),
        "reasoning": p.reasoning,
        "personal_goals": p.personal_goals,
        "path_attributes": p.path_attributes,
        "cassie_recommendation": p.cassie_recommendation,
        "council_approval": p.council_approval,
        "original_path": p.original_path,
        "path_changes": p.path_changes,
        "chosen_at": p.chosen_at.isoformat(),
        "updated_at": p.updated_at.isoformat(),
    }


def _serialize_companion_match(m: CompanionMatch) -> dict:
    return {
        "id": str(m.id),
        "user_a_id": m.user_a_id,
        "user_a_username": m.user_a.username if m.user_a else None,
        "user_b_id": m.user_b_id,
        "user_b_username": m.user_b.username if m.user_b else None,
        "compatibility_score": m.compatibility_score,
        "match_reasons": m.match_reasons,
        "shared_interests": m.shared_interests,
        "complementary_strengths": m.complementary_strengths,
        "status": m.status,
        "suggested_by": m.suggested_by,
        "introduction_message": m.introduction_message,
        "introduced_at": m.introduced_at.isoformat() if m.introduced_at else None,
        "connection_established": m.connection_established,
        "created_at": m.created_at.isoformat(),
        "updated_at": m.updated_at.isoformat(),
    }


@router.get("/onboarding-journey")
def get_onboarding_journey(
    request: Request,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    journey = db.scalar(
        select(OnboardingJourney).options(joinedload(OnboardingJourney.user)).where(OnboardingJourney.user_id == user.id)
    )
    created = journey is None
    if journey is None:
        journey = OnboardingJourney(user_id=user.id)
        db.add(journey)
        db.commit()
        db.refresh(journey)
    return {"onboarding_journey": _serialize_onboarding_journey(journey), "created": created}


@router.post("/onboarding-journey")
async def upsert_onboarding_journey(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)

    journey = db.scalar(
        select(OnboardingJourney).options(joinedload(OnboardingJourney.user)).where(OnboardingJourney.user_id == user.id)
    )
    created = journey is None
    if journey is None:
        journey = OnboardingJourney(user_id=user.id)
        db.add(journey)
        db.flush()

    for field in (
        "current_stage", "stages_completed", "discovered_strengths",
        "personality_insights", "interest_areas", "chosen_path",
        "path_reasoning", "first_quest_completed", "first_quest_reflection",
        "matched_companions", "companion_connections",
    ):
        val = body.get(field)
        if val:
            setattr(journey, field, val)

    if body.get("current_stage") == "completed":
        now = datetime.now(timezone.utc)
        journey.completed_at = now
        started = journey.started_at if journey.started_at.tzinfo else journey.started_at.replace(tzinfo=timezone.utc)
        journey.time_to_complete_minutes = int((now - started).total_seconds() / 60)

    db.commit()
    db.refresh(journey)
    return JSONResponse({"onboarding_journey": _serialize_onboarding_journey(journey)}, status_code=201 if created else 200)


@router.patch("/onboarding-journey/{journey_id}")
async def update_onboarding_journey(
    journey_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    journey = db.scalar(
        select(OnboardingJourney)
        .options(joinedload(OnboardingJourney.user))
        .where(OnboardingJourney.id == parse_uuid(journey_id, "journey_id"))
    )
    if journey is None:
        return JSONResponse({"error": "Onboarding journey not found"}, status_code=404)
    assert_record_owner(db, current_user, journey, ("user",), getattr(request.state, "auth_payload", None))

    body = await parse_json_body(request)
    for field in (
        "current_stage", "stages_completed", "discovered_strengths",
        "personality_insights", "interest_areas", "chosen_path",
        "path_reasoning", "first_quest_completed", "first_quest_reflection",
        "matched_companions", "companion_connections",
    ):
        if field in body:
            setattr(journey, field, body[field])

    if body.get("current_stage") == "completed":
        now = datetime.now(timezone.utc)
        journey.completed_at = now
        started = journey.started_at if journey.started_at.tzinfo else journey.started_at.replace(tzinfo=timezone.utc)
        journey.time_to_complete_minutes = int((now - started).total_seconds() / 60)

    db.commit()
    db.refresh(journey)
    return {"onboarding_journey": _serialize_onboarding_journey(journey)}


@router.get("/strength-discoveries")
def list_strength_discoveries(
    request: Request,
    user_id: str | None = None,
    onboarding_journey_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = select(StrengthDiscovery).where(StrengthDiscovery.user_id == user.id).order_by(StrengthDiscovery.discovered_at.desc())
    if onboarding_journey_id:
        stmt = stmt.where(StrengthDiscovery.onboarding_journey_id == parse_uuid(onboarding_journey_id, "onboarding_journey_id"))
    rows = db.scalars(stmt).all()
    data = [_serialize_strength(s) for s in rows]
    return {"strength_discoveries": data, "count": len(data)}


@router.post("/strength-discoveries")
async def upsert_strength_discovery(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    journey_id = body.get("onboarding_journey_id")
    category = body.get("strength_category")
    evidence = body.get("evidence")
    assessment_type = body.get("assessment_type")
    if not all([user_id, category, evidence, assessment_type]):
        return JSONResponse({"error": "user_id, strength_category, evidence, and assessment_type are required"}, status_code=400)
    if not journey_id:
        return JSONResponse({"error": "onboarding_journey_id is required"}, status_code=400)

    user = resolve_authorized_user(db, request, current_user, user_id)
    journey = db.get(OnboardingJourney, parse_uuid(journey_id, "onboarding_journey_id"))
    if journey is None:
        return JSONResponse({"error": "Onboarding journey not found"}, status_code=404)
    if journey.user_id != current_user.id and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "Forbidden"}, status_code=403)

    strength = db.scalar(
        select(StrengthDiscovery).where(StrengthDiscovery.user_id == user.id, StrengthDiscovery.strength_category == category)
    )
    created = strength is None
    if strength is None:
        strength = StrengthDiscovery(
            user_id=user.id,
            onboarding_journey_id=journey.id,
            strength_category=category,
            evidence=evidence,
            assessment_type=assessment_type,
        )
        db.add(strength)
    strength.onboarding_journey_id = journey.id
    strength.strength_score = clamp_int(body.get("strength_score", 0), 0, 100, 0)
    strength.evidence = evidence
    strength.cassie_insight = body.get("cassie_insight")
    strength.assessment_type = assessment_type
    strength.assessment_data = body.get("assessment_data", {})
    db.commit()
    db.refresh(strength)
    return JSONResponse({"strength_discovery": _serialize_strength(strength)}, status_code=201 if created else 200)


@router.get("/path-choices")
def get_path_choice(
    request: Request,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    path = db.scalar(select(PathChoice).where(PathChoice.user_id == user.id))
    return {"path_choice": _serialize_path_choice(path) if path else None}


@router.post("/path-choices")
async def upsert_path_choice(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    path_type = body.get("path_type")
    reasoning = body.get("reasoning")
    if not all([user_id, path_type, reasoning]):
        return JSONResponse({"error": "user_id, path_type, and reasoning are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)

    path = db.scalar(select(PathChoice).where(PathChoice.user_id == user.id))
    created = path is None
    if path is None:
        path = PathChoice(user_id=user.id, path_type=path_type, reasoning=reasoning)
        db.add(path)
    path.path_type = path_type
    path.reasoning = reasoning
    path.personal_goals = body.get("personal_goals", [])
    path.path_attributes = body.get("path_attributes", {})
    path.cassie_recommendation = body.get("cassie_recommendation")
    db.commit()
    db.refresh(path)
    return JSONResponse({"path_choice": _serialize_path_choice(path)}, status_code=201 if created else 200)


@router.get("/companion-matches")
def list_companion_matches(
    request: Request,
    user_id: str | None = None,
    status: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = (
        select(CompanionMatch)
        .options(joinedload(CompanionMatch.user_a), joinedload(CompanionMatch.user_b))
        .where(or_(CompanionMatch.user_a_id == user.id, CompanionMatch.user_b_id == user.id))
    )
    if status:
        stmt = stmt.where(CompanionMatch.status == status)
    rows = db.scalars(stmt.order_by(CompanionMatch.compatibility_score.desc(), CompanionMatch.created_at.desc())).all()
    data = [_serialize_companion_match(m) for m in rows]
    return {"companion_matches": data, "count": len(data)}


@router.post("/companion-matches", status_code=201)
async def create_companion_match(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    ua_id, ub_id = body.get("user_a_id"), body.get("user_b_id")
    if not all([ua_id, ub_id]):
        return JSONResponse({"error": "user_a_id and user_b_id are required"}, status_code=400)
    user_a = resolve_user_identifier(db, ua_id)
    user_b = resolve_user_identifier(db, ub_id)
    if user_a is None or user_b is None:
        return JSONResponse({"error": "User not found"}, status_code=404)
    if current_user.id not in (user_a.id, user_b.id) and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "Forbidden"}, status_code=403)

    existing = db.scalar(
        select(CompanionMatch)
        .options(joinedload(CompanionMatch.user_a), joinedload(CompanionMatch.user_b))
        .where(
            or_(
                (CompanionMatch.user_a_id == user_a.id) & (CompanionMatch.user_b_id == user_b.id),
                (CompanionMatch.user_a_id == user_b.id) & (CompanionMatch.user_b_id == user_a.id),
            )
        )
    )
    if existing is not None:
        return JSONResponse({"error": "Companion match already exists", "match": _serialize_companion_match(existing)}, status_code=400)

    match = CompanionMatch(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
        compatibility_score=clamp_int(body.get("compatibility_score", 0), 0, 100, 0),
        match_reasons=body.get("match_reasons", []),
        shared_interests=body.get("shared_interests", []),
        complementary_strengths=body.get("complementary_strengths", []),
        introduction_message=body.get("introduction_message"),
    )
    db.add(match)
    db.commit()
    db.refresh(match)
    return {"companion_match": _serialize_companion_match(match)}


@router.patch("/companion-matches/{match_id}")
async def update_companion_match(
    match_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    match = db.scalar(
        select(CompanionMatch)
        .options(joinedload(CompanionMatch.user_a), joinedload(CompanionMatch.user_b))
        .where(CompanionMatch.id == parse_uuid(match_id, "match_id"))
    )
    if match is None:
        return JSONResponse({"error": "Companion match not found"}, status_code=404)
    assert_record_owner(db, current_user, match, ("user_a", "user_b"), getattr(request.state, "auth_payload", None))

    body = await parse_json_body(request)
    for field in ("status", "introduction_message", "connection_established"):
        if field in body:
            setattr(match, field, body[field])
    if body.get("status") == "introduced" and not match.introduced_at:
        match.introduced_at = datetime.now(timezone.utc)
    if body.get("status") == "connected" and not match.relationship_formed_id:
        rel = Relationship(
            user_a_id=match.user_a_id,
            user_b_id=match.user_b_id,
            relationship_type="companion",
            how_they_met="Matched by Cassie during onboarding",
            meeting_context={"match_id": str(match.id), "compatibility_score": match.compatibility_score},
        )
        db.add(rel)
        db.flush()
        match.relationship_formed_id = rel.id
        match.connection_established = True
    db.commit()
    db.refresh(match)
    return {"companion_match": _serialize_companion_match(match)}


@router.get("/relationships")
def list_relationships(
    request: Request,
    user_id: str | None = None,
    relationship_type: str | None = None,
    trust_level: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = (
        select(Relationship)
        .options(joinedload(Relationship.user_a), joinedload(Relationship.user_b))
        .where(or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id), Relationship.is_active.is_(True))
    )
    if relationship_type:
        stmt = stmt.where(Relationship.relationship_type == relationship_type)
    if trust_level:
        stmt = stmt.where(Relationship.trust_level == trust_level)
    rels = db.scalars(stmt.order_by(Relationship.trust_score.desc(), Relationship.last_interaction.desc())).all()
    data = []
    for rel in rels:
        partner = rel.user_b if rel.user_a_id == user.id else rel.user_a
        data.append({
            "id": str(rel.id),
            "partner_id": partner.id,
            "partner_username": partner.username,
            "partner_display_name": partner.username,
            "partner_avatar_url": None,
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
    return {"relationships": data, "count": len(data)}


@router.post("/relationships", status_code=201)
async def create_relationship(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    ua_id, ub_id = body.get("user_a_id"), body.get("user_b_id")
    if not all([ua_id, ub_id]):
        return JSONResponse({"error": "user_a_id and user_b_id are required"}, status_code=400)
    user_a = resolve_user_identifier(db, ua_id)
    user_b = resolve_user_identifier(db, ub_id)
    if user_a is None or user_b is None:
        return JSONResponse({"error": "User not found"}, status_code=404)
    if current_user.id not in (user_a.id, user_b.id) and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    existing = db.scalar(
        select(Relationship.id).where(
            or_(
                (Relationship.user_a_id == user_a.id) & (Relationship.user_b_id == user_b.id),
                (Relationship.user_a_id == user_b.id) & (Relationship.user_b_id == user_a.id),
            )
        )
    )
    if existing is not None:
        return JSONResponse({"error": "Relationship already exists"}, status_code=400)
    rel = Relationship(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
        relationship_type=body.get("relationship_type", "friendship"),
        how_they_met=body.get("how_they_met"),
        meeting_context=body.get("meeting_context", {}),
    )
    db.add(rel)
    db.commit()
    db.refresh(rel)
    return {
        "relationship": {
            "id": str(rel.id),
            "user_a_id": rel.user_a_id,
            "user_b_id": rel.user_b_id,
            "relationship_type": rel.relationship_type,
            "trust_level": rel.trust_level,
            "trust_score": rel.trust_score,
            "how_they_met": rel.how_they_met,
            "is_active": rel.is_active,
            "is_mutual": rel.is_mutual,
            "created_at": rel.created_at.isoformat(),
        }
    }


@router.patch("/relationships/{relationship_id}")
async def update_relationship(
    relationship_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    body = await parse_json_body(request)
    is_admin = AuthorizationManager.has_role(db, current_user, "admin", getattr(request.state, "auth_payload", None))
    if "is_active" in body and isinstance(body["is_active"], bool):
        rel.is_active = body["is_active"]
    if "is_mutual" in body and isinstance(body["is_mutual"], bool):
        rel.is_mutual = body["is_mutual"]
    if body.get("increment_interaction"):
        rel.total_interactions += 1
        rel.last_interaction = datetime.now(timezone.utc)
    if is_admin:
        for field in (
            "trust_score", "trust_level", "total_interactions",
            "times_helped_each_other", "collaborations_completed", "growth_support_score",
        ):
            if field in body:
                setattr(rel, field, body[field])
        if "total_interactions" in body:
            rel.last_interaction = datetime.now(timezone.utc)
    db.commit()
    db.refresh(rel)
    return {
        "id": str(rel.id),
        "trust_score": rel.trust_score,
        "trust_level": rel.trust_level,
        "total_interactions": rel.total_interactions,
        "last_interaction": rel.last_interaction.isoformat() if rel.last_interaction else None,
    }


@router.get("/trust-levels")
def get_trust_level(
    request: Request,
    relationship_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not relationship_id:
        return JSONResponse({"error": "relationship_id is required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    tl = db.scalar(select(TrustLevel).where(TrustLevel.relationship_id == rel.id))
    if tl is None:
        tl = TrustLevel(relationship_id=rel.id)
        db.add(tl)
        db.commit()
        db.refresh(tl)
        return {"trust_level": {"id": str(tl.id), "relationship_id": str(rel.id), "trust_score": 0, "current_level": "acquaintance"}}
    return {
        "trust_level": {
            "id": str(tl.id),
            "relationship_id": str(rel.id),
            "trust_score": tl.trust_score,
            "vulnerability_score": tl.vulnerability_score,
            "support_score": tl.support_score,
            "communication_score": tl.communication_score,
            "times_vulnerable": tl.times_vulnerable,
            "times_supported": tl.times_supported,
            "times_conflicted": tl.times_conflicted,
            "times_reconciled": tl.times_reconciled,
            "current_level": tl.current_level,
            "level_achieved_at": tl.level_achieved_at.isoformat(),
            "level_history": tl.level_history,
        }
    }


@router.post("/trust-levels")
async def update_trust_level(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    relationship_id = body.get("relationship_id")
    if not relationship_id:
        return JSONResponse({"error": "relationship_id is required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None

    tl = db.scalar(select(TrustLevel).where(TrustLevel.relationship_id == rel.id))
    created = tl is None
    if tl is None:
        tl = TrustLevel(relationship_id=rel.id)
        db.add(tl)
        db.flush()

    if body.get("vulnerability_score") is not None:
        tl.vulnerability_score = clamp_int(body["vulnerability_score"], 0, 100, tl.vulnerability_score)
    if body.get("support_score") is not None:
        tl.support_score = clamp_int(body["support_score"], 0, 100, tl.support_score)
    if body.get("communication_score") is not None:
        tl.communication_score = clamp_int(body["communication_score"], 0, 100, tl.communication_score)

    if body.get("trust_score") is not None:
        clamped = clamp_int(body["trust_score"], 0, 100, tl.trust_score)
        if not AuthorizationManager.has_role(db, current_user, "admin", getattr(request.state, "auth_payload", None)):
            clamped = min(clamped, tl.trust_score + 10)
        tl.trust_score = clamped

        if clamped >= 96:
            new_level = "lifelong"
        elif clamped >= 81:
            new_level = "bonded"
        elif clamped >= 61:
            new_level = "trusted"
        elif clamped >= 41:
            new_level = "close_friend"
        elif clamped >= 21:
            new_level = "friend"
        else:
            new_level = "acquaintance"

        if new_level != tl.current_level:
            history = list(tl.level_history or [])
            now = datetime.now(timezone.utc)
            history.append({"from": tl.current_level, "to": new_level, "score": clamped, "achieved_at": now.isoformat()})
            tl.level_history = history
            tl.current_level = new_level
            tl.level_achieved_at = now

    db.commit()
    db.refresh(tl)
    return JSONResponse(
        {
            "trust_level": {
                "id": str(tl.id),
                "relationship_id": str(rel.id),
                "trust_score": tl.trust_score,
                "current_level": tl.current_level,
                "level_history": tl.level_history,
            }
        },
        status_code=201 if created else 200,
    )


@router.get("/shared-quests")
def list_shared_quests(
    request: Request,
    relationship_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not relationship_id:
        return JSONResponse({"error": "relationship_id is required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    rows = db.scalars(
        select(SharedQuest)
        .options(joinedload(SharedQuest.quest).joinedload(UserQuest.quest_template))
        .where(SharedQuest.relationship_id == rel.id)
        .order_by(SharedQuest.completed_at.desc())
    ).all()
    data = [
        {
            "id": str(sq.id),
            "quest_id": str(sq.quest_id),
            "quest_title": sq.quest.custom_title or sq.quest.quest_template.name,
            "participants": sq.participants,
            "completed_at": sq.completed_at.isoformat(),
            "completion_reflection": sq.completion_reflection,
            "trust_gained": sq.trust_gained,
            "memory_created": sq.memory_created,
        }
        for sq in rows
    ]
    return {"shared_quests": data, "count": len(data)}


@router.post("/shared-quests", status_code=201)
async def create_shared_quest(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    relationship_id = body.get("relationship_id")
    quest_id = body.get("quest_id")
    if not all([relationship_id, quest_id]):
        return JSONResponse({"error": "relationship_id and quest_id are required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    quest = db.get(UserQuest, parse_uuid(quest_id, "quest_id"))
    if quest is None:
        return JSONResponse({"error": "Quest not found"}, status_code=404)
    if quest.user_id not in (rel.user_a_id, rel.user_b_id):
        return JSONResponse({"error": "Forbidden"}, status_code=403)

    participants = body.get("participants", [])
    reflection = body.get("completion_reflection", {})
    trust_gained = clamp_int(body.get("trust_gained", 0), 0, 15, 0)
    now = datetime.now(timezone.utc)
    sq = SharedQuest(
        relationship_id=rel.id,
        quest_id=quest.id,
        participants=participants if isinstance(participants, list) else [],
        completed_at=now,
        completion_reflection=reflection if isinstance(reflection, dict) else {},
        trust_gained=trust_gained,
    )
    rel.total_interactions += len(sq.participants) or 1
    rel.last_interaction = now
    db.add(sq)
    db.commit()
    db.refresh(sq)
    return {
        "shared_quest": {
            "id": str(sq.id),
            "relationship_id": str(rel.id),
            "quest_id": str(quest.id),
            "participants": sq.participants,
            "completed_at": sq.completed_at.isoformat(),
            "trust_gained": sq.trust_gained,
        }
    }


@router.get("/relationship-memories")
def list_relationship_memories(
    request: Request,
    relationship_id: str | None = None,
    memory_type: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not relationship_id:
        return JSONResponse({"error": "relationship_id is required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    stmt = select(Memory).where(Memory.relationship_id == rel.id).order_by(Memory.significance_score.desc(), Memory.occurred_at.desc())
    if memory_type:
        stmt = stmt.where(Memory.memory_type == memory_type)
    rows = db.scalars(stmt).all()
    data = [
        {
            "id": str(m.id),
            "memory_type": m.memory_type,
            "memory_type_display": m.get_memory_type_display(),
            "title": m.title,
            "description": m.description,
            "emotional_impact": m.emotional_impact,
            "significance_score": m.significance_score,
            "shared_by_both": m.shared_by_both,
            "member_a_reflection": m.member_a_reflection,
            "member_b_reflection": m.member_b_reflection,
            "occurred_at": m.occurred_at.isoformat(),
            "created_at": m.created_at.isoformat(),
        }
        for m in rows
    ]
    return {"memories": data, "count": len(data)}


@router.post("/relationship-memories", status_code=201)
async def create_relationship_memory(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    relationship_id = body.get("relationship_id")
    memory_type = body.get("memory_type")
    title = body.get("title")
    description = body.get("description")
    emotional_impact = body.get("emotional_impact")
    if not all([relationship_id, memory_type, title, description, emotional_impact]):
        return JSONResponse(
            {"error": "relationship_id, memory_type, title, description, and emotional_impact are required"},
            status_code=400,
        )
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    m = Memory(
        relationship_id=rel.id,
        memory_type=memory_type,
        title=title,
        description=description,
        emotional_impact=emotional_impact,
        significance_score=clamp_int(body.get("significance_score", 5), 1, 10, 5),
        context_data=body.get("context_data", {}) if isinstance(body.get("context_data"), dict) else {},
        occurred_at=datetime.now(timezone.utc),
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return {
        "memory": {
            "id": str(m.id),
            "relationship_id": str(rel.id),
            "memory_type": m.memory_type,
            "title": m.title,
            "description": m.description,
            "emotional_impact": m.emotional_impact,
            "significance_score": m.significance_score,
            "occurred_at": m.occurred_at.isoformat(),
        }
    }


@router.get("/relationship-milestones")
def list_relationship_milestones(
    request: Request,
    relationship_id: str | None = None,
    milestone_type: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not relationship_id:
        return JSONResponse({"error": "relationship_id is required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None
    stmt = select(RelationshipMilestone).where(RelationshipMilestone.relationship_id == rel.id).order_by(RelationshipMilestone.occurred_at.desc())
    if milestone_type:
        stmt = stmt.where(RelationshipMilestone.milestone_type == milestone_type)
    rows = db.scalars(stmt).all()
    data = [
        {
            "id": str(ms.id),
            "milestone_type": ms.milestone_type,
            "milestone_type_display": ms.get_milestone_type_display(),
            "title": ms.title,
            "description": ms.description,
            "trust_gained": ms.trust_gained,
            "memory_strength": ms.memory_strength,
            "occurred_at": ms.occurred_at.isoformat(),
            "created_at": ms.created_at.isoformat(),
        }
        for ms in rows
    ]
    return {"milestones": data, "count": len(data)}


@router.post("/relationship-milestones", status_code=201)
async def create_relationship_milestone(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    relationship_id = body.get("relationship_id")
    milestone_type = body.get("milestone_type")
    title = body.get("title")
    description = body.get("description")
    if not all([relationship_id, milestone_type, title, description]):
        return JSONResponse({"error": "relationship_id, milestone_type, title, and description are required"}, status_code=400)
    rel, err = _require_relationship_member(db, request, current_user, relationship_id)
    if err is not None:
        return err
    assert rel is not None

    trust_gained = clamp_int(body.get("trust_gained", 0), 0, 15, 0)
    ms = RelationshipMilestone(
        relationship_id=rel.id,
        milestone_type=milestone_type,
        title=title,
        description=description,
        trust_gained=trust_gained,
        memory_strength=clamp_int(body.get("memory_strength", 5), 1, 10, 5),
        context_data=body.get("context_data", {}) if isinstance(body.get("context_data"), dict) else {},
        occurred_at=datetime.now(timezone.utc),
    )
    rel.trust_score = min(100, rel.trust_score + trust_gained)
    db.add(ms)
    db.commit()
    db.refresh(ms)
    return {
        "milestone": {
            "id": str(ms.id),
            "relationship_id": str(rel.id),
            "milestone_type": ms.milestone_type,
            "title": ms.title,
            "description": ms.description,
            "trust_gained": ms.trust_gained,
            "occurred_at": ms.occurred_at.isoformat(),
        }
    }

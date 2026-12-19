# Developer: Nawfal Aadil S (Co-Founder)
"""Living Memory, LegacyBook, RealWorldImpact, Time Well Spent, Council, Contribution, Skill, and Accessibility endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

from dateutil.relativedelta import relativedelta
from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session, joinedload

from app.core.security import AuthorizationManager, InputSanitizer, assert_record_owner, get_current_user
from app.db.session import get_db
from app.models.memory import (
    AccessibilityPreference,
    Anniversary,
    CommunityEvent,
    Contribution,
    ContributionMetric,
    ContributionType,
    CouncilMember,
    DailyReflection,
    ImpactMetric,
    LanguagePreference,
    LegacyBook,
    LivingMemory,
    MeaningfulConversation,
    MentorshipRelationship,
    Milestone,
    RealWorldImpact,
    Skill,
    UsageSession,
    UserSkill,
)
from app.models.user import User
from app.services.supabase_service import resolve_user_identifier
from app.utils.helpers import parse_iso_date, parse_iso_datetime, parse_json_body, parse_uuid, resolve_authorized_user
from app.utils.pagination import paginate_query

router = APIRouter(tags=["Memory, Impact, Council & Accessibility"])
logger = logging.getLogger("cassie")


def _serialize_memory(m: LivingMemory) -> dict:
    return {
        "id": str(m.id),
        "memory_type": m.memory_type,
        "title": m.title,
        "description": m.description,
        "context_data": m.context_data,
        "occurred_at": m.occurred_at.isoformat(),
        "created_at": m.created_at.isoformat(),
        "celebrated": m.celebrated,
    }


def _serialize_legacy_book(b: LegacyBook) -> dict:
    return {
        "id": str(b.id),
        "book_type": b.book_type,
        "title": b.title,
        "period_start": b.period_start.isoformat(),
        "period_end": b.period_end.isoformat(),
        "content": b.content,
        "summary": b.summary,
        "highlights": b.highlights,
        "impact_metrics": b.impact_metrics,
        "generated_at": b.generated_at.isoformat(),
        "viewed": b.viewed,
    }


def _serialize_impact(i: RealWorldImpact) -> dict:
    return {
        "id": str(i.id),
        "category": i.category,
        "title": i.title,
        "description": i.description,
        "impact_score": i.impact_score,
        "related_users": i.related_users,
        "related_guilds": i.related_guilds,
        "related_projects": i.related_projects,
        "evidence": i.evidence,
        "verified": i.verified,
        "occurred_at": i.occurred_at.isoformat(),
        "created_at": i.created_at.isoformat(),
    }


def _serialize_impact_metrics(m: ImpactMetric) -> dict:
    return {
        "friendships_formed": m.friendships_formed,
        "communities_built": m.communities_built,
        "people_helped": m.people_helped,
        "projects_completed": m.projects_completed,
        "volunteer_work": m.volunteer_work,
        "learning_shared": m.learning_shared,
        "collaborations": m.collaborations,
        "lives_improved": m.lives_improved,
        "mentorship_given": m.mentorship_given,
        "creative_contributions": m.creative_contributions,
        "total_impact_score": m.total_impact_score,
        "impact_level": m.impact_level,
        "last_calculated": m.last_calculated.isoformat(),
    }


def _serialize_anniversary(a: Anniversary) -> dict:
    return {
        "id": str(a.id),
        "anniversary_type": a.anniversary_type,
        "title": a.title,
        "description": a.description,
        "original_date": a.original_date.isoformat(),
        "is_annual": a.is_annual,
        "context_data": a.context_data,
        "created_at": a.created_at.isoformat(),
    }


def _serialize_milestone(m: Milestone) -> dict:
    return {
        "id": str(m.id),
        "milestone_type": m.milestone_type,
        "title": m.title,
        "description": m.description,
        "achieved_at": m.achieved_at.isoformat(),
        "context_data": m.context_data,
        "created_at": m.created_at.isoformat(),
    }


def _serialize_conversation(c: MeaningfulConversation) -> dict:
    return {
        "id": str(c.id),
        "participant_ids": c.participant_ids,
        "summary": c.summary,
        "key_insights": c.key_insights,
        "emotional_impact": c.emotional_impact,
        "occurred_at": c.occurred_at.isoformat(),
        "created_at": c.created_at.isoformat(),
    }


def _serialize_usage_session(s: UsageSession) -> dict:
    return {
        "id": str(s.id),
        "started_at": s.started_at.isoformat(),
        "ended_at": s.ended_at.isoformat() if s.ended_at else None,
        "duration_minutes": s.duration_minutes,
        "break_taken": s.break_taken,
        "break_duration_minutes": s.break_duration_minutes,
        "activities": s.activities,
        "mood_before": s.mood_before,
        "mood_after": s.mood_after,
        "reflection": s.reflection,
        "created_at": s.created_at.isoformat(),
    }


def _serialize_daily_reflection(r: DailyReflection) -> dict:
    return {
        "id": str(r.id),
        "date": r.date.isoformat(),
        "highlights": r.highlights,
        "challenges": r.challenges,
        "gratitude": r.gratitude,
        "lessons_learned": r.lessons_learned,
        "tomorrow_intention": r.tomorrow_intention,
        "mood_rating": r.mood_rating,
        "created_at": r.created_at.isoformat(),
    }


def _serialize_council_member(m: CouncilMember) -> dict:
    return {
        "id": str(m.id),
        "user_id": m.user_id,
        "username": m.user.username if m.user else None,
        "display_name": None,
        "avatar_url": None,
        "role": m.role,
        "role_display": m.get_role_display(),
        "appointed_at": m.appointed_at.isoformat(),
        "expires_at": m.expires_at.isoformat() if m.expires_at else None,
        "is_active": m.is_active,
        "responsibilities": m.responsibilities,
        "reputation_score": m.reputation_score,
    }


def _serialize_community_event(e: CommunityEvent) -> dict:
    return {
        "id": str(e.id),
        "title": e.title,
        "description": e.description,
        "event_type": e.event_type,
        "event_type_display": e.get_event_type_display(),
        "organizer_id": e.organizer_id,
        "organizer_name": e.organizer.username if e.organizer else None,
        "start_date": e.start_date.isoformat(),
        "end_date": e.end_date.isoformat(),
        "location": e.location,
        "max_participants": e.max_participants,
        "participants_count": len(e.participants),
        "requirements": e.requirements,
        "rewards": e.rewards,
        "is_public": e.is_public,
        "created_at": e.created_at.isoformat(),
    }


def _serialize_mentorship(rel: MentorshipRelationship) -> dict:
    return {
        "id": str(rel.id),
        "mentor_id": rel.mentor_id,
        "mentor_name": rel.mentor.username if rel.mentor else None,
        "mentee_id": rel.mentee_id,
        "mentee_name": rel.mentee.username if rel.mentee else None,
        "status": rel.status,
        "goals": rel.goals,
        "started_at": rel.started_at.isoformat(),
        "ended_at": rel.ended_at.isoformat() if rel.ended_at else None,
        "sessions_completed": rel.sessions_completed,
        "notes": rel.notes,
    }


def _serialize_contribution(c: Contribution) -> dict:
    return {
        "id": str(c.id),
        "contribution_type": c.contribution_type.name,
        "category": c.contribution_type.category,
        "title": c.title,
        "description": c.description,
        "points_earned": c.points_earned,
        "related_users": c.related_users,
        "related_content": c.related_content,
        "evidence": c.evidence,
        "verified": c.verified,
        "occurred_at": c.occurred_at.isoformat(),
        "created_at": c.created_at.isoformat(),
    }


def _serialize_contribution_type(ct: ContributionType) -> dict:
    return {
        "id": str(ct.id),
        "name": ct.name,
        "category": ct.category,
        "category_display": ct.get_category_display(),
        "description": ct.description,
        "base_points": ct.base_points,
        "icon": ct.icon,
    }


def _serialize_skill(s: Skill) -> dict:
    return {
        "id": str(s.id),
        "name": s.name,
        "description": s.description,
        "category": s.category,
        "difficulty": s.difficulty,
        "difficulty_display": s.get_difficulty_display(),
    }


def _serialize_user_skill(us: UserSkill) -> dict:
    return {
        "id": str(us.id),
        "skill_id": str(us.skill.id),
        "skill_name": us.skill.name,
        "category": us.skill.category,
        "difficulty": us.skill.difficulty,
        "proficiency": us.proficiency,
        "proficiency_display": us.get_proficiency_display(),
        "learned_at": us.learned_at.isoformat(),
        "last_practiced": us.last_practiced.isoformat(),
        "teaching_sessions": us.teaching_sessions,
    }


def _serialize_accessibility_preferences(prefs: AccessibilityPreference) -> dict:
    return {
        "high_contrast": prefs.high_contrast,
        "large_text": prefs.large_text,
        "reduced_motion": prefs.reduced_motion,
        "screen_reader_optimized": prefs.screen_reader_optimized,
        "keyboard_navigation": prefs.keyboard_navigation,
        "voice_control": prefs.voice_control,
        "simplified_interface": prefs.simplified_interface,
        "language": prefs.language,
        "text_size": prefs.text_size,
        "reading_guide": prefs.reading_guide,
        "focus_indicators": prefs.focus_indicators,
        "content_warnings": prefs.content_warnings,
    }


def _serialize_language_preference(lang: LanguagePreference) -> dict:
    return {
        "id": str(lang.id),
        "language_code": lang.language_code,
        "language_name": lang.language_name,
        "is_primary": lang.is_primary,
        "proficiency": lang.proficiency,
        "proficiency_display": lang.get_proficiency_display(),
    }


def _update_impact_metrics(db: Session, user: User) -> None:
    metrics = db.scalar(select(ImpactMetric).where(ImpactMetric.user_id == user.id))
    if metrics is None:
        metrics = ImpactMetric(user_id=user.id)
        db.add(metrics)

    rows = db.scalars(select(RealWorldImpact).where(RealWorldImpact.user_id == user.id)).all()
    counts: dict[str, int] = {}
    total_score = 0
    for row in rows:
        counts[row.category] = counts.get(row.category, 0) + 1
        total_score += row.impact_score

    metrics.friendships_formed = counts.get("friendship_formed", 0)
    metrics.communities_built = counts.get("community_built", 0)
    metrics.people_helped = counts.get("people_helped", 0)
    metrics.projects_completed = counts.get("project_completed", 0)
    metrics.volunteer_work = counts.get("volunteer_work", 0)
    metrics.learning_shared = counts.get("learning_shared", 0)
    metrics.collaborations = counts.get("collaboration", 0)
    metrics.lives_improved = counts.get("life_improved", 0)
    metrics.mentorship_given = counts.get("mentorship", 0)
    metrics.creative_contributions = counts.get("creative_contribution", 0)
    metrics.total_impact_score = total_score

    if total_score >= 1000:
        metrics.impact_level = "sanctuary"
    elif total_score >= 500:
        metrics.impact_level = "forest"
    elif total_score >= 200:
        metrics.impact_level = "tree"
    elif total_score >= 50:
        metrics.impact_level = "sprout"
    else:
        metrics.impact_level = "seed"
    db.commit()


def _update_contribution_metrics(db: Session, user: User) -> None:
    metrics = db.scalar(select(ContributionMetric).where(ContributionMetric.user_id == user.id))
    if metrics is None:
        metrics = ContributionMetric(user_id=user.id)
        db.add(metrics)

    rows = db.scalars(
        select(Contribution).options(joinedload(Contribution.contribution_type)).where(Contribution.user_id == user.id)
    ).all()
    counts: dict[str, int] = {}
    total_points = 0
    for row in rows:
        cat = row.contribution_type.category
        counts[cat] = counts.get(cat, 0) + 1
        total_points += row.points_earned

    metrics.helping_count = counts.get("helping", 0)
    metrics.creating_count = counts.get("creating", 0)
    metrics.teaching_count = counts.get("teaching", 0)
    metrics.organizing_count = counts.get("organizing", 0)
    metrics.supporting_count = counts.get("supporting", 0)
    metrics.innovating_count = counts.get("innovating", 0)
    metrics.total_contributions = len(rows)
    metrics.total_points = total_points

    if total_points >= 5000:
        metrics.reputation_level = "legend"
    elif total_points >= 2000:
        metrics.reputation_level = "visionary"
    elif total_points >= 1000:
        metrics.reputation_level = "leader"
    elif total_points >= 500:
        metrics.reputation_level = "teacher"
    elif total_points >= 200:
        metrics.reputation_level = "creator"
    else:
        metrics.reputation_level = "helper"
    db.commit()


# ── Living Memories ───────────────────────────────────────────────────────────

@router.get("/memories")
def list_memories(
    request: Request,
    user_id: str | None = None,
    memory_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0

    stmt = select(LivingMemory).where(LivingMemory.user_id == user.id).order_by(LivingMemory.occurred_at.desc())
    if memory_type:
        stmt = stmt.where(LivingMemory.memory_type == memory_type)
    items = db.scalars(stmt.offset(clean_offset).limit(clean_limit)).all()
    data = [_serialize_memory(m) for m in items]
    return {"memories": data, "count": len(data)}


@router.post("/memories", status_code=201)
async def create_memory(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    memory_type = body.get("memory_type")
    title = body.get("title")
    description = body.get("description")
    if not all([user_id, memory_type, title, description]):
        return JSONResponse({"error": "user_id, memory_type, title, and description are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)

    memory = LivingMemory(
        user_id=user.id,
        memory_type=memory_type,
        title=title,
        description=description,
        context_data=body.get("context_data", {}),
        occurred_at=parse_iso_datetime(body.get("occurred_at")),
    )
    db.add(memory)
    db.commit()
    db.refresh(memory)
    return {"memory": _serialize_memory(memory)}


@router.patch("/memories/{memory_id}")
async def update_memory(
    memory_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = db.get(LivingMemory, parse_uuid(memory_id, "memory_id"))
    if mem is None:
        return JSONResponse({"error": "Memory not found"}, status_code=404)
    assert_record_owner(db, current_user, mem, ("user",), getattr(request.state, "auth_payload", None))

    body = await parse_json_body(request)
    if "celebrated" in body:
        mem.celebrated = bool(body["celebrated"])
    if "title" in body:
        mem.title = body["title"]
    if "description" in body:
        mem.description = body["description"]
    db.commit()
    db.refresh(mem)
    return {"memory": _serialize_memory(mem)}


@router.delete("/memories/{memory_id}")
def delete_memory(
    memory_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mem = db.get(LivingMemory, parse_uuid(memory_id, "memory_id"))
    if mem is None:
        return JSONResponse({"error": "Memory not found"}, status_code=404)
    assert_record_owner(db, current_user, mem, ("user",), getattr(request.state, "auth_payload", None))
    db.delete(mem)
    db.commit()
    return {"success": True}


# ── Legacy Books ──────────────────────────────────────────────────────────────

@router.get("/legacy-books")
def list_legacy_books(
    request: Request,
    user_id: str | None = None,
    book_type: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = select(LegacyBook).where(LegacyBook.user_id == user.id).order_by(LegacyBook.generated_at.desc())
    if book_type:
        stmt = stmt.where(LegacyBook.book_type == book_type)
    books = db.scalars(stmt).all()
    data = [_serialize_legacy_book(b) for b in books]
    return {"legacy_books": data, "count": len(data)}


@router.post("/legacy-books", status_code=201)
async def generate_legacy_book(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    book_type = body.get("book_type", "monthly")

    today = datetime.now(timezone.utc).date()
    period_start = parse_iso_date(body.get("period_start"), today - relativedelta(months=1))
    period_end = parse_iso_date(body.get("period_end"), today)

    start_dt = datetime.combine(period_start, datetime.min.time(), tzinfo=timezone.utc)
    end_dt = datetime.combine(period_end, datetime.max.time(), tzinfo=timezone.utc)

    mems = db.scalars(
        select(LivingMemory).where(LivingMemory.user_id == user.id, LivingMemory.occurred_at >= start_dt, LivingMemory.occurred_at <= end_dt)
    ).all()
    imps = db.scalars(
        select(RealWorldImpact).where(RealWorldImpact.user_id == user.id, RealWorldImpact.occurred_at >= start_dt, RealWorldImpact.occurred_at <= end_dt)
    ).all()
    mils = db.scalars(
        select(Milestone).where(Milestone.user_id == user.id, Milestone.achieved_at >= start_dt, Milestone.achieved_at <= end_dt)
    ).all()

    im = db.scalar(select(ImpactMetric).where(ImpactMetric.user_id == user.id))
    metrics_data = _serialize_impact_metrics(im) if im else {"total_impact_score": 0, "impact_level": "seed"}

    highlights = (
        [{"type": "memory", "title": m.title, "description": m.description, "date": m.occurred_at.isoformat()} for m in mems[:10]]
        + [{"type": "impact", "title": i.title, "category": i.category, "date": i.occurred_at.isoformat()} for i in imps[:5]]
        + [{"type": "milestone", "title": ms.title, "description": ms.description, "date": ms.achieved_at.isoformat()} for ms in mils[:5]]
    )

    if book_type == "monthly":
        title = f"{user.username}'s {period_start.strftime('%B %Y')} Legacy"
    elif book_type == "annual":
        title = f"{user.username}'s {period_start.year} Annual Legacy"
    else:
        title = f"{user.username}'s Legacy Book"

    summary = (
        f"From {period_start.strftime('%B %d')} to {period_end.strftime('%B %d, %Y')}, "
        f"{user.username} experienced {len(mems)} meaningful moments, "
        f"created {len(imps)} positive impacts, and achieved {len(mils)} milestones. "
        f"Their impact level is {metrics_data.get('impact_level', 'seed').title()}."
    )
    content = {
        "period": {"start": period_start.isoformat(), "end": period_end.isoformat()},
        "memories_count": len(mems),
        "impacts_count": len(imps),
        "milestones_count": len(mils),
        "top_memories": [{"type": m.memory_type, "title": m.title, "description": m.description} for m in mems[:5]],
        "top_impacts": [{"category": i.category, "title": i.title, "score": i.impact_score} for i in imps[:5]],
    }

    book = LegacyBook(
        user_id=user.id,
        book_type=book_type,
        title=title,
        period_start=period_start,
        period_end=period_end,
        content=content,
        summary=summary,
        highlights=highlights,
        impact_metrics=metrics_data,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return {"legacy_book": _serialize_legacy_book(book)}


@router.get("/legacy-books/{book_id}")
def get_legacy_book(
    book_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    book = db.get(LegacyBook, parse_uuid(book_id, "book_id"))
    if book is None:
        return JSONResponse({"error": "Legacy book not found"}, status_code=404)
    assert_record_owner(db, current_user, book, ("user",), getattr(request.state, "auth_payload", None))
    if not book.viewed:
        book.viewed = True
        db.commit()
        db.refresh(book)
    return {"legacy_book": _serialize_legacy_book(book)}


# ── Real World Impacts ────────────────────────────────────────────────────────

@router.get("/impacts")
def list_impacts(
    request: Request,
    user_id: str | None = None,
    category: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    stmt = select(RealWorldImpact).where(RealWorldImpact.user_id == user.id).order_by(RealWorldImpact.occurred_at.desc())
    if category:
        stmt = stmt.where(RealWorldImpact.category == category)
    rows = db.scalars(stmt.offset(clean_offset).limit(clean_limit)).all()
    data = [_serialize_impact(r) for r in rows]
    return {"impacts": data, "count": len(data)}


@router.post("/impacts", status_code=201)
async def create_impact(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    category = body.get("category")
    title = body.get("title")
    description = body.get("description")
    if not all([user_id, category, title, description]):
        return JSONResponse({"error": "user_id, category, title, and description are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    impact_score = InputSanitizer.sanitize_integer(body.get("impact_score", 1), min_val=1, max_val=50) or 1

    impact = RealWorldImpact(
        user_id=user.id,
        category=category,
        title=title,
        description=description,
        impact_score=impact_score,
        related_users=body.get("related_users", []),
        related_guilds=body.get("related_guilds", []),
        related_projects=body.get("related_projects", []),
        evidence=body.get("evidence", {}),
        occurred_at=parse_iso_datetime(body.get("occurred_at")),
    )
    db.add(impact)
    db.commit()
    db.refresh(impact)
    _update_impact_metrics(db, user)
    return {"impact": _serialize_impact(impact)}


@router.get("/impacts/metrics/{user_id}")
def get_impact_metrics(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    metrics = db.scalar(select(ImpactMetric).where(ImpactMetric.user_id == user.id))
    if metrics is None:
        metrics = ImpactMetric(user_id=user.id)
        db.add(metrics)
        db.commit()
        return {"impact_metrics": {"total_impact_score": 0, "impact_level": "seed"}}
    return {"impact_metrics": _serialize_impact_metrics(metrics)}


# ── Anniversaries, Milestones, Conversations & Dashboard ──────────────────────

@router.get("/anniversaries")
def list_anniversaries(
    request: Request,
    user_id: str | None = None,
    upcoming: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(select(Anniversary).where(Anniversary.user_id == user.id).order_by(Anniversary.original_date.asc())).all()
    if upcoming:
        today = datetime.now(timezone.utc).date()
        thirty = today + timedelta(days=30)
        rows = [a for a in rows if a.original_date.replace(year=today.year) >= today and a.original_date.replace(year=today.year) <= thirty]
    data = [_serialize_anniversary(a) for a in rows]
    return {"anniversaries": data, "count": len(data)}


@router.post("/anniversaries", status_code=201)
async def create_anniversary(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    anniversary_type = body.get("anniversary_type")
    title = body.get("title")
    description = body.get("description")
    original_date_raw = body.get("original_date")
    if not all([user_id, anniversary_type, title, description, original_date_raw]):
        return JSONResponse({"error": "user_id, anniversary_type, title, description, and original_date are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    try:
        orig_date = datetime.fromisoformat(str(original_date_raw)).date()
    except ValueError:
        return JSONResponse({"error": "Invalid date format"}, status_code=400)
    ann = Anniversary(
        user_id=user.id,
        anniversary_type=anniversary_type,
        title=title,
        description=description,
        original_date=orig_date,
        is_annual=bool(body.get("is_annual", True)),
        context_data=body.get("context_data", {}),
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)
    return {"anniversary": _serialize_anniversary(ann)}


@router.get("/milestones")
def list_milestones(
    request: Request,
    user_id: str | None = None,
    milestone_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    stmt = select(Milestone).where(Milestone.user_id == user.id).order_by(Milestone.achieved_at.desc())
    if milestone_type:
        stmt = stmt.where(Milestone.milestone_type == milestone_type)
    rows = db.scalars(stmt.offset(clean_offset).limit(clean_limit)).all()
    data = [_serialize_milestone(m) for m in rows]
    return {"milestones": data, "count": len(data)}


@router.post("/milestones", status_code=201)
async def create_milestone(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    milestone_type = body.get("milestone_type")
    title = body.get("title")
    description = body.get("description")
    if not all([user_id, milestone_type, title, description]):
        return JSONResponse({"error": "user_id, milestone_type, title, and description are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    ms = Milestone(
        user_id=user.id,
        milestone_type=milestone_type,
        title=title,
        description=description,
        achieved_at=parse_iso_datetime(body.get("achieved_at")),
        context_data=body.get("context_data", {}),
    )
    db.add(ms)
    db.commit()
    db.refresh(ms)
    return {"milestone": _serialize_milestone(ms)}


@router.get("/conversations")
def list_conversations(
    request: Request,
    user_id: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    rows = db.scalars(
        select(MeaningfulConversation)
        .where(MeaningfulConversation.user_id == user.id)
        .order_by(MeaningfulConversation.occurred_at.desc())
        .offset(clean_offset)
        .limit(clean_limit)
    ).all()
    data = [_serialize_conversation(c) for c in rows]
    return {"conversations": data, "count": len(data)}


@router.post("/conversations", status_code=201)
async def create_conversation(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    summary = body.get("summary")
    emotional_impact = body.get("emotional_impact")
    if not all([user_id, summary, emotional_impact]):
        return JSONResponse({"error": "user_id, summary, and emotional_impact are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    conv = MeaningfulConversation(
        user_id=user.id,
        participant_ids=body.get("participant_ids", []),
        summary=summary,
        key_insights=body.get("key_insights", []),
        emotional_impact=emotional_impact,
        occurred_at=parse_iso_datetime(body.get("occurred_at")),
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return {"conversation": _serialize_conversation(conv)}


@router.get("/dashboard/memory/{user_id}")
def get_memory_dashboard(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    mems = db.scalars(select(LivingMemory).where(LivingMemory.user_id == user.id).order_by(LivingMemory.occurred_at.desc()).limit(10)).all()
    today = datetime.now(timezone.utc).date()
    anns = [
        a
        for a in db.scalars(select(Anniversary).where(Anniversary.user_id == user.id)).all()
        if a.original_date.month >= today.month and a.original_date.day >= today.day
    ][:5]
    mils = db.scalars(select(Milestone).where(Milestone.user_id == user.id).order_by(Milestone.achieved_at.desc()).limit(5)).all()
    im = db.scalar(select(ImpactMetric).where(ImpactMetric.user_id == user.id))
    imps = db.scalars(select(RealWorldImpact).where(RealWorldImpact.user_id == user.id).order_by(RealWorldImpact.occurred_at.desc()).limit(5)).all()
    books = db.scalars(select(LegacyBook).where(LegacyBook.user_id == user.id).order_by(LegacyBook.generated_at.desc()).limit(5)).all()

    return {
        "recent_memories": [_serialize_memory(m) for m in mems],
        "upcoming_anniversaries": [_serialize_anniversary(a) for a in anns],
        "recent_milestones": [_serialize_milestone(m) for m in mils],
        "impact_metrics": _serialize_impact_metrics(im) if im else {"total_impact_score": 0, "impact_level": "seed"},
        "recent_impacts": [_serialize_impact(i) for i in imps],
        "legacy_books": [_serialize_legacy_book(b) for b in books],
    }


# ── Time Well Spent ───────────────────────────────────────────────────────────

@router.get("/usage-sessions")
def list_usage_sessions(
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
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 30
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    rows = db.scalars(
        select(UsageSession).where(UsageSession.user_id == user.id).order_by(UsageSession.started_at.desc()).offset(clean_offset).limit(clean_limit)
    ).all()
    data = [_serialize_usage_session(s) for s in rows]
    return {"sessions": data, "count": len(data)}


@router.post("/usage-sessions", status_code=201)
async def create_usage_session(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    ended_raw = body.get("ended_at")
    ended_dt = parse_iso_datetime(ended_raw) if ended_raw else None
    sess = UsageSession(
        user_id=user.id,
        started_at=parse_iso_datetime(body.get("started_at")),
        ended_at=ended_dt,
        duration_minutes=int(body.get("duration_minutes", 0) or 0),
        break_taken=bool(body.get("break_taken", False)),
        break_duration_minutes=int(body.get("break_duration_minutes", 0) or 0),
        activities=body.get("activities", []),
        mood_before=body.get("mood_before"),
        mood_after=body.get("mood_after"),
        reflection=body.get("reflection"),
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return {"session": _serialize_usage_session(sess)}


@router.get("/daily-reflections")
def list_daily_reflections(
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
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 30
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    rows = db.scalars(
        select(DailyReflection).where(DailyReflection.user_id == user.id).order_by(DailyReflection.date.desc()).offset(clean_offset).limit(clean_limit)
    ).all()
    data = [_serialize_daily_reflection(r) for r in rows]
    return {"reflections": data, "count": len(data)}


@router.post("/daily-reflections")
async def upsert_daily_reflection(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    date_raw = body.get("date")
    if not user_id or not date_raw:
        return JSONResponse({"error": "user_id and date are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    try:
        date_obj = datetime.fromisoformat(str(date_raw)).date()
    except ValueError:
        return JSONResponse({"error": "Invalid date format"}, status_code=400)

    existing = db.scalar(select(DailyReflection).where(DailyReflection.user_id == user.id, DailyReflection.date == date_obj))
    created = existing is None
    if existing is None:
        existing = DailyReflection(user_id=user.id, date=date_obj)
        db.add(existing)
    existing.highlights = body.get("highlights", [])
    existing.challenges = body.get("challenges", [])
    existing.gratitude = body.get("gratitude")
    existing.lessons_learned = body.get("lessons_learned")
    existing.tomorrow_intention = body.get("tomorrow_intention")
    existing.mood_rating = body.get("mood_rating")
    db.commit()
    db.refresh(existing)
    return JSONResponse({"reflection": _serialize_daily_reflection(existing)}, status_code=201 if created else 200)


# ── Council, Events & Mentorship ──────────────────────────────────────────────

@router.get("/council-members")
def list_council_members(
    role: str | None = None,
    active_only: bool = True,
    limit: int = 50,
    offset: int = 0,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    stmt = select(CouncilMember).options(joinedload(CouncilMember.user)).order_by(CouncilMember.appointed_at.desc())
    if role:
        stmt = stmt.where(CouncilMember.role == role)
    if active_only:
        stmt = stmt.where(CouncilMember.is_active.is_(True))
    total = int(db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0)
    items = db.scalars(stmt.offset(clean_offset).limit(clean_limit)).all()
    data = [_serialize_council_member(m) for m in items]
    return {"council_members": data, "count": len(data), "total": total}


@router.post("/council-members", status_code=201)
async def appoint_council_member(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    if not AuthorizationManager.has_role(db, current_user, "admin", payload):
        return JSONResponse({"error": "Only administrators can appoint council members"}, status_code=403)
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    role = body.get("role")
    if not user_id or not role:
        return JSONResponse({"error": "user_id and role are required"}, status_code=400)
    target = resolve_user_identifier(db, user_id)
    if target is None:
        return JSONResponse({"error": "User not found"}, status_code=404)
    expires_dt = parse_iso_datetime(body.get("expires_at")) if body.get("expires_at") else None
    member = CouncilMember(
        user_id=target.id,
        role=role,
        responsibilities=body.get("responsibilities", []),
        expires_at=expires_dt,
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return {"council_member": _serialize_council_member(member)}


@router.get("/community-events")
def list_community_events(
    request: Request,
    event_type: str | None = None,
    upcoming: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(CommunityEvent).options(joinedload(CommunityEvent.organizer), joinedload(CommunityEvent.participants))
    if event_type:
        stmt = stmt.where(CommunityEvent.event_type == event_type)
    if upcoming:
        stmt = stmt.where(CommunityEvent.start_date >= datetime.now(timezone.utc))
    stmt = stmt.order_by(CommunityEvent.start_date.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_community_event(e) for e in items]
    return {"events": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/community-events", status_code=201)
async def create_community_event(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    title = body.get("title")
    description = body.get("description")
    event_type = body.get("event_type")
    start_date = body.get("start_date")
    end_date = body.get("end_date")
    if not all([title, description, event_type, start_date, end_date]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)

    organizer_id = body.get("organizer_id")
    if organizer_id not in (None, ""):
        claimed = resolve_user_identifier(db, organizer_id)
        if claimed is None or (
            claimed.id != current_user.id
            and not AuthorizationManager.has_role(db, current_user, "admin", getattr(request.state, "auth_payload", None))
        ):
            return JSONResponse({"error": "Cannot create an event on behalf of another user"}, status_code=403)
        organizer = claimed
    else:
        organizer = current_user

    try:
        start_dt = datetime.fromisoformat(str(start_date))
        end_dt = datetime.fromisoformat(str(end_date))
    except ValueError:
        return JSONResponse({"error": "Invalid date format"}, status_code=400)

    event = CommunityEvent(
        title=title,
        description=description,
        event_type=event_type,
        organizer_id=organizer.id,
        start_date=start_dt,
        end_date=end_dt,
        location=body.get("location"),
        max_participants=body.get("max_participants"),
        requirements=body.get("requirements", []),
        rewards=body.get("rewards", []),
        is_public=bool(body.get("is_public", True)),
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return {"event": _serialize_community_event(event)}


@router.get("/mentorship-relationships")
def list_mentorships(
    request: Request,
    user_id: str | None = None,
    role: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = select(MentorshipRelationship).options(
        joinedload(MentorshipRelationship.mentor), joinedload(MentorshipRelationship.mentee)
    )
    if role == "mentor":
        stmt = stmt.where(MentorshipRelationship.mentor_id == user.id)
    elif role == "mentee":
        stmt = stmt.where(MentorshipRelationship.mentee_id == user.id)
    else:
        stmt = stmt.where(or_(MentorshipRelationship.mentor_id == user.id, MentorshipRelationship.mentee_id == user.id))
    rels = db.scalars(stmt.order_by(MentorshipRelationship.started_at.desc())).all()
    data = [_serialize_mentorship(r) for r in rels]
    return {"relationships": data, "count": len(data)}


@router.post("/mentorship-relationships", status_code=201)
async def create_mentorship(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    mentor_id = body.get("mentor_id")
    mentee_id = body.get("mentee_id")
    if not mentor_id or not mentee_id:
        return JSONResponse({"error": "mentor_id and mentee_id are required"}, status_code=400)
    mentor = resolve_user_identifier(db, mentor_id)
    mentee = resolve_user_identifier(db, mentee_id)
    if mentor is None or mentee is None:
        return JSONResponse({"error": "Mentor or mentee not found"}, status_code=404)
    if current_user.id not in (mentor.id, mentee.id) and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    exists = db.scalar(
        select(MentorshipRelationship.id).where(
            MentorshipRelationship.mentor_id == mentor.id, MentorshipRelationship.mentee_id == mentee.id
        )
    )
    if exists is not None:
        return JSONResponse({"error": "Mentorship relationship already exists"}, status_code=400)
    rel = MentorshipRelationship(mentor_id=mentor.id, mentee_id=mentee.id, goals=body.get("goals", []))
    db.add(rel)
    db.commit()
    db.refresh(rel)
    return {"relationship": _serialize_mentorship(rel)}


# ── Contributions & Skills ────────────────────────────────────────────────────

@router.get("/contributions")
def list_contributions(
    request: Request,
    user_id: str | None = None,
    category: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    stmt = (
        select(Contribution)
        .options(joinedload(Contribution.contribution_type))
        .where(Contribution.user_id == user.id)
        .order_by(Contribution.occurred_at.desc())
    )
    if category:
        stmt = stmt.join(Contribution.contribution_type).where(ContributionType.category == category)
    rows = db.scalars(stmt.offset(clean_offset).limit(clean_limit)).all()
    data = [_serialize_contribution(c) for c in rows]
    return {"contributions": data, "count": len(data)}


@router.post("/contributions", status_code=201)
async def create_contribution(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    ct_id = body.get("contribution_type_id")
    title = body.get("title")
    description = body.get("description")
    points_raw = body.get("points_earned")
    if not all([user_id, ct_id, title, description, points_raw]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    ct = db.get(ContributionType, parse_uuid(ct_id, "contribution_type_id"))
    if ct is None:
        return JSONResponse({"error": "Contribution type not found"}, status_code=404)
    max_points = max(1, ct.base_points * 2)
    points_earned = InputSanitizer.sanitize_integer(points_raw, min_val=1, max_val=max_points) or ct.base_points
    c = Contribution(
        user_id=user.id,
        contribution_type_id=ct.id,
        title=title,
        description=description,
        points_earned=points_earned,
        related_users=body.get("related_users", []),
        related_content=body.get("related_content", {}),
        evidence=body.get("evidence", {}),
        occurred_at=parse_iso_datetime(body.get("occurred_at")),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    _update_contribution_metrics(db, user)
    return {"contribution": _serialize_contribution(c)}


@router.get("/contributions/metrics/{user_id}")
def get_contribution_metrics(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    m = db.scalar(select(ContributionMetric).where(ContributionMetric.user_id == user.id))
    if m is None:
        return {"contribution_metrics": {"total_contributions": 0, "total_points": 0, "reputation_level": "helper"}}
    return {
        "contribution_metrics": {
            "helping_count": m.helping_count,
            "creating_count": m.creating_count,
            "teaching_count": m.teaching_count,
            "organizing_count": m.organizing_count,
            "supporting_count": m.supporting_count,
            "innovating_count": m.innovating_count,
            "total_contributions": m.total_contributions,
            "total_points": m.total_points,
            "reputation_level": m.reputation_level,
        }
    }


@router.get("/contribution-types")
def list_contribution_types(_current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(ContributionType).where(ContributionType.is_active.is_(True))).all()
    data = [_serialize_contribution_type(ct) for ct in rows]
    return {"contribution_types": data, "count": len(data)}


@router.get("/skills")
def list_skills(
    request: Request,
    category: str | None = None,
    difficulty: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Skill).order_by(Skill.category, Skill.name)
    if category:
        stmt = stmt.where(Skill.category == category)
    if difficulty:
        stmt = stmt.where(Skill.difficulty == difficulty)
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=50)
    data = [_serialize_skill(s) for s in items]
    return {"skills": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/skills", status_code=201)
async def create_skill(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not AuthorizationManager.has_any_role(db, current_user, ("council", "admin", "superadmin"), getattr(request.state, "auth_payload", None)):
        return JSONResponse({"error": "Insufficient permissions"}, status_code=403)
    body = await parse_json_body(request)
    name, description, category, difficulty = body.get("name"), body.get("description"), body.get("category"), body.get("difficulty")
    if not all([name, description, category, difficulty]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    skill = Skill(name=name, description=description, category=category, difficulty=difficulty)
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return {"skill": _serialize_skill(skill)}


@router.get("/user-skills")
def list_user_skills(
    request: Request,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(
        select(UserSkill).options(joinedload(UserSkill.skill)).where(UserSkill.user_id == user.id).order_by(UserSkill.last_practiced.desc())
    ).all()
    data = [_serialize_user_skill(us) for us in rows]
    return {"user_skills": data, "count": len(data)}


@router.post("/user-skills")
async def add_user_skill(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    skill_id = body.get("skill_id")
    if not user_id or not skill_id:
        return JSONResponse({"error": "user_id and skill_id are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    skill = db.get(Skill, parse_uuid(skill_id, "skill_id"))
    if skill is None:
        return JSONResponse({"error": "Skill not found"}, status_code=404)
    us = db.scalar(
        select(UserSkill).options(joinedload(UserSkill.skill)).where(UserSkill.user_id == user.id, UserSkill.skill_id == skill.id)
    )
    created = us is None
    if us is None:
        us = UserSkill(user_id=user.id, skill_id=skill.id, proficiency=body.get("proficiency", "learning"))
        db.add(us)
        db.commit()
        db.refresh(us)
    return JSONResponse({"user_skill": _serialize_user_skill(us)}, status_code=201 if created else 200)


# ── Accessibility & Language Preferences ──────────────────────────────────────

@router.get("/accessibility-preferences")
def get_accessibility_preferences(
    request: Request,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    prefs = db.scalar(select(AccessibilityPreference).where(AccessibilityPreference.user_id == user.id))
    if prefs is None:
        prefs = AccessibilityPreference(user_id=user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return {"accessibility_preferences": _serialize_accessibility_preferences(prefs)}


@router.post("/accessibility-preferences")
async def update_accessibility_preferences(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    prefs = db.scalar(select(AccessibilityPreference).where(AccessibilityPreference.user_id == user.id))
    if prefs is None:
        prefs = AccessibilityPreference(user_id=user.id)
        db.add(prefs)
    for field in (
        "high_contrast", "large_text", "reduced_motion", "screen_reader_optimized",
        "keyboard_navigation", "voice_control", "simplified_interface",
        "language", "text_size", "reading_guide", "focus_indicators", "content_warnings",
    ):
        if field in body:
            setattr(prefs, field, body[field])
    db.commit()
    db.refresh(prefs)
    return {"accessibility_preferences": _serialize_accessibility_preferences(prefs)}


@router.get("/language-preferences")
def list_language_preferences(
    request: Request,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    rows = db.scalars(
        select(LanguagePreference).where(LanguagePreference.user_id == user.id).order_by(LanguagePreference.is_primary.desc())
    ).all()
    data = [_serialize_language_preference(l) for l in rows]
    return {"language_preferences": data, "count": len(data)}


@router.post("/language-preferences")
async def upsert_language_preference(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    language_code = body.get("language_code")
    language_name = body.get("language_name")
    if not user_id or not language_code or not language_name:
        return JSONResponse({"error": "user_id, language_code, and language_name are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    is_primary = bool(body.get("is_primary", False))
    if is_primary:
        db.execute(
            update(LanguagePreference)
            .where(LanguagePreference.user_id == user.id, LanguagePreference.is_primary.is_(True))
            .values(is_primary=False)
        )
    lang = db.scalar(
        select(LanguagePreference).where(
            LanguagePreference.user_id == user.id, LanguagePreference.language_code == language_code
        )
    )
    created = lang is None
    if lang is None:
        lang = LanguagePreference(
            user_id=user.id,
            language_code=language_code,
            language_name=language_name,
            is_primary=is_primary,
            proficiency=body.get("proficiency", "conversational"),
        )
        db.add(lang)
    db.commit()
    db.refresh(lang)
    return JSONResponse({"language_preference": _serialize_language_preference(lang)}, status_code=201 if created else 200)

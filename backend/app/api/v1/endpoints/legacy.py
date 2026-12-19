# Developer: Nawfal Aadil S (Co-Founder)
"""Legacy Projects, Wisdom Teachings, Community Rituals, Traditions, Festivals, Remembrance, Missions, and Culture endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import AuthorizationManager, InputSanitizer, get_current_user, require_any_role
from app.db.session import get_db
from app.models.legacy import (
    CollaborativeMission,
    CommunityRitual,
    KingdomCulture,
    KingdomTradition,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    RemembranceEvent,
    RitualParticipation,
    SeasonalFestival,
    WelcomeCeremony,
    WisdomTeaching,
)
from app.models.memory import MentorshipRelationship
from app.models.user import User, UserPrivacyPreference
from app.services.legacy_overview_service import build_personal_legacy_overview
from app.services.supabase_service import resolve_user_identifier
from app.utils.helpers import parse_iso_datetime, parse_json_body, parse_uuid, resolve_authorized_user
from app.utils.pagination import paginate_query

router = APIRouter(tags=["Legacy & Rituals"])
logger = logging.getLogger("cassie")


def _get_or_create_member_legacy(db: Session, user_id: int) -> MemberLegacy:
    ml = db.scalar(select(MemberLegacy).options(joinedload(MemberLegacy.user)).where(MemberLegacy.user_id == user_id))
    if ml is None:
        ml = MemberLegacy(user_id=user_id)
        db.add(ml)
        db.commit()
        db.refresh(ml)
    return ml


def _serialize_legacy_project(p: LegacyProject) -> dict:
    return {
        "id": str(p.id),
        "creator_id": p.creator_id,
        "creator_username": p.creator.username if p.creator else None,
        "title": p.title,
        "description": p.description,
        "project_type": p.project_type,
        "project_type_display": p.get_project_type_display(),
        "status": p.status,
        "status_display": p.get_status_display(),
        "content": p.content,
        "artifacts": p.artifacts,
        "documentation": p.documentation,
        "beneficiaries": p.beneficiaries,
        "lives_touched": p.lives_touched,
        "contributions_inspired": p.contributions_inspired,
        "total_impact_score": p.total_impact_score,
        "times_used": p.times_used,
        "times_accessed": p.times_accessed,
        "ratings": p.ratings,
        "testimonials": p.testimonials,
        "stewards": [{"id": u.id, "username": u.username} for u in p.stewards],
        "successor_id": p.successor_id,
        "successor_username": p.successor.username if p.successor else None,
        "started_at": p.started_at.isoformat(),
        "established_at": p.established_at.isoformat() if p.established_at else None,
        "last_updated": p.last_updated.isoformat(),
        "is_active": p.is_active,
        "is_public": p.is_public,
        "created_at": p.created_at.isoformat(),
    }


def _serialize_wisdom_teaching(t: WisdomTeaching) -> dict:
    return {
        "id": str(t.id),
        "teacher_id": t.teacher_id,
        "teacher_username": t.teacher.username if t.teacher else None,
        "title": t.title,
        "description": t.description,
        "teaching_type": t.teaching_type,
        "teaching_type_display": t.get_teaching_type_display(),
        "content": t.content,
        "examples": t.examples,
        "applications": t.applications,
        "related_teachings": [str(rt.id) for rt in t.related_teachings],
        "context": t.context,
        "source_experience": t.source_experience,
        "students": t.students,
        "times_accessed": t.times_accessed,
        "transformations": t.transformations,
        "is_featured": t.is_featured,
        "is_timeless": t.is_timeless,
        "taught_at": t.taught_at.isoformat(),
        "created_at": t.created_at.isoformat(),
    }


def _serialize_community_ritual(r: CommunityRitual) -> dict:
    return {
        "id": str(r.id),
        "title": r.title,
        "description": r.description,
        "ritual_type": r.ritual_type,
        "ritual_type_display": r._display_for("ritual_type"),
        "frequency": r.frequency,
        "frequency_display": r._display_for("frequency"),
        "purpose": r.purpose,
        "meaning": r.meaning,
        "symbolism": r.symbolism,
        "activities": r.activities,
        "participants_roles": r.participants_roles,
        "requirements": r.requirements,
        "duration_minutes": r.duration_minutes,
        "organizer_id": r.organizer_id,
        "organizer_username": r.organizer.username if r.organizer else None,
        "co_organizers": [{"id": u.id, "username": u.username} for u in r.co_organizers],
        "participants_count": len(r.participants),
        "scheduled_at": r.scheduled_at.isoformat() if r.scheduled_at else None,
        "started_at": r.started_at.isoformat() if r.started_at else None,
        "ended_at": r.ended_at.isoformat() if r.ended_at else None,
        "attendance_count": r.attendance_count,
        "memories_created": r.memories_created,
        "community_bond_score": r.community_bond_score,
        "is_tradition": r.is_tradition,
        "times_held": r.times_held,
        "legacy_impact": r.legacy_impact,
        "created_at": r.created_at.isoformat(),
        "updated_at": r.updated_at.isoformat(),
    }


def _serialize_ritual_participation(p: RitualParticipation) -> dict:
    return {
        "id": str(p.id),
        "ritual_id": str(p.ritual_id),
        "ritual_title": p.ritual.title if p.ritual else None,
        "user_id": p.user_id,
        "username": p.user.username if p.user else None,
        "role": p.role,
        "role_display": p._display_for("role"),
        "attended": p.attended,
        "contribution": p.contribution,
        "reflection": p.reflection,
        "personal_meaning_score": p.personal_meaning_score,
        "connection_feeling": p.connection_feeling,
        "memory_created": p.memory_created,
        "would_recommend": p.would_recommend,
        "feedback": p.feedback,
        "participated_at": p.participated_at.isoformat(),
        "created_at": p.created_at.isoformat(),
    }


def _serialize_tradition(t: KingdomTradition) -> dict:
    return {
        "id": str(t.id),
        "name": t.name,
        "description": t.description,
        "tradition_type": t.tradition_type,
        "tradition_type_display": t.get_tradition_type_display(),
        "origin_story": t.origin_story,
        "meaning": t.meaning,
        "significance": t.significance,
        "how_to_practice": t.how_to_practice,
        "when_to_practice": t.when_to_practice,
        "where_to_practice": t.where_to_practice,
        "participants_count": t.participants_count,
        "practitioners": [{"id": u.id, "username": u.username} for u in t.practitioners],
        "is_active": t.is_active,
        "is_core": t.is_core,
        "generations_practiced": t.generations_practiced,
        "created_at": t.created_at.isoformat(),
        "updated_at": t.updated_at.isoformat(),
    }


def _serialize_graduation(g: MentorshipGraduation) -> dict:
    return {
        "id": str(g.id),
        "mentor_id": g.mentor_id,
        "mentor_username": g.mentor.username if g.mentor else None,
        "mentee_id": g.mentee_id,
        "mentee_username": g.mentee.username if g.mentee else None,
        "mentorship_relationship_id": str(g.mentorship_relationship_id),
        "duration_days": g.duration_days,
        "skills_learned": g.skills_learned,
        "goals_achieved": g.goals_achieved,
        "transformations": g.transformations,
        "ceremony_held": g.ceremony_held,
        "ceremony_details": g.ceremony_details,
        "witnesses": [{"id": u.id, "username": u.username} for u in g.witnesses],
        "mentee_became_mentor": g.mentee_became_mentor,
        "legacy_impact": g.legacy_impact,
        "graduated_at": g.graduated_at.isoformat(),
        "created_at": g.created_at.isoformat(),
    }


def _serialize_welcome_ceremony(c: WelcomeCeremony) -> dict:
    return {
        "id": str(c.id),
        "new_member_id": c.new_member_id,
        "new_member_username": c.new_member.username if c.new_member else None,
        "ceremony_name": c.ceremony_name,
        "description": c.description,
        "activities": c.activities,
        "hosts": [{"id": u.id, "username": u.username} for u in c.hosts],
        "witnesses": [{"id": u.id, "username": u.username} for u in c.witnesses],
        "companions_matched": [{"id": u.id, "username": u.username} for u in c.companions_matched],
        "gifts_given": c.gifts_given,
        "blessings": c.blessings,
        "wisdom_shared": [{"id": str(w.id), "title": w.title} for w in c.wisdom_shared],
        "belonging_score": c.belonging_score,
        "connections_made": c.connections_made,
        "first_friend_id": c.first_friend_id,
        "first_friend_username": c.first_friend.username if c.first_friend else None,
        "memory_created": c.memory_created,
        "kingdom_welcomes": c.kingdom_welcomes,
        "celebrated_at": c.celebrated_at.isoformat(),
        "created_at": c.created_at.isoformat(),
    }


def _serialize_festival(f: SeasonalFestival) -> dict:
    return {
        "id": str(f.id),
        "title": f.title,
        "festival_type": f.festival_type,
        "festival_type_display": f.get_festival_type_display(),
        "description": f.description,
        "theme": f.theme,
        "lore": f.lore,
        "activities": f.activities,
        "quests": f.quests,
        "rewards": f.rewards,
        "organizers": [{"id": u.id, "username": u.username} for u in f.organizers],
        "participants_count": len(f.participants),
        "season": f.season,
        "year": f.year,
        "started_at": f.started_at.isoformat(),
        "ended_at": f.ended_at.isoformat() if f.ended_at else None,
        "attendance_count": f.attendance_count,
        "community_bond_score": f.community_bond_score,
        "memories_created": f.memories_created,
        "traditions_established": f.traditions_established,
        "is_annual": f.is_annual,
        "times_celebrated": f.times_celebrated,
        "created_at": f.created_at.isoformat(),
        "updated_at": f.updated_at.isoformat(),
    }


def _serialize_remembrance(e: RemembranceEvent) -> dict:
    return {
        "id": str(e.id),
        "title": e.title,
        "remembrance_type": e.remembrance_type,
        "remembrance_type_display": e._display_for("remembrance_type"),
        "description": e.description,
        "honoree_id": e.honoree_id,
        "honoree_username": e.honoree.username if e.honoree else None,
        "significance": e.significance,
        "activities": e.activities,
        "stories_shared": e.stories_shared,
        "memories_shared": e.memories_shared,
        "organizer_id": e.organizer_id,
        "organizer_username": e.organizer.username if e.organizer else None,
        "participants_count": len(e.participants),
        "occurred_at": e.occurred_at.isoformat(),
        "remembered_at": e.remembered_at.isoformat(),
        "emotional_impact": e.emotional_impact,
        "is_annual": e.is_annual,
        "times_remembered": e.times_remembered,
        "created_at": e.created_at.isoformat(),
    }


def _serialize_mission(m: CollaborativeMission) -> dict:
    return {
        "id": str(m.id),
        "title": m.title,
        "description": m.description,
        "mission_type": m.mission_type,
        "mission_type_display": m._display_for("mission_type"),
        "status": m.status,
        "status_display": m._display_for("status"),
        "objectives": m.objectives,
        "requirements": m.requirements,
        "rewards": m.rewards,
        "mission_leader_id": m.mission_leader_id,
        "mission_leader_username": m.mission_leader.username if m.mission_leader else None,
        "participants_count": len(m.participants),
        "teams": m.teams,
        "progress_percentage": m.progress_percentage,
        "milestones_completed": m.milestones_completed,
        "contributions": m.contributions,
        "total_contributions": m.total_contributions,
        "community_impact_score": m.community_impact_score,
        "started_at": m.started_at.isoformat() if m.started_at else None,
        "completed_at": m.completed_at.isoformat() if m.completed_at else None,
        "deadline": m.deadline.isoformat() if m.deadline else None,
        "is_legendary": m.is_legendary,
        "legacy_impact": m.legacy_impact,
        "created_at": m.created_at.isoformat(),
        "updated_at": m.updated_at.isoformat(),
    }


def _serialize_culture(c: KingdomCulture) -> dict:
    return {
        "id": str(c.id),
        "name": c.name,
        "aspect_type": c.aspect_type,
        "aspect_type_display": c._display_for("aspect_type"),
        "description": c.description,
        "meaning": c.meaning,
        "origin": c.origin,
        "how_to_embrace": c.how_to_embrace,
        "examples": c.examples,
        "practitioners": [{"id": u.id, "username": u.username} for u in c.practitioners],
        "adoption_count": c.adoption_count,
        "is_core": c.is_core,
        "is_evolving": c.is_evolving,
        "evolution_history": c.evolution_history,
        "established_at": c.established_at.isoformat(),
        "last_evolved": c.last_evolved.isoformat(),
        "created_at": c.created_at.isoformat(),
    }


def _serialize_member_legacy(l: MemberLegacy) -> dict:
    return {
        "id": str(l.id),
        "user_id": l.user_id,
        "username": l.user.username if l.user else None,
        "creations_count": l.creations_count,
        "teachings_count": l.teachings_count,
        "mentorship_count": l.mentorship_count,
        "friendships_formed": l.friendships_formed,
        "lives_touched": l.lives_touched,
        "active_legacy_projects": l.active_legacy_projects,
        "completed_legacy_projects": l.completed_legacy_projects,
        "legacy_projects_inherited": l.legacy_projects_inherited,
        "wisdom_teachings_count": l.wisdom_teachings_count,
        "wisdom_impact_score": l.wisdom_impact_score,
        "traditions_established": l.traditions_established,
        "traditions_practiced": l.traditions_practiced,
        "total_impact_score": l.total_impact_score,
        "kingdom_contributions": l.kingdom_contributions,
        "legacy_level": l.legacy_level,
        "legacy_level_display": l._display_for("legacy_level"),
        "legacy_story": l.legacy_story,
        "epitaph": l.epitaph,
        "joined_at": l.joined_at.isoformat(),
        "legacy_established_at": l.legacy_established_at.isoformat() if l.legacy_established_at else None,
        "last_legacy_activity": l.last_legacy_activity.isoformat() if l.last_legacy_activity else None,
        "created_at": l.created_at.isoformat(),
        "updated_at": l.updated_at.isoformat(),
    }


@router.get("/legacy-projects")
def list_legacy_projects(
    project_type: str | None = None,
    status: str | None = None,
    creator_id: str | None = None,
    search: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(LegacyProject)
        .options(joinedload(LegacyProject.creator), joinedload(LegacyProject.successor), joinedload(LegacyProject.stewards))
        .where(LegacyProject.is_active.is_(True), LegacyProject.is_public.is_(True))
    )
    if project_type:
        stmt = stmt.where(LegacyProject.project_type == project_type)
    if status:
        stmt = stmt.where(LegacyProject.status == status)
    if creator_id:
        u = resolve_user_identifier(db, creator_id)
        if u is not None:
            stmt = stmt.where(LegacyProject.creator_id == u.id)
    if search:
        pat = f"%{search}%"
        stmt = stmt.where(or_(LegacyProject.title.ilike(pat), LegacyProject.description.ilike(pat)))
    rows = db.scalars(stmt.order_by(LegacyProject.total_impact_score.desc(), LegacyProject.created_at.desc())).unique().all()
    data = [_serialize_legacy_project(p) for p in rows]
    return {"legacy_projects": data, "count": len(data)}


@router.post("/legacy-projects", status_code=201)
async def create_legacy_project(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    creator_id = body.get("creator_id")
    title, description, project_type = body.get("title"), body.get("description"), body.get("project_type")
    if not all([title, description, project_type]):
        return JSONResponse({"error": "title, description, and project_type are required"}, status_code=400)
    if creator_id not in (None, ""):
        claimed = resolve_user_identifier(db, creator_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "Cannot create a legacy project on behalf of another user"}, status_code=403)
    project = LegacyProject(
        creator_id=current_user.id,
        title=title,
        description=description,
        project_type=project_type,
        content=body.get("content", {}),
        artifacts=body.get("artifacts", []),
    )
    db.add(project)
    legacy = _get_or_create_member_legacy(db, current_user.id)
    legacy.active_legacy_projects += 1
    db.commit()
    db.refresh(project)
    return {"legacy_project": _serialize_legacy_project(project)}


@router.get("/legacy/overview")
def get_personal_legacy_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return real DB-computed Personal Legacy progression, achievements, milestones, collections, and timeline."""
    return build_personal_legacy_overview(db, current_user)


@router.get("/legacy-projects/{project_id}")
def get_legacy_project(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.scalar(
        select(LegacyProject)
        .options(joinedload(LegacyProject.creator), joinedload(LegacyProject.successor), joinedload(LegacyProject.stewards))
        .where(LegacyProject.id == parse_uuid(project_id, "project_id"))
    )
    if project is None:
        return JSONResponse({"error": "Legacy project not found"}, status_code=404)
    steward_ids = {s.id for s in (project.stewards or [])}
    is_admin = AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin", "moderator"))
    if not project.is_public and project.creator_id != current_user.id and current_user.id not in steward_ids and not is_admin:
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    return {"legacy_project": _serialize_legacy_project(project)}


@router.patch("/legacy-projects/{project_id}")
async def update_legacy_project(
    project_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.scalar(
        select(LegacyProject)
        .options(joinedload(LegacyProject.creator), joinedload(LegacyProject.successor), joinedload(LegacyProject.stewards))
        .where(LegacyProject.id == parse_uuid(project_id, "project_id"))
    )
    if project is None:
        return JSONResponse({"error": "Legacy project not found"}, status_code=404)
    payload = getattr(request.state, "auth_payload", None)
    if current_user.id not in (project.creator_id, project.successor_id) and not AuthorizationManager.has_role(
        db, current_user, "admin", payload
    ):
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    body = await parse_json_body(request)
    for field in ("title", "description", "content", "artifacts", "documentation", "status"):
        if field in body:
            setattr(project, field, body[field])
    if AuthorizationManager.has_role(db, current_user, "admin", payload):
        for int_field in ("total_impact_score", "lives_touched"):
            if int_field in body:
                val = InputSanitizer.sanitize_integer(body[int_field], 0, 1_000_000)
                if val is not None:
                    setattr(project, int_field, val)
    db.commit()
    db.refresh(project)
    return {"legacy_project": _serialize_legacy_project(project)}


@router.get("/wisdom-teachings")
def list_wisdom_teachings(
    request: Request,
    teaching_type: str | None = None,
    teacher_id: str | None = None,
    featured: bool = False,
    search: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(WisdomTeaching).options(joinedload(WisdomTeaching.teacher), joinedload(WisdomTeaching.related_teachings))
    if teaching_type:
        stmt = stmt.where(WisdomTeaching.teaching_type == teaching_type)
    if teacher_id:
        u = resolve_user_identifier(db, teacher_id)
        if u is not None:
            stmt = stmt.where(WisdomTeaching.teacher_id == u.id)
    if featured:
        stmt = stmt.where(WisdomTeaching.is_featured.is_(True))
    if search:
        pat = f"%{search}%"
        stmt = stmt.where(or_(WisdomTeaching.title.ilike(pat), WisdomTeaching.content.ilike(pat)))
    stmt = stmt.order_by(WisdomTeaching.is_featured.desc(), WisdomTeaching.times_accessed.desc(), WisdomTeaching.taught_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_wisdom_teaching(t) for t in items]
    return {"wisdom_teachings": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/wisdom-teachings", status_code=201)
async def create_wisdom_teaching(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    teacher_id = body.get("teacher_id")
    title, description, teaching_type, content = body.get("title"), body.get("description"), body.get("teaching_type"), body.get("content")
    if not all([title, description, teaching_type, content]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    if teacher_id not in (None, ""):
        claimed = resolve_user_identifier(db, teacher_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "Cannot create a wisdom teaching on behalf of another user"}, status_code=403)
    teaching = WisdomTeaching(
        teacher_id=current_user.id,
        title=title,
        description=description,
        teaching_type=teaching_type,
        content=content,
        examples=body.get("examples", []),
        applications=body.get("applications", []),
    )
    db.add(teaching)
    legacy = _get_or_create_member_legacy(db, current_user.id)
    legacy.teachings_count += 1
    legacy.wisdom_teachings_count += 1
    db.commit()
    db.refresh(teaching)
    return {"wisdom_teaching": _serialize_wisdom_teaching(teaching)}


@router.get("/community-rituals")
def list_community_rituals(
    request: Request,
    ritual_type: str | None = None,
    frequency: str | None = None,
    organizer_id: str | None = None,
    upcoming: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(CommunityRitual).options(
        joinedload(CommunityRitual.organizer), joinedload(CommunityRitual.co_organizers), joinedload(CommunityRitual.participants)
    )
    if ritual_type:
        stmt = stmt.where(CommunityRitual.ritual_type == ritual_type)
    if frequency:
        stmt = stmt.where(CommunityRitual.frequency == frequency)
    if organizer_id:
        u = resolve_user_identifier(db, organizer_id)
        if u is not None:
            stmt = stmt.where(CommunityRitual.organizer_id == u.id)
    if upcoming:
        stmt = stmt.where(CommunityRitual.scheduled_at >= datetime.now(timezone.utc), CommunityRitual.started_at.is_(None))
    stmt = stmt.order_by(CommunityRitual.scheduled_at.desc(), CommunityRitual.created_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_community_ritual(r) for r in items]
    return {"community_rituals": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/community-rituals", status_code=201)
async def create_community_ritual(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    organizer_id = body.get("organizer_id")
    title, description, ritual_type, purpose, meaning = (
        body.get("title"),
        body.get("description"),
        body.get("ritual_type"),
        body.get("purpose"),
        body.get("meaning"),
    )
    if not all([title, description, ritual_type, purpose, meaning]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    if organizer_id not in (None, ""):
        claimed = resolve_user_identifier(db, organizer_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "Cannot create a community ritual on behalf of another user"}, status_code=403)
    sched_dt = parse_iso_datetime(body.get("scheduled_at")) if body.get("scheduled_at") else None
    ritual = CommunityRitual(
        organizer_id=current_user.id,
        title=title,
        description=description,
        ritual_type=ritual_type,
        purpose=purpose,
        meaning=meaning,
        activities=body.get("activities", []),
        scheduled_at=sched_dt,
    )
    for co_id in body.get("co_organizers", []) or []:
        u = resolve_user_identifier(db, co_id)
        if u is not None:
            ritual.co_organizers.append(u)
    db.add(ritual)
    db.commit()
    db.refresh(ritual)
    return {"community_ritual": _serialize_community_ritual(ritual)}


@router.get("/ritual-participations")
def list_ritual_participations(
    request: Request,
    ritual_id: str | None = None,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(RitualParticipation).options(joinedload(RitualParticipation.user), joinedload(RitualParticipation.ritual))
    if ritual_id:
        stmt = stmt.where(RitualParticipation.ritual_id == parse_uuid(ritual_id, "ritual_id"))
    if user_id:
        u = resolve_authorized_user(db, request, current_user, user_id)
        stmt = stmt.where(RitualParticipation.user_id == u.id)
    elif not AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin", "moderator")):
        stmt = stmt.where(RitualParticipation.user_id == current_user.id)
    stmt = stmt.order_by(RitualParticipation.participated_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_ritual_participation(p) for p in items]
    return {"ritual_participations": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/ritual-participations", status_code=201)
async def create_ritual_participation(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    ritual_id, user_id = body.get("ritual_id"), body.get("user_id")
    if not all([ritual_id, user_id]):
        return JSONResponse({"error": "ritual_id and user_id are required"}, status_code=400)
    ritual = db.get(CommunityRitual, parse_uuid(ritual_id, "ritual_id"))
    if ritual is None:
        return JSONResponse({"error": "Ritual not found"}, status_code=404)
    user = resolve_authorized_user(db, request, current_user, user_id)
    if db.scalar(select(RitualParticipation.id).where(RitualParticipation.ritual_id == ritual.id, RitualParticipation.user_id == user.id)) is not None:
        return JSONResponse({"error": "Already participating in this ritual"}, status_code=400)
    part = RitualParticipation(
        ritual_id=ritual.id,
        user_id=user.id,
        role=body.get("role", "participant"),
        contribution=body.get("contribution"),
        reflection=body.get("reflection"),
    )
    if user not in ritual.participants:
        ritual.participants.append(user)
    ritual.attendance_count += 1
    db.add(part)
    db.commit()
    db.refresh(part)
    return {"ritual_participation": _serialize_ritual_participation(part)}


@router.get("/kingdom-traditions")
def list_kingdom_traditions(
    tradition_type: str | None = None,
    core_only: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(KingdomTradition).options(joinedload(KingdomTradition.practitioners)).where(KingdomTradition.is_active.is_(True))
    if tradition_type:
        stmt = stmt.where(KingdomTradition.tradition_type == tradition_type)
    if core_only:
        stmt = stmt.where(KingdomTradition.is_core.is_(True))
    rows = db.scalars(stmt.order_by(KingdomTradition.is_core.desc(), KingdomTradition.participants_count.desc())).unique().all()
    data = [_serialize_tradition(t) for t in rows]
    return {"kingdom_traditions": data, "count": len(data)}


@router.post("/kingdom-traditions", status_code=201)
async def create_kingdom_tradition(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    req_fields = ("name", "description", "tradition_type", "meaning", "significance", "how_to_practice", "when_to_practice")
    if not all(body.get(f) for f in req_fields):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    if db.scalar(select(KingdomTradition.id).where(KingdomTradition.name == body["name"])) is not None:
        return JSONResponse({"error": "Tradition with this name already exists"}, status_code=400)
    t = KingdomTradition(**{f: body[f] for f in req_fields})
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"kingdom_tradition": _serialize_tradition(t)}


@router.get("/mentorship-graduations")
def list_mentorship_graduations(
    request: Request,
    mentor_id: str | None = None,
    mentee_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(MentorshipGraduation).options(
        joinedload(MentorshipGraduation.mentor), joinedload(MentorshipGraduation.mentee), joinedload(MentorshipGraduation.witnesses)
    )
    is_admin = AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin", "moderator"))
    if mentor_id:
        u = resolve_authorized_user(db, request, current_user, mentor_id)
        stmt = stmt.where(MentorshipGraduation.mentor_id == u.id)
    if mentee_id:
        u = resolve_authorized_user(db, request, current_user, mentee_id)
        stmt = stmt.where(MentorshipGraduation.mentee_id == u.id)
    if not mentor_id and not mentee_id and not is_admin:
        stmt = stmt.where(or_(MentorshipGraduation.mentor_id == current_user.id, MentorshipGraduation.mentee_id == current_user.id))
    stmt = stmt.order_by(MentorshipGraduation.graduated_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_graduation(g) for g in items]
    return {"mentorship_graduations": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/mentorship-graduations", status_code=201)
async def create_mentorship_graduation(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    mentor_id, mentee_id, rel_id, duration_days = (
        body.get("mentor_id"),
        body.get("mentee_id"),
        body.get("mentorship_relationship_id"),
        body.get("duration_days"),
    )
    if not all([mentor_id, mentee_id, rel_id, duration_days]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    mentor = resolve_user_identifier(db, mentor_id)
    mentee = resolve_user_identifier(db, mentee_id)
    if mentor is None or mentee is None:
        return JSONResponse({"error": "Mentor or mentee not found"}, status_code=404)
    if current_user.id not in (mentor.id, mentee.id) and not AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin")):
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    rel = db.get(MentorshipRelationship, parse_uuid(rel_id, "mentorship_relationship_id"))
    if rel is None or rel.mentor_id != mentor.id or rel.mentee_id != mentee.id:
        return JSONResponse({"error": "Mentorship relationship not found"}, status_code=404)
    clean_days = InputSanitizer.sanitize_integer(duration_days, min_val=1, max_val=36500)
    if clean_days is None:
        return JSONResponse({"error": "duration_days must be a positive integer"}, status_code=400)

    grad = MentorshipGraduation(
        mentor_id=mentor.id,
        mentee_id=mentee.id,
        mentorship_relationship_id=rel.id,
        duration_days=clean_days,
        skills_learned=body.get("skills_learned", []),
        goals_achieved=body.get("goals_achieved", []),
        transformations=body.get("transformations", []),
    )
    db.add(grad)
    ml_mentor = _get_or_create_member_legacy(db, mentor.id)
    ml_mentor.mentorship_count += 1
    ml_mentee = _get_or_create_member_legacy(db, mentee.id)
    ml_mentee.mentorship_count += 1
    db.commit()
    db.refresh(grad)
    return {"mentorship_graduation": _serialize_graduation(grad)}


@router.get("/welcome-ceremonies")
def list_welcome_ceremonies(
    request: Request,
    new_member_id: str | None = None,
    host_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(WelcomeCeremony).options(
        joinedload(WelcomeCeremony.new_member),
        joinedload(WelcomeCeremony.hosts),
        joinedload(WelcomeCeremony.witnesses),
        joinedload(WelcomeCeremony.companions_matched),
        joinedload(WelcomeCeremony.wisdom_shared),
        joinedload(WelcomeCeremony.first_friend),
    )
    if new_member_id:
        u = resolve_authorized_user(db, request, current_user, new_member_id)
        stmt = stmt.where(WelcomeCeremony.new_member_id == u.id)
    if host_id:
        u = resolve_authorized_user(db, request, current_user, host_id)
        stmt = stmt.join(WelcomeCeremony.hosts).where(User.id == u.id)
    if not new_member_id and not host_id and not AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin", "moderator")):
        stmt = stmt.where(WelcomeCeremony.new_member_id == current_user.id)
    stmt = stmt.order_by(WelcomeCeremony.celebrated_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_welcome_ceremony(c) for c in items]
    return {"welcome_ceremonies": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/welcome-ceremonies", status_code=201)
async def create_welcome_ceremony(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    new_member_id, ceremony_name, description = body.get("new_member_id"), body.get("ceremony_name"), body.get("description")
    if not all([new_member_id, ceremony_name, description]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    new_member = resolve_authorized_user(db, request, current_user, new_member_id)
    ceremony = WelcomeCeremony(
        new_member_id=new_member.id,
        ceremony_name=ceremony_name,
        description=description,
        activities=body.get("activities", []),
        gifts_given=body.get("gifts_given", []),
        blessings=body.get("blessings", []),
    )
    for hid in body.get("hosts", []) or []:
        u = resolve_user_identifier(db, hid)
        if u is not None:
            ceremony.hosts.append(u)
    db.add(ceremony)
    db.commit()
    db.refresh(ceremony)
    return {"welcome_ceremony": _serialize_welcome_ceremony(ceremony)}


@router.get("/seasonal-festivals")
def list_seasonal_festivals(
    request: Request,
    festival_type: str | None = None,
    season: str | None = None,
    year: int | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(SeasonalFestival).options(joinedload(SeasonalFestival.organizers), joinedload(SeasonalFestival.participants))
    if festival_type:
        stmt = stmt.where(SeasonalFestival.festival_type == festival_type)
    if season:
        stmt = stmt.where(SeasonalFestival.season == season)
    if year is not None:
        stmt = stmt.where(SeasonalFestival.year == year)
    stmt = stmt.order_by(SeasonalFestival.year.desc(), SeasonalFestival.started_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_festival(f) for f in items]
    return {"seasonal_festivals": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/seasonal-festivals", status_code=201)
async def create_seasonal_festival(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    req_fields = ("title", "festival_type", "description", "theme", "season", "year")
    if not all(body.get(f) for f in req_fields):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    clean_year = InputSanitizer.sanitize_integer(body["year"], min_val=2000, max_val=2200)
    if clean_year is None:
        return JSONResponse({"error": "Invalid year"}, status_code=400)
    fest = SeasonalFestival(
        title=body["title"],
        festival_type=body["festival_type"],
        description=body["description"],
        theme=body["theme"],
        season=body["season"],
        year=clean_year,
        activities=body.get("activities", []),
        started_at=parse_iso_datetime(body.get("started_at")),
    )
    for oid in body.get("organizers", []) or []:
        u = resolve_user_identifier(db, oid)
        if u is not None:
            fest.organizers.append(u)
    db.add(fest)
    db.commit()
    db.refresh(fest)
    return {"seasonal_festival": _serialize_festival(fest)}


@router.get("/remembrance-events")
def list_remembrance_events(
    request: Request,
    remembrance_type: str | None = None,
    organizer_id: str | None = None,
    honoree_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(RemembranceEvent).options(
        joinedload(RemembranceEvent.organizer), joinedload(RemembranceEvent.honoree), joinedload(RemembranceEvent.participants)
    )
    if remembrance_type:
        stmt = stmt.where(RemembranceEvent.remembrance_type == remembrance_type)
    if organizer_id:
        u = resolve_authorized_user(db, request, current_user, organizer_id)
        stmt = stmt.where(RemembranceEvent.organizer_id == u.id)
    if honoree_id:
        u = resolve_authorized_user(db, request, current_user, honoree_id)
        stmt = stmt.where(RemembranceEvent.honoree_id == u.id)
    if not organizer_id and not honoree_id and not AuthorizationManager.has_any_role(db, current_user, ("admin", "superadmin", "moderator")):
        stmt = stmt.where(or_(RemembranceEvent.organizer_id == current_user.id, RemembranceEvent.honoree_id == current_user.id))
    stmt = stmt.order_by(RemembranceEvent.occurred_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_remembrance(e) for e in items]
    return {"remembrance_events": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/remembrance-events", status_code=201)
async def create_remembrance_event(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    req_fields = ("organizer_id", "title", "remembrance_type", "description", "significance", "occurred_at")
    if not all(body.get(f) for f in req_fields):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    organizer = resolve_authorized_user(db, request, current_user, body["organizer_id"])
    try:
        occ_dt = datetime.fromisoformat(str(body["occurred_at"]))
    except ValueError:
        return JSONResponse({"error": "Invalid occurred_at format"}, status_code=400)
    honoree = resolve_user_identifier(db, body.get("honoree_id")) if body.get("honoree_id") else None
    ev = RemembranceEvent(
        organizer_id=organizer.id,
        honoree_id=honoree.id if honoree else None,
        title=body["title"],
        remembrance_type=body["remembrance_type"],
        description=body["description"],
        significance=body["significance"],
        activities=body.get("activities", []),
        occurred_at=occ_dt,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return {"remembrance_event": _serialize_remembrance(ev)}


@router.get("/collaborative-missions")
def list_collaborative_missions(
    request: Request,
    mission_type: str | None = None,
    status: str | None = None,
    leader_id: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(CollaborativeMission).options(
        joinedload(CollaborativeMission.mission_leader), joinedload(CollaborativeMission.participants)
    )
    if mission_type:
        stmt = stmt.where(CollaborativeMission.mission_type == mission_type)
    if status:
        stmt = stmt.where(CollaborativeMission.status == status)
    if leader_id:
        u = resolve_user_identifier(db, leader_id)
        if u is not None:
            stmt = stmt.where(CollaborativeMission.mission_leader_id == u.id)
    stmt = stmt.order_by(CollaborativeMission.created_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_mission(m) for m in items]
    return {"collaborative_missions": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/collaborative-missions", status_code=201)
async def create_collaborative_mission(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    leader_id, title, description, mission_type = body.get("leader_id"), body.get("title"), body.get("description"), body.get("mission_type")
    if not all([leader_id, title, description, mission_type]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    leader = resolve_authorized_user(db, request, current_user, leader_id)
    deadline_dt = parse_iso_datetime(body.get("deadline")) if body.get("deadline") else None
    mission = CollaborativeMission(
        mission_leader_id=leader.id,
        title=title,
        description=description,
        mission_type=mission_type,
        objectives=body.get("objectives", []),
        requirements=body.get("requirements", []),
        rewards=body.get("rewards", []),
        deadline=deadline_dt,
    )
    for pid in body.get("participants", []) or []:
        u = resolve_user_identifier(db, pid)
        if u is not None:
            mission.participants.append(u)
    db.add(mission)
    db.commit()
    db.refresh(mission)
    return {"collaborative_mission": _serialize_mission(mission)}


@router.get("/kingdom-cultures")
def list_kingdom_cultures(
    request: Request,
    aspect_type: str | None = None,
    core_only: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(KingdomCulture).options(joinedload(KingdomCulture.practitioners))
    if aspect_type:
        stmt = stmt.where(KingdomCulture.aspect_type == aspect_type)
    if core_only:
        stmt = stmt.where(KingdomCulture.is_core.is_(True))
    stmt = stmt.order_by(KingdomCulture.is_core.desc(), KingdomCulture.adoption_count.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_culture(c) for c in items]
    return {"kingdom_cultures": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/kingdom-cultures", status_code=201)
async def create_kingdom_culture(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    if not all([body.get("name"), body.get("aspect_type"), body.get("description"), body.get("meaning"), body.get("how_to_embrace")]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    if db.scalar(select(KingdomCulture.id).where(KingdomCulture.name == body["name"])) is not None:
        return JSONResponse({"error": "Culture with this name already exists"}, status_code=400)
    culture = KingdomCulture(
        name=body["name"],
        aspect_type=body["aspect_type"],
        description=body["description"],
        meaning=body["meaning"],
        origin=body.get("origin") or body.get("significance"),
        how_to_embrace=body["how_to_embrace"],
        examples=body.get("examples", []),
    )
    db.add(culture)
    db.commit()
    db.refresh(culture)
    return {"kingdom_culture": _serialize_culture(culture)}


@router.get("/member-legacy/{user_id}")
def get_member_legacy(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    legacy = _get_or_create_member_legacy(db, user.id)
    return {"member_legacy": _serialize_member_legacy(legacy)}


@router.get("/legacy-leaderboard")
def get_legacy_leaderboard(
    limit: int = 50,
    offset: int = 0,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cl = InputSanitizer.sanitize_integer(limit, 1, 100) or 50
    co = InputSanitizer.sanitize_integer(offset, 0, 100_000) or 0
    private_user_ids = select(UserPrivacyPreference.user_id).where(UserPrivacyPreference.is_private.is_(True))
    rows = db.scalars(
        select(MemberLegacy)
        .options(joinedload(MemberLegacy.user))
        .where(~MemberLegacy.user_id.in_(private_user_ids))
        .order_by(MemberLegacy.total_impact_score.desc())
        .offset(co)
        .limit(cl)
    ).all()
    data = [_serialize_member_legacy(l) for l in rows]
    return {"legacy_leaderboard": data, "count": len(data)}

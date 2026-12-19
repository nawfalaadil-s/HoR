# Developer: Nawfal Aadil S (Co-Founder)
"""Living Kingdom, Seasons, World Events, Guilds, Discoveries, Achievements, and World States endpoints."""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import AuthorizationManager, InputSanitizer, get_current_user, require_admin_mfa, require_any_role, require_role
from app.db.session import get_db
from app.models.kingdom import (
    Guild,
    GuildMembership,
    HiddenDiscovery,
    Kingdom,
    KingdomAchievement,
    Season,
    UserDiscovery,
    WorldEvent,
    WorldState,
)
from app.models.user import User
from app.repositories.base import get_or_create_kingdom
from app.services.supabase_service import resolve_user_identifier
from app.utils.helpers import parse_iso_datetime, parse_json_body, parse_uuid, resolve_authorized_user
from app.utils.pagination import paginate_query

router = APIRouter(tags=["Living Kingdom"])
logger = logging.getLogger("cassie")


def _resolve_guild(db: Session, identifier: str) -> Guild | None:
    try:
        parsed = uuid.UUID(str(identifier))
        return db.scalar(select(Guild).options(joinedload(Guild.founder)).where(Guild.id == parsed))
    except (TypeError, ValueError, AttributeError):
        return db.scalar(select(Guild).options(joinedload(Guild.founder)).where(Guild.slug == identifier))


def _serialize_kingdom(k: Kingdom) -> dict:
    return {
        "id": str(k.id),
        "name": k.name,
        "description": k.description,
        "current_season": k.current_season,
        "season_progress": k.season_progress,
        "day_count": k.day_count,
        "year_count": k.year_count,
        "world_events_active": k.world_events_active,
        "discoveries_made": k.discoveries_made,
        "guild_achievements": k.guild_achievements,
        "total_members": k.total_members,
        "total_quests_completed": k.total_quests_completed,
        "total_creations": k.total_creations,
        "total_friendships": k.total_friendships,
        "total_impact_score": k.total_impact_score,
        "world_mood": k.world_mood,
        "world_energy": k.world_energy,
        "created_at": k.created_at.isoformat(),
        "updated_at": k.updated_at.isoformat(),
    }


def _serialize_season(s: Season) -> dict:
    return {
        "id": str(s.id),
        "kingdom_id": str(s.kingdom_id),
        "season_type": s.season_type,
        "season_type_display": s.get_season_type_display(),
        "year": s.year,
        "title": s.title,
        "description": s.description,
        "theme": s.theme,
        "special_quests": s.special_quests,
        "hidden_discoveries": s.hidden_discoveries,
        "seasonal_achievements": s.seasonal_achievements,
        "started_at": s.started_at.isoformat(),
        "ended_at": s.ended_at.isoformat() if s.ended_at else None,
        "duration_days": s.duration_days,
        "world_changes": s.world_changes,
        "member_milestones": s.member_milestones,
        "is_active": s.is_active,
        "created_at": s.created_at.isoformat(),
    }


def _serialize_world_event(e: WorldEvent) -> dict:
    return {
        "id": str(e.id),
        "kingdom_id": str(e.kingdom_id),
        "event_type": e.event_type,
        "event_type_display": e.get_event_type_display(),
        "status": e.status,
        "status_display": e.get_status_display(),
        "title": e.title,
        "description": e.description,
        "lore": e.lore,
        "objectives": e.objectives,
        "rewards": e.rewards,
        "requirements": e.requirements,
        "participants_count": len(e.participants),
        "completion_percentage": e.completion_percentage,
        "community_progress": e.community_progress,
        "world_changes": e.world_changes,
        "member_impact": e.member_impact,
        "started_at": e.started_at.isoformat() if e.started_at else None,
        "ended_at": e.ended_at.isoformat() if e.ended_at else None,
        "deadline": e.deadline.isoformat() if e.deadline else None,
        "created_at": e.created_at.isoformat(),
    }


def _serialize_guild(g: Guild) -> dict:
    return {
        "id": str(g.id),
        "name": g.name,
        "slug": g.slug,
        "guild_type": g.guild_type,
        "guild_type_display": g.get_guild_type_display(),
        "status": g.status,
        "status_display": g.get_status_display(),
        "description": g.description,
        "purpose": g.purpose,
        "values": g.values,
        "founder_id": g.founder_id,
        "founder_username": g.founder.username if g.founder else None,
        "member_count": g.member_count,
        "max_members": g.max_members,
        "level": g.level,
        "experience_points": g.experience_points,
        "guild_quests_completed": g.guild_quests_completed,
        "guild_projects": g.guild_projects,
        "achievements": g.achievements,
        "milestones": g.milestones,
        "guild_crests": g.guild_crests,
        "meeting_place": g.meeting_place,
        "last_active": g.last_active.isoformat(),
        "created_at": g.created_at.isoformat(),
    }


def _serialize_guild_membership(m: GuildMembership) -> dict:
    return {
        "id": str(m.id),
        "user_id": m.user_id,
        "username": m.user.username if m.user else None,
        "guild_id": str(m.guild_id),
        "guild_name": m.guild.name if m.guild else None,
        "role": m.role,
        "role_display": m.get_role_display(),
        "joined_at": m.joined_at.isoformat(),
        "contributions": m.contributions,
        "quests_completed": m.quests_completed,
        "is_active": m.is_active,
        "guild_xp_earned": m.guild_xp_earned,
        "personal_achievements": m.personal_achievements,
        "created_at": m.created_at.isoformat(),
        "updated_at": m.updated_at.isoformat(),
    }


def _serialize_discovery(d: HiddenDiscovery) -> dict:
    return {
        "id": str(d.id),
        "name": d.name,
        "discovery_type": d.discovery_type,
        "discovery_type_display": d.get_discovery_type_display(),
        "rarity": d.rarity,
        "rarity_display": d.get_rarity_display(),
        "description": d.description,
        "lore": d.lore,
        "location": d.location,
        "required_level": d.required_level,
        "required_path": d.required_path,
        "required_strengths": d.required_strengths,
        "xp_reward": d.xp_reward,
        "special_rewards": d.special_rewards,
        "unlocks": d.unlocks,
        "times_discovered": d.times_discovered,
        "is_hidden": d.is_hidden,
        "created_at": d.created_at.isoformat(),
    }


def _serialize_user_discovery(ud: UserDiscovery) -> dict:
    return {
        "id": str(ud.id),
        "user_id": ud.user_id,
        "username": ud.user.username if ud.user else None,
        "discovery_id": str(ud.discovery_id),
        "discovery_name": ud.discovery.name,
        "discovery_type": ud.discovery.discovery_type,
        "rarity": ud.discovery.rarity,
        "discovered_at": ud.discovered_at.isoformat(),
        "context": ud.context,
        "was_first": ud.was_first,
        "xp_earned": ud.xp_earned,
        "created_memory": ud.created_memory,
    }


def _serialize_achievement(a: KingdomAchievement) -> dict:
    return {
        "id": str(a.id),
        "kingdom_id": str(a.kingdom_id),
        "achievement_type": a.achievement_type,
        "achievement_type_display": a.get_achievement_type_display(),
        "title": a.title,
        "description": a.description,
        "requirements": a.requirements,
        "target_value": a.target_value,
        "current_progress": a.current_progress,
        "participants_count": len(a.participants),
        "xp_reward": a.xp_reward,
        "special_rewards": a.special_rewards,
        "kingdom_rewards": a.kingdom_rewards,
        "is_completed": a.is_completed,
        "completed_at": a.completed_at.isoformat() if a.completed_at else None,
        "created_at": a.created_at.isoformat(),
        "updated_at": a.updated_at.isoformat(),
    }


def _serialize_world_state(ws: WorldState) -> dict:
    return {
        "id": str(ws.id),
        "kingdom_id": str(ws.kingdom_id),
        "state_type": ws.state_type,
        "state_type_display": ws.get_state_type_display(),
        "title": ws.title,
        "description": ws.description,
        "location": ws.location,
        "state_data": ws.state_data,
        "affected_members_count": len(ws.affected_members),
        "started_at": ws.started_at.isoformat(),
        "ended_at": ws.ended_at.isoformat() if ws.ended_at else None,
        "is_permanent": ws.is_permanent,
        "triggered_by": ws.triggered_by,
        "impact_score": ws.impact_score,
        "created_at": ws.created_at.isoformat(),
    }


@router.get("/kingdom")
def get_kingdom(_current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"kingdom": _serialize_kingdom(get_or_create_kingdom(db))}


@router.patch("/kingdom/update")
async def update_kingdom(
    request: Request,
    _admin: User = Depends(require_role("admin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    kingdom = get_or_create_kingdom(db)
    allowed_fields = {
        "current_season": lambda v: v in {"spring", "summer", "autumn", "winter"},
        "season_progress": lambda v: isinstance(v, (int, float)) and 0 <= v <= 100,
        "world_mood": lambda v: isinstance(v, str) and len(v.strip()) <= 50,
        "world_energy": lambda v: isinstance(v, int) and 0 <= v <= 100,
    }
    for field, validator in allowed_fields.items():
        if field in body:
            if not validator(body[field]):
                return JSONResponse({"error": f"Invalid value for {field}"}, status_code=400)
            setattr(kingdom, field, body[field])
    db.commit()
    db.refresh(kingdom)
    return {"kingdom": _serialize_kingdom(kingdom)}


@router.get("/seasons")
def list_seasons(
    request: Request,
    active_only: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    kingdom = get_or_create_kingdom(db)
    stmt = select(Season).where(Season.kingdom_id == kingdom.id).order_by(Season.started_at.desc())
    if active_only:
        stmt = stmt.where(Season.is_active.is_(True))
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_season(s) for s in items]
    return {"seasons": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/seasons", status_code=201)
async def create_season(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    season_type, year, title, description = body.get("season_type"), body.get("year"), body.get("title"), body.get("description")
    if not all([season_type, year, title, description]):
        return JSONResponse({"error": "season_type, year, title, and description are required"}, status_code=400)
    kingdom = get_or_create_kingdom(db)
    season = Season(
        kingdom_id=kingdom.id,
        season_type=season_type,
        year=int(year),
        title=title,
        description=description,
        theme=body.get("theme") or "",
        started_at=parse_iso_datetime(body.get("started_at")),
        duration_days=int(body.get("duration_days", 90) or 90),
    )
    kingdom.current_season = season_type
    db.add(season)
    db.commit()
    db.refresh(season)
    return {"season": _serialize_season(season)}


@router.get("/seasons/current")
def get_current_season(_current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    kingdom = get_or_create_kingdom(db)
    season = db.scalar(select(Season).where(Season.kingdom_id == kingdom.id, Season.is_active.is_(True)))
    return {"season": _serialize_season(season) if season else None}


@router.get("/world-events")
def list_world_events(
    request: Request,
    event_type: str | None = None,
    status: str | None = None,
    upcoming: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    kingdom = get_or_create_kingdom(db)
    stmt = select(WorldEvent).options(joinedload(WorldEvent.participants)).where(WorldEvent.kingdom_id == kingdom.id)
    if event_type:
        stmt = stmt.where(WorldEvent.event_type == event_type)
    if status:
        stmt = stmt.where(WorldEvent.status == status)
    if upcoming:
        stmt = stmt.where(WorldEvent.started_at >= datetime.now(timezone.utc))
    stmt = stmt.order_by(WorldEvent.created_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_world_event(e) for e in items]
    return {"world_events": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/world-events", status_code=201)
async def create_world_event(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    event_type, title, description = body.get("event_type"), body.get("title"), body.get("description")
    if not all([event_type, title, description]):
        return JSONResponse({"error": "event_type, title, and description are required"}, status_code=400)
    kingdom = get_or_create_kingdom(db)
    start_dt = parse_iso_datetime(body.get("started_at")) if body.get("started_at") else None
    deadline_dt = parse_iso_datetime(body.get("deadline")) if body.get("deadline") else None
    ev = WorldEvent(
        kingdom_id=kingdom.id,
        event_type=event_type,
        title=title,
        description=description,
        lore=body.get("lore"),
        objectives=body.get("objectives", []),
        rewards=body.get("rewards", []),
        requirements=body.get("requirements", []),
        started_at=start_dt,
        deadline=deadline_dt,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return {"world_event": _serialize_world_event(ev)}


@router.get("/world-events/{event_id}")
def get_world_event(
    event_id: str,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = db.scalar(
        select(WorldEvent).options(joinedload(WorldEvent.participants)).where(WorldEvent.id == parse_uuid(event_id, "event_id"))
    )
    if ev is None:
        return JSONResponse({"error": "World event not found"}, status_code=404)
    return {"world_event": _serialize_world_event(ev)}


@router.patch("/world-events/{event_id}")
async def update_world_event(
    event_id: str,
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    ev = db.scalar(
        select(WorldEvent).options(joinedload(WorldEvent.participants)).where(WorldEvent.id == parse_uuid(event_id, "event_id"))
    )
    if ev is None:
        return JSONResponse({"error": "World event not found"}, status_code=404)
    body = await parse_json_body(request)
    for field in ("status", "completion_percentage", "community_progress", "world_changes", "member_impact"):
        if field in body:
            if field == "completion_percentage":
                pct = body[field]
                if not isinstance(pct, (int, float)) or pct < 0 or pct > 100:
                    return JSONResponse({"error": "completion_percentage must be between 0 and 100"}, status_code=400)
            setattr(ev, field, body[field])
    if body.get("status") == "active" and not ev.started_at:
        ev.started_at = datetime.now(timezone.utc)
    if body.get("status") == "completed" and not ev.ended_at:
        ev.ended_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(ev)
    return {"world_event": _serialize_world_event(ev)}


@router.get("/guilds")
def list_guilds(
    request: Request,
    guild_type: str | None = None,
    status: str | None = None,
    search: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Guild).options(joinedload(Guild.founder))
    if guild_type:
        stmt = stmt.where(Guild.guild_type == guild_type)
    if status:
        stmt = stmt.where(Guild.status == status)
    if search:
        pat = f"%{search}%"
        stmt = stmt.where(or_(Guild.name.ilike(pat), Guild.description.ilike(pat)))
    stmt = stmt.order_by(Guild.member_count.desc(), Guild.guild_quests_completed.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_guild(g) for g in items]
    return {"guilds": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/guilds", status_code=201)
async def create_guild(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    name = InputSanitizer.sanitize_string(body.get("name", ""), max_length=120)
    slug = InputSanitizer.sanitize_username(body.get("slug", "")).lower()
    guild_type = body.get("guild_type")
    description = InputSanitizer.sanitize_string(body.get("description", ""), max_length=2000)
    purpose = InputSanitizer.sanitize_string(body.get("purpose", ""), max_length=1000)
    founder_id = body.get("founder_id")
    values = body.get("values", [])

    if founder_id not in (None, ""):
        claimed = resolve_user_identifier(db, founder_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "Cannot create a guild on behalf of another user"}, status_code=403)

    if not all([name, slug, guild_type, description, purpose]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    if guild_type not in {c[0] for c in Guild.GUILD_TYPES}:
        return JSONResponse({"error": "Invalid guild_type"}, status_code=400)
    if db.scalar(select(Guild.id).where(Guild.name == name)) is not None:
        return JSONResponse({"error": "Guild with this name already exists"}, status_code=400)
    if db.scalar(select(Guild.id).where(Guild.slug == slug)) is not None:
        return JSONResponse({"error": "Guild with this slug already exists"}, status_code=400)

    guild = Guild(
        name=name,
        slug=slug,
        guild_type=guild_type,
        description=description,
        purpose=purpose,
        founder_id=current_user.id,
        values=values if isinstance(values, list) else [],
        member_count=1,
    )
    guild.members.append(current_user)
    db.add(guild)
    db.flush()
    db.add(GuildMembership(user_id=current_user.id, guild_id=guild.id, role="founder"))
    db.commit()
    db.refresh(guild)
    return {"guild": _serialize_guild(guild)}


@router.get("/guilds/{guild_id}")
def get_guild(guild_id: str, _current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    guild = _resolve_guild(db, guild_id)
    if guild is None:
        return JSONResponse({"error": "Guild not found"}, status_code=404)
    data = _serialize_guild(guild)
    members = db.scalars(
        select(GuildMembership)
        .options(joinedload(GuildMembership.user), joinedload(GuildMembership.guild))
        .where(GuildMembership.guild_id == guild.id, GuildMembership.is_active.is_(True))
    ).all()
    data["members"] = [_serialize_guild_membership(m) for m in members]
    return {"guild": data}


@router.patch("/guilds/{guild_id}")
async def update_guild(
    guild_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guild = _resolve_guild(db, guild_id)
    if guild is None:
        return JSONResponse({"error": "Guild not found"}, status_code=404)

    is_leader = guild.founder_id == current_user.id or (
        db.scalar(
            select(GuildMembership.id).where(
                GuildMembership.guild_id == guild.id,
                GuildMembership.user_id == current_user.id,
                GuildMembership.is_active.is_(True),
                GuildMembership.role.in_(["founder", "leader"]),
            )
        )
        is not None
    )
    if not is_leader and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "Only guild leaders or admins can modify this guild"}, status_code=403)

    body = await parse_json_body(request)
    for field in ("description", "purpose", "values", "status", "max_members"):
        if field in body:
            if field == "max_members":
                max_m = InputSanitizer.sanitize_integer(body[field], min_val=2, max_val=10000)
                if max_m is None:
                    return JSONResponse({"error": "Invalid max_members"}, status_code=400)
                guild.max_members = max_m
            else:
                setattr(guild, field, body[field])
    db.commit()
    db.refresh(guild)
    return {"guild": _serialize_guild(guild)}


@router.post("/guilds/{guild_id}/join", status_code=201)
async def join_guild(
    guild_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guild = _resolve_guild(db, guild_id)
    if guild is None:
        return JSONResponse({"error": "Guild not found"}, status_code=404)
    body = await parse_json_body(request)
    user_id = body.get("user_id")
    if user_id not in (None, ""):
        claimed = resolve_user_identifier(db, user_id)
        if claimed is None or claimed.id != current_user.id:
            return JSONResponse({"error": "Cannot modify guild membership for another user"}, status_code=403)

    if guild.status != "active" and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        return JSONResponse({"error": "This guild is not currently open to direct joins"}, status_code=403)

    existing = db.scalar(
        select(GuildMembership).where(GuildMembership.user_id == current_user.id, GuildMembership.guild_id == guild.id)
    )
    if existing is not None and existing.is_active:
        return JSONResponse({"error": "Already a member of this guild"}, status_code=400)
    if guild.member_count >= guild.max_members:
        return JSONResponse({"error": "Guild is full"}, status_code=400)

    if existing is not None:
        existing.is_active = True
        existing.left_at = None
        membership = existing
    else:
        membership = GuildMembership(user_id=current_user.id, guild_id=guild.id, role="member")
        db.add(membership)

    if current_user not in guild.members:
        guild.members.append(current_user)
    guild.member_count += 1
    db.commit()
    db.refresh(membership)
    return {"membership": _serialize_guild_membership(membership)}


@router.delete("/guilds/{guild_id}/join")
async def leave_guild(
    guild_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guild = _resolve_guild(db, guild_id)
    if guild is None:
        return JSONResponse({"error": "Guild not found"}, status_code=404)
    membership = db.scalar(
        select(GuildMembership).where(
            GuildMembership.user_id == current_user.id, GuildMembership.guild_id == guild.id, GuildMembership.is_active.is_(True)
        )
    )
    if membership is None:
        return JSONResponse({"error": "Not a member of this guild"}, status_code=404)
    if guild.founder_id == current_user.id:
        return JSONResponse({"error": "Guild founder cannot leave without transferring leadership"}, status_code=400)

    membership.is_active = False
    membership.left_at = datetime.now(timezone.utc)
    if current_user in guild.members:
        guild.members.remove(current_user)
    guild.member_count = max(0, guild.member_count - 1)
    db.commit()
    return {"left": True}


@router.get("/discoveries")
def list_discoveries(
    request: Request,
    discovery_type: str | None = None,
    rarity: str | None = None,
    discovered: bool = False,
    user_id: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(HiddenDiscovery)
    if discovery_type:
        stmt = stmt.where(HiddenDiscovery.discovery_type == discovery_type)
    if rarity:
        stmt = stmt.where(HiddenDiscovery.rarity == rarity)
    if discovered and user_id:
        u = resolve_authorized_user(db, request, current_user, user_id)
        stmt = stmt.join(HiddenDiscovery.discovered_by).where(User.id == u.id)
    stmt = stmt.order_by(HiddenDiscovery.rarity.desc(), HiddenDiscovery.times_discovered.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_discovery(d) for d in items]
    return {"discoveries": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.get("/user-discoveries")
def list_user_discoveries(
    request: Request,
    user_id: str | None = None,
    rarity: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user_id:
        return JSONResponse({"error": "user_id is required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    stmt = (
        select(UserDiscovery)
        .options(joinedload(UserDiscovery.user), joinedload(UserDiscovery.discovery))
        .where(UserDiscovery.user_id == user.id)
        .order_by(UserDiscovery.discovered_at.desc())
    )
    if rarity:
        stmt = stmt.join(UserDiscovery.discovery).where(HiddenDiscovery.rarity == rarity)
    rows = db.scalars(stmt).all()
    data = [_serialize_user_discovery(ud) for ud in rows]
    return {"user_discoveries": data, "count": len(data)}


@router.post("/user-discoveries", status_code=201)
async def create_user_discovery(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    user_id, discovery_id = body.get("user_id"), body.get("discovery_id")
    if not user_id or not discovery_id:
        return JSONResponse({"error": "user_id and discovery_id are required"}, status_code=400)
    user = resolve_authorized_user(db, request, current_user, user_id)
    discovery = db.get(HiddenDiscovery, parse_uuid(discovery_id, "discovery_id"))
    if discovery is None:
        return JSONResponse({"error": "Discovery not found"}, status_code=404)
    if db.scalar(select(UserDiscovery.id).where(UserDiscovery.user_id == user.id, UserDiscovery.discovery_id == discovery.id)) is not None:
        return JSONResponse({"error": "Already discovered"}, status_code=400)

    was_first = db.scalar(select(UserDiscovery.id).where(UserDiscovery.discovery_id == discovery.id)) is None
    ud = UserDiscovery(
        user_id=user.id,
        discovery_id=discovery.id,
        context=body.get("context", {}),
        was_first=was_first,
        xp_earned=discovery.xp_reward,
    )
    discovery.times_discovered += 1
    if user not in discovery.discovered_by:
        discovery.discovered_by.append(user)
    db.add(ud)
    db.commit()
    db.refresh(ud)
    return {"user_discovery": _serialize_user_discovery(ud)}


@router.get("/kingdom-achievements")
def list_kingdom_achievements(
    request: Request,
    achievement_type: str | None = None,
    completed: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    kingdom = get_or_create_kingdom(db)
    stmt = (
        select(KingdomAchievement)
        .options(joinedload(KingdomAchievement.participants))
        .where(KingdomAchievement.kingdom_id == kingdom.id)
    )
    if achievement_type:
        stmt = stmt.where(KingdomAchievement.achievement_type == achievement_type)
    if completed:
        stmt = stmt.where(KingdomAchievement.is_completed.is_(True))
    stmt = stmt.order_by(KingdomAchievement.created_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_achievement(a) for a in items]
    return {"kingdom_achievements": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/kingdom-achievements", status_code=201)
async def create_kingdom_achievement(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    achievement_type, title, description, target_value = (
        body.get("achievement_type"),
        body.get("title"),
        body.get("description"),
        body.get("target_value"),
    )
    if not all([achievement_type, title, description, target_value]):
        return JSONResponse({"error": "Missing required fields"}, status_code=400)
    kingdom = get_or_create_kingdom(db)
    ach = KingdomAchievement(
        kingdom_id=kingdom.id,
        achievement_type=achievement_type,
        title=title,
        description=description,
        requirements=body.get("requirements", []),
        target_value=int(target_value),
        xp_reward=int(body.get("xp_reward", 100) or 100),
        special_rewards=body.get("special_rewards", []),
        kingdom_rewards=body.get("kingdom_rewards", []),
    )
    db.add(ach)
    db.commit()
    db.refresh(ach)
    return {"kingdom_achievement": _serialize_achievement(ach)}


@router.patch("/kingdom-achievements/{achievement_id}")
async def update_kingdom_achievement(
    achievement_id: str,
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    ach = db.scalar(
        select(KingdomAchievement)
        .options(joinedload(KingdomAchievement.participants))
        .where(KingdomAchievement.id == parse_uuid(achievement_id, "achievement_id"))
    )
    if ach is None:
        return JSONResponse({"error": "Kingdom achievement not found"}, status_code=404)
    body = await parse_json_body(request)
    for field in ("current_progress", "is_completed"):
        if field in body:
            setattr(ach, field, body[field])
    if body.get("is_completed") and not ach.completed_at:
        ach.completed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(ach)
    return {"kingdom_achievement": _serialize_achievement(ach)}


@router.get("/world-states")
def list_world_states(
    request: Request,
    state_type: str | None = None,
    active: bool = False,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    kingdom = get_or_create_kingdom(db)
    stmt = (
        select(WorldState)
        .options(joinedload(WorldState.affected_members))
        .where(WorldState.kingdom_id == kingdom.id)
    )
    if state_type:
        stmt = stmt.where(WorldState.state_type == state_type)
    if active:
        stmt = stmt.where(WorldState.ended_at.is_(None))
    stmt = stmt.order_by(WorldState.started_at.desc())
    items, total, limit, offset = paginate_query(db, stmt, request, default_limit=25)
    data = [_serialize_world_state(ws) for ws in items]
    return {"world_states": data, "count": len(data), "total": total, "limit": limit, "offset": offset}


@router.post("/world-states", status_code=201)
async def create_world_state(
    request: Request,
    _actor: User = Depends(require_any_role("council", "admin", "superadmin")),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    state_type, title, description = body.get("state_type"), body.get("title"), body.get("description")
    if not all([state_type, title, description]):
        return JSONResponse({"error": "state_type, title, and description are required"}, status_code=400)
    kingdom = get_or_create_kingdom(db)
    ws = WorldState(
        kingdom_id=kingdom.id,
        state_type=state_type,
        title=title,
        description=description,
        location=body.get("location"),
        state_data=body.get("state_data", {}),
        started_at=parse_iso_datetime(body.get("started_at")),
        is_permanent=bool(body.get("is_permanent", False)),
        triggered_by=body.get("triggered_by", []),
        impact_score=int(body.get("impact_score", 0) or 0),
    )
    db.add(ws)
    db.commit()
    db.refresh(ws)
    return {"world_state": _serialize_world_state(ws)}


@router.get("/kingdom/dashboard")
def get_kingdom_dashboard(_current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    kingdom = get_or_create_kingdom(db)
    season = db.scalar(select(Season).where(Season.kingdom_id == kingdom.id, Season.is_active.is_(True)))
    events = db.scalars(
        select(WorldEvent).options(joinedload(WorldEvent.participants)).where(WorldEvent.kingdom_id == kingdom.id, WorldEvent.status == "active").limit(5)
    ).all()
    top_guilds = db.scalars(select(Guild).options(joinedload(Guild.founder)).order_by(Guild.member_count.desc()).limit(5)).all()
    recent_disc = db.scalars(select(HiddenDiscovery).order_by(HiddenDiscovery.times_discovered.desc()).limit(10)).all()
    active_ach = db.scalars(
        select(KingdomAchievement).options(joinedload(KingdomAchievement.participants)).where(KingdomAchievement.kingdom_id == kingdom.id, KingdomAchievement.is_completed.is_(False)).limit(5)
    ).all()
    recent_states = db.scalars(
        select(WorldState).options(joinedload(WorldState.affected_members)).where(WorldState.kingdom_id == kingdom.id).order_by(WorldState.started_at.desc()).limit(5)
    ).all()

    return {
        "kingdom": _serialize_kingdom(kingdom),
        "current_season": _serialize_season(season) if season else None,
        "active_events": [_serialize_world_event(e) for e in events],
        "top_guilds": [_serialize_guild(g) for g in top_guilds],
        "recent_discoveries": [_serialize_discovery(d) for d in recent_disc],
        "active_achievements": [_serialize_achievement(a) for a in active_ach],
        "recent_world_states": [_serialize_world_state(ws) for ws in recent_states],
    }

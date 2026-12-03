"""
API endpoints for Living Kingdom System.
Handles seasons, world events, guilds, discoveries, and kingdom evolution.
"""

import json
import logging
import uuid
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q

from .auth import AuthorizationManager, InputSanitizer
from .pagination import paginate_queryset as _paginate_queryset
from .models import (
    Kingdom,
    Season,
    WorldEvent,
    Guild,
    GuildMembership,
    HiddenDiscovery,
    UserDiscovery,
    KingdomAchievement,
    WorldState,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


def _resolve_guild(guild_identifier: str) -> Guild | None:
    """Resolve a guild by UUID primary key or unique slug."""
    try:
        parsed = uuid.UUID(str(guild_identifier))
        return Guild.objects.filter(id=parsed).first()
    except (TypeError, ValueError, AttributeError):
        return Guild.objects.filter(slug=guild_identifier).first()


# ── Helper Functions ───────────────────────────────────────────────────────────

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


def _serialize_kingdom(kingdom: Kingdom) -> dict:
    """Serialize a Kingdom instance to dict."""
    return {
        "id": str(kingdom.id),
        "name": kingdom.name,
        "description": kingdom.description,
        "current_season": kingdom.current_season,
        "season_progress": kingdom.season_progress,
        "day_count": kingdom.day_count,
        "year_count": kingdom.year_count,
        "world_events_active": kingdom.world_events_active,
        "discoveries_made": kingdom.discoveries_made,
        "guild_achievements": kingdom.guild_achievements,
        "total_members": kingdom.total_members,
        "total_quests_completed": kingdom.total_quests_completed,
        "total_creations": kingdom.total_creations,
        "total_friendships": kingdom.total_friendships,
        "total_impact_score": kingdom.total_impact_score,
        "world_mood": kingdom.world_mood,
        "world_energy": kingdom.world_energy,
        "created_at": kingdom.created_at.isoformat(),
        "updated_at": kingdom.updated_at.isoformat(),
    }


def _serialize_season(season: Season) -> dict:
    """Serialize a Season instance to dict."""
    return {
        "id": str(season.id),
        "kingdom_id": str(season.kingdom.id),
        "season_type": season.season_type,
        "season_type_display": season.get_season_type_display(),
        "year": season.year,
        "title": season.title,
        "description": season.description,
        "theme": season.theme,
        "special_quests": season.special_quests,
        "hidden_discoveries": season.hidden_discoveries,
        "seasonal_achievements": season.seasonal_achievements,
        "started_at": season.started_at.isoformat(),
        "ended_at": season.ended_at.isoformat() if season.ended_at else None,
        "duration_days": season.duration_days,
        "world_changes": season.world_changes,
        "member_milestones": season.member_milestones,
        "is_active": season.is_active,
        "created_at": season.created_at.isoformat(),
    }


def _serialize_world_event(event: WorldEvent) -> dict:
    """Serialize a WorldEvent instance to dict."""
    return {
        "id": str(event.id),
        "kingdom_id": str(event.kingdom.id),
        "event_type": event.event_type,
        "event_type_display": event.get_event_type_display(),
        "status": event.status,
        "status_display": event.get_status_display(),
        "title": event.title,
        "description": event.description,
        "lore": event.lore,
        "objectives": event.objectives,
        "rewards": event.rewards,
        "requirements": event.requirements,
        "participants_count": event.participants.count(),
        "completion_percentage": event.completion_percentage,
        "community_progress": event.community_progress,
        "world_changes": event.world_changes,
        "member_impact": event.member_impact,
        "started_at": event.started_at.isoformat() if event.started_at else None,
        "ended_at": event.ended_at.isoformat() if event.ended_at else None,
        "deadline": event.deadline.isoformat() if event.deadline else None,
        "created_at": event.created_at.isoformat(),
    }


def _serialize_guild(guild: Guild) -> dict:
    """Serialize a Guild instance to dict."""
    return {
        "id": str(guild.id),
        "name": guild.name,
        "slug": guild.slug,
        "guild_type": guild.guild_type,
        "guild_type_display": guild.get_guild_type_display(),
        "status": guild.status,
        "status_display": guild.get_status_display(),
        "description": guild.description,
        "purpose": guild.purpose,
        "values": guild.values,
        "founder_id": guild.founder.id,
        "founder_username": guild.founder.username,
        "member_count": guild.member_count,
        "max_members": guild.max_members,
        "level": guild.level,
        "experience_points": guild.experience_points,
        "guild_quests_completed": guild.guild_quests_completed,
        "guild_projects": guild.guild_projects,
        "achievements": guild.achievements,
        "milestones": guild.milestones,
        "guild_crests": guild.guild_crests,
        "meeting_place": guild.meeting_place,
        "last_active": guild.last_active.isoformat(),
        "created_at": guild.created_at.isoformat(),
    }


def _serialize_guild_membership(membership: GuildMembership) -> dict:
    """Serialize a GuildMembership instance to dict."""
    return {
        "id": str(membership.id),
        "user_id": membership.user.id,
        "username": membership.user.username,
        "guild_id": str(membership.guild.id),
        "guild_name": membership.guild.name,
        "role": membership.role,
        "role_display": membership.get_role_display(),
        "joined_at": membership.joined_at.isoformat(),
        "contributions": membership.contributions,
        "quests_completed": membership.quests_completed,
        "is_active": membership.is_active,
        "guild_xp_earned": membership.guild_xp_earned,
        "personal_achievements": membership.personal_achievements,
        "created_at": membership.created_at.isoformat(),
        "updated_at": membership.updated_at.isoformat(),
    }


def _serialize_discovery(discovery: HiddenDiscovery) -> dict:
    """Serialize a HiddenDiscovery instance to dict."""
    return {
        "id": str(discovery.id),
        "name": discovery.name,
        "discovery_type": discovery.discovery_type,
        "discovery_type_display": discovery.get_discovery_type_display(),
        "rarity": discovery.rarity,
        "rarity_display": discovery.get_rarity_display(),
        "description": discovery.description,
        "lore": discovery.lore,
        "location": discovery.location,
        "required_level": discovery.required_level,
        "required_path": discovery.required_path,
        "required_strengths": discovery.required_strengths,
        "xp_reward": discovery.xp_reward,
        "special_rewards": discovery.special_rewards,
        "unlocks": discovery.unlocks,
        "times_discovered": discovery.times_discovered,
        "is_hidden": discovery.is_hidden,
        "created_at": discovery.created_at.isoformat(),
    }


def _serialize_user_discovery(user_discovery: UserDiscovery) -> dict:
    """Serialize a UserDiscovery instance to dict."""
    return {
        "id": str(user_discovery.id),
        "user_id": user_discovery.user.id,
        "username": user_discovery.user.username,
        "discovery_id": str(user_discovery.discovery.id),
        "discovery_name": user_discovery.discovery.name,
        "discovery_type": user_discovery.discovery.discovery_type,
        "rarity": user_discovery.discovery.rarity,
        "discovered_at": user_discovery.discovered_at.isoformat(),
        "context": user_discovery.context,
        "was_first": user_discovery.was_first,
        "xp_earned": user_discovery.xp_earned,
        "created_memory": user_discovery.created_memory,
    }


def _serialize_achievement(achievement: KingdomAchievement) -> dict:
    """Serialize a KingdomAchievement instance to dict."""
    return {
        "id": str(achievement.id),
        "kingdom_id": str(achievement.kingdom.id),
        "achievement_type": achievement.achievement_type,
        "achievement_type_display": achievement.get_achievement_type_display(),
        "title": achievement.title,
        "description": achievement.description,
        "requirements": achievement.requirements,
        "target_value": achievement.target_value,
        "current_progress": achievement.current_progress,
        "participants_count": achievement.participants.count(),
        "xp_reward": achievement.xp_reward,
        "special_rewards": achievement.special_rewards,
        "kingdom_rewards": achievement.kingdom_rewards,
        "is_completed": achievement.is_completed,
        "completed_at": achievement.completed_at.isoformat() if achievement.completed_at else None,
        "created_at": achievement.created_at.isoformat(),
        "updated_at": achievement.updated_at.isoformat(),
    }


def _serialize_world_state(world_state: WorldState) -> dict:
    """Serialize a WorldState instance to dict."""
    return {
        "id": str(world_state.id),
        "kingdom_id": str(world_state.kingdom.id),
        "state_type": world_state.state_type,
        "state_type_display": world_state.get_state_type_display(),
        "title": world_state.title,
        "description": world_state.description,
        "location": world_state.location,
        "state_data": world_state.state_data,
        "affected_members_count": world_state.affected_members.count(),
        "started_at": world_state.started_at.isoformat(),
        "ended_at": world_state.ended_at.isoformat() if world_state.ended_at else None,
        "is_permanent": world_state.is_permanent,
        "triggered_by": world_state.triggered_by,
        "impact_score": world_state.impact_score,
        "created_at": world_state.created_at.isoformat(),
    }


# ── Kingdom Endpoints ─────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def kingdom(request):
    """Get the kingdom state."""
    kingdom = _get_kingdom()
    data = _serialize_kingdom(kingdom)
    return JsonResponse({"kingdom": data})


@csrf_exempt
@require_http_methods(["PATCH"])
@AuthorizationManager.require_role("admin")
@AuthorizationManager.require_admin_mfa
def kingdom_update(request):
    """Update kingdom state (admin only)."""
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    kingdom = _get_kingdom()

    # Only allow curated administrative state fields (never overwrite aggregate member/quest totals directly).
    allowed_fields = {
        "current_season": lambda v: v in {"spring", "summer", "autumn", "winter"},
        "season_progress": lambda v: isinstance(v, (int, float)) and 0 <= v <= 100,
        "world_mood": lambda v: isinstance(v, str) and len(v.strip()) <= 50,
        "world_energy": lambda v: isinstance(v, int) and 0 <= v <= 100,
    }
    for field, validator in allowed_fields.items():
        if field in body:
            if not validator(body[field]):
                return JsonResponse({"error": f"Invalid value for {field}"}, status=400)
            setattr(kingdom, field, body[field])

    kingdom.save()

    return JsonResponse({"kingdom": _serialize_kingdom(kingdom)})


# ── Season Endpoints ───────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def seasons(request):
    """Get all seasons or create a new one (council/admin only for POST)."""
    if request.method == "GET":
        kingdom = _get_kingdom()
        seasons_qs = Season.objects.filter(kingdom=kingdom).order_by("-started_at")

        active_only = request.GET.get("active_only", "false").lower() == "true"
        if active_only:
            seasons_qs = seasons_qs.filter(is_active=True)

        items, total, limit, offset = _paginate_queryset(seasons_qs, request, default_limit=25)
        data = [_serialize_season(s) for s in items]
        return JsonResponse({"seasons": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    if not AuthorizationManager.has_any_role(request.user, ("council", "admin", "superadmin"), request):
        return JsonResponse({"error": "Insufficient permissions"}, status=403)

    # POST - Create new season
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    season_type = body.get("season_type")
    year = body.get("year")
    title = body.get("title")
    description = body.get("description")
    theme = body.get("theme") or ""
    started_at = body.get("started_at")
    duration_days = body.get("duration_days", 90)

    if not all([season_type, year, title, description]):
        return JsonResponse({"error": "season_type, year, title, and description are required"}, status=400)

    kingdom = _get_kingdom()

    # Parse started_at or use now
    if started_at:
        try:
            started_at = datetime.fromisoformat(started_at)
        except ValueError:
            started_at = datetime.now()
    else:
        started_at = datetime.now()

    season = Season.objects.create(
        kingdom=kingdom,
        season_type=season_type,
        year=year,
        title=title,
        description=description,
        theme=theme,
        started_at=started_at,
        duration_days=duration_days,
    )

    # Update kingdom's current season
    kingdom.current_season = season_type
    kingdom.save()

    logger.info(f"[seasons] Created season: {season_type} - Year {year}")

    return JsonResponse({"season": _serialize_season(season)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def current_season(request):
    """Get the current active season."""
    kingdom = _get_kingdom()
    season = Season.objects.filter(kingdom=kingdom, is_active=True).first()
    
    if not season:
        return JsonResponse({"season": None})
    
    return JsonResponse({"season": _serialize_season(season)})


# ── World Event Endpoints ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def world_events(request):
    """Get all world events or create a new one (council/admin only for POST)."""
    if request.method == "GET":
        kingdom = _get_kingdom()
        event_type = request.GET.get("event_type")
        status = request.GET.get("status")
        upcoming = request.GET.get("upcoming", "false").lower() == "true"

        events_qs = WorldEvent.objects.filter(kingdom=kingdom)

        if event_type:
            events_qs = events_qs.filter(event_type=event_type)

        if status:
            events_qs = events_qs.filter(status=status)

        if upcoming:
            events_qs = events_qs.filter(started_at__gte=datetime.now())

        events_qs = events_qs.order_by("-created_at")
        items, total, limit, offset = _paginate_queryset(events_qs, request, default_limit=25)
        data = [_serialize_world_event(e) for e in items]

        return JsonResponse({"world_events": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    if not AuthorizationManager.has_any_role(request.user, ("council", "admin", "superadmin"), request):
        return JsonResponse({"error": "Insufficient permissions"}, status=403)

    # POST - Create new world event
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    event_type = body.get("event_type")
    title = body.get("title")
    description = body.get("description")
    lore = body.get("lore")
    objectives = body.get("objectives", [])
    rewards = body.get("rewards", [])
    requirements = body.get("requirements", [])
    started_at = body.get("started_at")
    deadline = body.get("deadline")

    if not all([event_type, title, description]):
        return JsonResponse({"error": "event_type, title, and description are required"}, status=400)

    kingdom = _get_kingdom()

    # Parse dates
    start_dt = None
    if started_at:
        try:
            start_dt = datetime.fromisoformat(started_at)
        except ValueError:
            start_dt = datetime.now()

    deadline_dt = None
    if deadline:
        try:
            deadline_dt = datetime.fromisoformat(deadline)
        except ValueError:
            deadline_dt = None

    event = WorldEvent.objects.create(
        kingdom=kingdom,
        event_type=event_type,
        title=title,
        description=description,
        lore=lore,
        objectives=objectives,
        rewards=rewards,
        requirements=requirements,
        started_at=start_dt,
        deadline=deadline_dt,
    )

    logger.info(f"[world_events] Created event: {title}")

    return JsonResponse({"world_event": _serialize_world_event(event)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
@AuthorizationManager.require_any_role("council", "admin", "superadmin")
def world_event_detail(request, event_id):
    """Update a world event (council/admin only)."""
    try:
        event = WorldEvent.objects.get(id=event_id)
    except WorldEvent.DoesNotExist:
        return JsonResponse({"error": "World event not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    # Update fields
    for field in ["status", "completion_percentage", "community_progress", "world_changes", "member_impact"]:
        if field in body:
            if field == "completion_percentage":
                pct = body[field]
                if not isinstance(pct, (int, float)) or pct < 0 or pct > 100:
                    return JsonResponse({"error": "completion_percentage must be between 0 and 100"}, status=400)
            setattr(event, field, body[field])

    # Set dates if status changed
    if body.get("status") == "active" and not event.started_at:
        event.started_at = datetime.now()
    if body.get("status") == "completed" and not event.ended_at:
        event.ended_at = datetime.now()

    event.save()

    return JsonResponse({"world_event": _serialize_world_event(event)})


# ── Guild Endpoints ────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def guilds(request):
    """Get all guilds or create a new one."""
    if request.method == "GET":
        guild_type = request.GET.get("guild_type")
        status = request.GET.get("status")
        search = request.GET.get("search")

        guilds_qs = Guild.objects.select_related("founder").all()

        if guild_type:
            guilds_qs = guilds_qs.filter(guild_type=guild_type)

        if status:
            guilds_qs = guilds_qs.filter(status=status)

        if search:
            guilds_qs = guilds_qs.filter(
                Q(name__icontains=search) | Q(description__icontains=search)
            )

        guilds_qs = guilds_qs.order_by("-member_count", "-guild_quests_completed")
        items, total, limit, offset = _paginate_queryset(guilds_qs, request, default_limit=25)
        data = [_serialize_guild(g) for g in items]

        return JsonResponse({"guilds": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new guild (authenticated caller is always the founder)
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = InputSanitizer.sanitize_string(body.get("name", ""), max_length=120)
    slug = InputSanitizer.sanitize_username(body.get("slug", "")).lower()
    guild_type = body.get("guild_type")
    description = InputSanitizer.sanitize_string(body.get("description", ""), max_length=2000)
    purpose = InputSanitizer.sanitize_string(body.get("purpose", ""), max_length=1000)
    founder_id = body.get("founder_id")
    values = body.get("values", [])

    if founder_id not in (None, ""):
        claimed_founder = _get_user(founder_id)
        if claimed_founder is None or claimed_founder.pk != request.user.pk:
            return JsonResponse({"error": "Cannot create a guild on behalf of another user"}, status=403)
    founder = request.user

    if not all([name, slug, guild_type, description, purpose]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    valid_types = {c[0] for c in Guild.GUILD_TYPES}
    if guild_type not in valid_types:
        return JsonResponse({"error": "Invalid guild_type"}, status=400)

    # Check if guild with same name or slug exists
    if Guild.objects.filter(name=name).exists():
        return JsonResponse({"error": "Guild with this name already exists"}, status=400)
    if Guild.objects.filter(slug=slug).exists():
        return JsonResponse({"error": "Guild with this slug already exists"}, status=400)

    with transaction.atomic():
        guild = Guild.objects.create(
            name=name,
            slug=slug,
            guild_type=guild_type,
            description=description,
            purpose=purpose,
            founder=founder,
            values=values if isinstance(values, list) else [],
            member_count=1,
        )
        GuildMembership.objects.create(
            user=founder,
            guild=guild,
            role="founder",
        )
        guild.members.add(founder)

    logger.info(f"[guilds] Created guild: {name} by {founder.username}")

    return JsonResponse({"guild": _serialize_guild(guild)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
def guild_detail(request, guild_id):
    """Get or update a specific guild (by UUID or slug)."""
    guild = _resolve_guild(guild_id)
    if not guild:
        return JsonResponse({"error": "Guild not found"}, status=404)

    if request.method == "GET":
        data = _serialize_guild(guild)

        members = guild.memberships.filter(is_active=True).select_related("user")
        members_data = [_serialize_guild_membership(m) for m in members]
        data["members"] = members_data

        return JsonResponse({"guild": data})

    # PATCH - Update guild (founder, guild leader, or admin only)
    is_guild_leader = (
        guild.founder_id == request.user.pk
        or GuildMembership.objects.filter(
            guild=guild,
            user=request.user,
            is_active=True,
            role__in=["founder", "leader"],
        ).exists()
    )
    if not is_guild_leader and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Only guild leaders or admins can modify this guild"}, status=403)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    for field in ["description", "purpose", "values", "status", "max_members"]:
        if field in body:
            if field == "max_members":
                max_m = InputSanitizer.sanitize_integer(body[field], min_val=2, max_val=10000)
                if max_m is None:
                    return JsonResponse({"error": "Invalid max_members"}, status=400)
                guild.max_members = max_m
            else:
                setattr(guild, field, body[field])

    guild.save()

    return JsonResponse({"guild": _serialize_guild(guild)})


@csrf_exempt
@require_http_methods(["POST", "DELETE"])
def guild_join(request, guild_id):
    """Join or leave a guild as the authenticated user."""
    guild = _resolve_guild(guild_id)
    if not guild:
        return JsonResponse({"error": "Guild not found"}, status=404)

    try:
        body = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    if user_id not in (None, ""):
        claimed_user = _get_user(user_id)
        if claimed_user is None or claimed_user.pk != request.user.pk:
            return JsonResponse({"error": "Cannot modify guild membership for another user"}, status=403)
    user = request.user

    if request.method == "DELETE":
        membership = GuildMembership.objects.filter(user=user, guild=guild, is_active=True).first()
        if not membership:
            return JsonResponse({"error": "Not a member of this guild"}, status=404)
        if guild.founder_id == user.pk:
            return JsonResponse({"error": "Guild founder cannot leave without transferring leadership"}, status=400)
        with transaction.atomic():
            membership.is_active = False
            membership.left_at = datetime.now()
            membership.save(update_fields=["is_active", "left_at", "updated_at"])
            guild.members.remove(user)
            guild.member_count = max(0, guild.member_count - 1)
            guild.save(update_fields=["member_count"])
        return JsonResponse({"left": True})

    if guild.status != "active" and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "This guild is not currently open to direct joins"}, status=403)

    with transaction.atomic():
        locked_guild = Guild.objects.select_for_update().get(pk=guild.pk)
        existing = GuildMembership.objects.filter(user=user, guild=locked_guild).first()
        if existing and existing.is_active:
            return JsonResponse({"error": "Already a member of this guild"}, status=400)

        if locked_guild.member_count >= locked_guild.max_members:
            return JsonResponse({"error": "Guild is full"}, status=400)

        if existing:
            existing.is_active = True
            existing.left_at = None
            existing.save(update_fields=["is_active", "left_at", "updated_at"])
            membership = existing
        else:
            membership = GuildMembership.objects.create(
                user=user,
                guild=locked_guild,
                role="member",
            )

        locked_guild.members.add(user)
        locked_guild.member_count += 1
        locked_guild.save(update_fields=["member_count"])

    logger.info(f"[guilds] {user.username} joined {guild.name}")

    return JsonResponse({"membership": _serialize_guild_membership(membership)}, status=201)


# ── Discovery Endpoints ────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def discoveries(request):
    """Get all hidden discoveries."""
    discovery_type = request.GET.get("discovery_type")
    rarity = request.GET.get("rarity")
    discovered = request.GET.get("discovered", "false").lower() == "true"
    user_id = request.GET.get("user_id")

    discoveries = HiddenDiscovery.objects.all()

    if discovery_type:
        discoveries = discoveries.filter(discovery_type=discovery_type)

    if rarity:
        discoveries = discoveries.filter(rarity=rarity)

    if discovered and user_id:
        user = _get_user(user_id)
        if user:
            discoveries = discoveries.filter(discovered_by=user)

    discoveries = discoveries.order_by("-rarity", "-times_discovered")
    items, total, limit, offset = _paginate_queryset(discoveries, request, default_limit=25)
    data = [_serialize_discovery(d) for d in items]

    return JsonResponse({"discoveries": data, "count": len(data), "total": total, "limit": limit, "offset": offset})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def user_discoveries(request):
    """Get user's discoveries or record a new discovery."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        rarity = request.GET.get("rarity")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        user_discoveries = UserDiscovery.objects.filter(user=user)

        if rarity:
            user_discoveries = user_discoveries.filter(discovery__rarity=rarity)

        data = [_serialize_user_discovery(ud) for ud in user_discoveries]

        return JsonResponse({"user_discoveries": data, "count": len(data)})

    # POST - Record new discovery
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    discovery_id = body.get("discovery_id")
    context = body.get("context", {})

    if not user_id or not discovery_id:
        return JsonResponse({"error": "user_id and discovery_id are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        discovery = HiddenDiscovery.objects.get(id=discovery_id)
    except HiddenDiscovery.DoesNotExist:
        return JsonResponse({"error": "Discovery not found"}, status=404)

    # Check if already discovered
    if UserDiscovery.objects.filter(user=user, discovery=discovery).exists():
        return JsonResponse({"error": "Already discovered"}, status=400)

    # Check if first discovery
    was_first = not UserDiscovery.objects.filter(discovery=discovery).exists()

    # Create user discovery
    user_discovery = UserDiscovery.objects.create(
        user=user,
        discovery=discovery,
        context=context,
        was_first=was_first,
        xp_earned=discovery.xp_reward,
    )

    # Update discovery count
    discovery.times_discovered += 1
    discovery.discovered_by.add(user)
    discovery.save()

    logger.info(f"[discoveries] {user.username} discovered {discovery.name}")

    return JsonResponse({"user_discovery": _serialize_user_discovery(user_discovery)}, status=201)


# ── Kingdom Achievement Endpoints ──────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def kingdom_achievements(request):
    """Get all kingdom achievements or create a new one (council/admin only for POST)."""
    if request.method == "GET":
        kingdom = _get_kingdom()
        achievement_type = request.GET.get("achievement_type")
        completed = request.GET.get("completed", "false").lower() == "true"

        achievements_qs = KingdomAchievement.objects.filter(kingdom=kingdom)

        if achievement_type:
            achievements_qs = achievements_qs.filter(achievement_type=achievement_type)

        if completed:
            achievements_qs = achievements_qs.filter(is_completed=True)

        achievements_qs = achievements_qs.order_by("-created_at")
        items, total, limit, offset = _paginate_queryset(achievements_qs, request, default_limit=25)
        data = [_serialize_achievement(a) for a in items]

        return JsonResponse({"kingdom_achievements": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    if not AuthorizationManager.has_any_role(request.user, ("council", "admin", "superadmin"), request):
        return JsonResponse({"error": "Insufficient permissions"}, status=403)

    # POST - Create new achievement
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    achievement_type = body.get("achievement_type")
    title = body.get("title")
    description = body.get("description")
    requirements = body.get("requirements", [])
    target_value = body.get("target_value")
    xp_reward = body.get("xp_reward", 100)
    special_rewards = body.get("special_rewards", [])
    kingdom_rewards = body.get("kingdom_rewards", [])

    if not all([achievement_type, title, description, target_value]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    kingdom = _get_kingdom()

    achievement = KingdomAchievement.objects.create(
        kingdom=kingdom,
        achievement_type=achievement_type,
        title=title,
        description=description,
        requirements=requirements,
        target_value=target_value,
        xp_reward=xp_reward,
        special_rewards=special_rewards,
        kingdom_rewards=kingdom_rewards,
    )

    logger.info(f"[kingdom_achievements] Created achievement: {title}")

    return JsonResponse({"kingdom_achievement": _serialize_achievement(achievement)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH"])
@AuthorizationManager.require_any_role("council", "admin", "superadmin")
def kingdom_achievement_detail(request, achievement_id):
    """Update a kingdom achievement (council/admin only)."""
    try:
        achievement = KingdomAchievement.objects.get(id=achievement_id)
    except KingdomAchievement.DoesNotExist:
        return JsonResponse({"error": "Kingdom achievement not found"}, status=404)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    # Update fields
    for field in ["current_progress", "is_completed"]:
        if field in body:
            setattr(achievement, field, body[field])

    # Set completed_at if completed
    if body.get("is_completed") and not achievement.completed_at:
        achievement.completed_at = datetime.now()

    achievement.save()

    return JsonResponse({"kingdom_achievement": _serialize_achievement(achievement)})


# ── World State Endpoints ──────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def world_states(request):
    """Get all world states or create a new one (council/admin only for POST)."""
    if request.method == "GET":
        kingdom = _get_kingdom()
        state_type = request.GET.get("state_type")
        active = request.GET.get("active", "false").lower() == "true"

        states_qs = WorldState.objects.filter(kingdom=kingdom)

        if state_type:
            states_qs = states_qs.filter(state_type=state_type)

        if active:
            states_qs = states_qs.filter(ended_at__isnull=True)

        states_qs = states_qs.order_by("-started_at")
        items, total, limit, offset = _paginate_queryset(states_qs, request, default_limit=25)
        data = [_serialize_world_state(ws) for ws in items]

        return JsonResponse({"world_states": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    if not AuthorizationManager.has_any_role(request.user, ("council", "admin", "superadmin"), request):
        return JsonResponse({"error": "Insufficient permissions"}, status=403)

    # POST - Create new world state
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    state_type = body.get("state_type")
    title = body.get("title")
    description = body.get("description")
    location = body.get("location")
    state_data = body.get("state_data", {})
    started_at = body.get("started_at")
    is_permanent = body.get("is_permanent", False)
    triggered_by = body.get("triggered_by", [])
    impact_score = body.get("impact_score", 0)

    if not all([state_type, title, description]):
        return JsonResponse({"error": "state_type, title, and description are required"}, status=400)

    kingdom = _get_kingdom()

    # Parse started_at or use now
    if started_at:
        try:
            started_at = datetime.fromisoformat(started_at)
        except ValueError:
            started_at = datetime.now()
    else:
        started_at = datetime.now()

    world_state = WorldState.objects.create(
        kingdom=kingdom,
        state_type=state_type,
        title=title,
        description=description,
        location=location,
        state_data=state_data,
        started_at=started_at,
        is_permanent=is_permanent,
        triggered_by=triggered_by,
        impact_score=impact_score,
    )

    logger.info(f"[world_states] Created world state: {title}")

    return JsonResponse({"world_state": _serialize_world_state(world_state)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def kingdom_dashboard(request):
    """Get a comprehensive kingdom dashboard."""
    kingdom = _get_kingdom()

    # Get current season
    current_season = Season.objects.filter(kingdom=kingdom, is_active=True).first()
    season_data = _serialize_season(current_season) if current_season else None

    # Get active world events
    active_events = WorldEvent.objects.filter(kingdom=kingdom, status="active")[:5]
    events_data = [_serialize_world_event(e) for e in active_events]

    # Get top guilds
    top_guilds = Guild.objects.all().order_by("-member_count")[:5]
    guilds_data = [_serialize_guild(g) for g in top_guilds]

    # Get recent discoveries
    recent_discoveries = HiddenDiscovery.objects.all().order_by("-times_discovered")[:10]
    discoveries_data = [_serialize_discovery(d) for d in recent_discoveries]

    # Get active achievements
    active_achievements = KingdomAchievement.objects.filter(
        kingdom=kingdom, is_completed=False
    )[:5]
    achievements_data = [_serialize_achievement(a) for a in active_achievements]

    # Get recent world states
    recent_states = WorldState.objects.filter(kingdom=kingdom)[:5]
    states_data = [_serialize_world_state(ws) for ws in recent_states]

    return JsonResponse({
        "kingdom": _serialize_kingdom(kingdom),
        "current_season": season_data,
        "active_events": events_data,
        "top_guilds": guilds_data,
        "recent_discoveries": discoveries_data,
        "active_achievements": achievements_data,
        "recent_world_states": states_data,
    })

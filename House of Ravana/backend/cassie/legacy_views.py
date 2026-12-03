"""
API endpoints for Legacy & Community Ritual System.
Handles legacy projects, wisdom teachings, rituals, traditions, and community culture.
"""

import json
import logging
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db.models import Q

from .auth import AuthorizationManager, InputSanitizer, authenticate_api
from .pagination import paginate_queryset as _paginate_queryset

from .models import (
    LegacyProject,
    MentorshipRelationship,
    WisdomTeaching,
    CommunityRitual,
    RitualParticipation,
    KingdomTradition,
    MentorshipGraduation,
    WelcomeCeremony,
    SeasonalFestival,
    RemembranceEvent,
    CollaborativeMission,
    KingdomCulture,
    LegacyPassing,
    MemberLegacy,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


# ── Helper Functions ───────────────────────────────────────────────────────────

def _get_user(user_id: str) -> User | None:
    """Get user by ID."""
    return resolve_user_identifier(user_id)


def _serialize_legacy_project(project: LegacyProject) -> dict:
    """Serialize a LegacyProject instance to dict."""
    return {
        "id": str(project.id),
        "creator_id": project.creator.id,
        "creator_username": project.creator.username,
        "title": project.title,
        "description": project.description,
        "project_type": project.project_type,
        "project_type_display": project.get_project_type_display(),
        "status": project.status,
        "status_display": project.get_status_display(),
        "content": project.content,
        "artifacts": project.artifacts,
        "documentation": project.documentation,
        "beneficiaries": project.beneficiaries,
        "lives_touched": project.lives_touched,
        "contributions_inspired": project.contributions_inspired,
        "total_impact_score": project.total_impact_score,
        "times_used": project.times_used,
        "times_accessed": project.times_accessed,
        "ratings": project.ratings,
        "testimonials": project.testimonials,
        "stewards": [{"id": u.id, "username": u.username} for u in project.stewards.all()],
        "successor_id": project.successor.id if project.successor else None,
        "successor_username": project.successor.username if project.successor else None,
        "started_at": project.started_at.isoformat(),
        "established_at": project.established_at.isoformat() if project.established_at else None,
        "last_updated": project.last_updated.isoformat(),
        "is_active": project.is_active,
        "is_public": project.is_public,
        "created_at": project.created_at.isoformat(),
    }


def _serialize_wisdom_teaching(teaching: WisdomTeaching) -> dict:
    """Serialize a WisdomTeaching instance to dict."""
    return {
        "id": str(teaching.id),
        "teacher_id": teaching.teacher.id,
        "teacher_username": teaching.teacher.username,
        "title": teaching.title,
        "description": teaching.description,
        "teaching_type": teaching.teaching_type,
        "teaching_type_display": teaching.get_teaching_type_display(),
        "content": teaching.content,
        "examples": teaching.examples,
        "applications": teaching.applications,
        "related_teachings": [str(t.id) for t in teaching.related_teachings.all()],
        "context": teaching.context,
        "source_experience": teaching.source_experience,
        "students": teaching.students,
        "times_accessed": teaching.times_accessed,
        "transformations": teaching.transformations,
        "is_featured": teaching.is_featured,
        "is_timeless": teaching.is_timeless,
        "taught_at": teaching.taught_at.isoformat(),
        "created_at": teaching.created_at.isoformat(),
    }


def _serialize_community_ritual(ritual: CommunityRitual) -> dict:
    """Serialize a CommunityRitual instance to dict."""
    return {
        "id": str(ritual.id),
        "title": ritual.title,
        "description": ritual.description,
        "ritual_type": ritual.ritual_type,
        "ritual_type_display": ritual.get_ritual_type_display(),
        "frequency": ritual.frequency,
        "frequency_display": ritual.get_frequency_display(),
        "purpose": ritual.purpose,
        "meaning": ritual.meaning,
        "symbolism": ritual.symbolism,
        "activities": ritual.activities,
        "participants_roles": ritual.participants_roles,
        "requirements": ritual.requirements,
        "duration_minutes": ritual.duration_minutes,
        "organizer_id": ritual.organizer.id,
        "organizer_username": ritual.organizer.username,
        "co_organizers": [{"id": u.id, "username": u.username} for u in ritual.co_organizers.all()],
        "participants_count": ritual.participants.count(),
        "scheduled_at": ritual.scheduled_at.isoformat() if ritual.scheduled_at else None,
        "started_at": ritual.started_at.isoformat() if ritual.started_at else None,
        "ended_at": ritual.ended_at.isoformat() if ritual.ended_at else None,
        "attendance_count": ritual.attendance_count,
        "memories_created": ritual.memories_created,
        "community_bond_score": ritual.community_bond_score,
        "is_tradition": ritual.is_tradition,
        "times_held": ritual.times_held,
        "legacy_impact": ritual.legacy_impact,
        "created_at": ritual.created_at.isoformat(),
        "updated_at": ritual.updated_at.isoformat(),
    }


def _serialize_ritual_participation(participation: RitualParticipation) -> dict:
    """Serialize a RitualParticipation instance to dict."""
    return {
        "id": str(participation.id),
        "ritual_id": str(participation.ritual.id),
        "ritual_title": participation.ritual.title,
        "user_id": participation.user.id,
        "username": participation.user.username,
        "role": participation.role,
        "role_display": participation.get_role_display(),
        "attended": participation.attended,
        "contribution": participation.contribution,
        "reflection": participation.reflection,
        "personal_meaning_score": participation.personal_meaning_score,
        "connection_feeling": participation.connection_feeling,
        "memory_created": participation.memory_created,
        "would_recommend": participation.would_recommend,
        "feedback": participation.feedback,
        "participated_at": participation.participated_at.isoformat(),
        "created_at": participation.created_at.isoformat(),
    }


def _serialize_kingdom_tradition(tradition: KingdomTradition) -> dict:
    """Serialize a KingdomTradition instance to dict."""
    return {
        "id": str(tradition.id),
        "name": tradition.name,
        "description": tradition.description,
        "tradition_type": tradition.tradition_type,
        "tradition_type_display": tradition.get_tradition_type_display(),
        "origin_story": tradition.origin_story,
        "meaning": tradition.meaning,
        "significance": tradition.significance,
        "how_to_practice": tradition.how_to_practice,
        "when_to_practice": tradition.when_to_practice,
        "where_to_practice": tradition.where_to_practice,
        "participants_count": tradition.participants_count,
        "practitioners": [{"id": u.id, "username": u.username} for u in tradition.practitioners.all()],
        "is_active": tradition.is_active,
        "is_core": tradition.is_core,
        "generations_practiced": tradition.generations_practiced,
        "created_at": tradition.created_at.isoformat(),
        "updated_at": tradition.updated_at.isoformat(),
    }


def _serialize_mentorship_graduation(graduation: MentorshipGraduation) -> dict:
    """Serialize a MentorshipGraduation instance to dict."""
    return {
        "id": str(graduation.id),
        "mentor_id": graduation.mentor.id,
        "mentor_username": graduation.mentor.username,
        "mentee_id": graduation.mentee.id,
        "mentee_username": graduation.mentee.username,
        "mentorship_relationship_id": str(graduation.mentorship_relationship.id),
        "duration_days": graduation.duration_days,
        "skills_learned": graduation.skills_learned,
        "goals_achieved": graduation.goals_achieved,
        "transformations": graduation.transformations,
        "ceremony_held": graduation.ceremony_held,
        "ceremony_details": graduation.ceremony_details,
        "witnesses": [{"id": u.id, "username": u.username} for u in graduation.witnesses.all()],
        "mentee_became_mentor": graduation.mentee_became_mentor,
        "legacy_impact": graduation.legacy_impact,
        "graduated_at": graduation.graduated_at.isoformat(),
        "created_at": graduation.created_at.isoformat(),
    }


def _serialize_welcome_ceremony(ceremony: WelcomeCeremony) -> dict:
    """Serialize a WelcomeCeremony instance to dict."""
    return {
        "id": str(ceremony.id),
        "new_member_id": ceremony.new_member.id,
        "new_member_username": ceremony.new_member.username,
        "ceremony_name": ceremony.ceremony_name,
        "description": ceremony.description,
        "activities": ceremony.activities,
        "hosts": [{"id": u.id, "username": u.username} for u in ceremony.hosts.all()],
        "witnesses": [{"id": u.id, "username": u.username} for u in ceremony.witnesses.all()],
        "companions_matched": [{"id": u.id, "username": u.username} for u in ceremony.companions_matched.all()],
        "gifts_given": ceremony.gifts_given,
        "blessings": ceremony.blessings,
        "wisdom_shared": [{"id": str(w.id), "title": w.title} for w in ceremony.wisdom_shared.all()],
        "belonging_score": ceremony.belonging_score,
        "connections_made": ceremony.connections_made,
        "first_friend_id": ceremony.first_friend.id if ceremony.first_friend else None,
        "first_friend_username": ceremony.first_friend.username if ceremony.first_friend else None,
        "memory_created": ceremony.memory_created,
        "kingdom_welcomes": ceremony.kingdom_welcomes,
        "celebrated_at": ceremony.celebrated_at.isoformat(),
        "created_at": ceremony.created_at.isoformat(),
    }


def _serialize_seasonal_festival(festival: SeasonalFestival) -> dict:
    """Serialize a SeasonalFestival instance to dict."""
    return {
        "id": str(festival.id),
        "title": festival.title,
        "festival_type": festival.festival_type,
        "festival_type_display": festival.get_festival_type_display(),
        "description": festival.description,
        "theme": festival.theme,
        "lore": festival.lore,
        "activities": festival.activities,
        "quests": festival.quests,
        "rewards": festival.rewards,
        "organizers": [{"id": u.id, "username": u.username} for u in festival.organizers.all()],
        "participants_count": festival.participants.count(),
        "season": festival.season,
        "year": festival.year,
        "started_at": festival.started_at.isoformat(),
        "ended_at": festival.ended_at.isoformat() if festival.ended_at else None,
        "attendance_count": festival.attendance_count,
        "community_bond_score": festival.community_bond_score,
        "memories_created": festival.memories_created,
        "traditions_established": festival.traditions_established,
        "is_annual": festival.is_annual,
        "times_celebrated": festival.times_celebrated,
        "created_at": festival.created_at.isoformat(),
        "updated_at": festival.updated_at.isoformat(),
    }


def _serialize_remembrance_event(event: RemembranceEvent) -> dict:
    """Serialize a RemembranceEvent instance to dict."""
    return {
        "id": str(event.id),
        "title": event.title,
        "remembrance_type": event.remembrance_type,
        "remembrance_type_display": event.get_remembrance_type_display(),
        "description": event.description,
        "honoree_id": event.honoree.id if event.honoree else None,
        "honoree_username": event.honoree.username if event.honoree else None,
        "significance": event.significance,
        "activities": event.activities,
        "stories_shared": event.stories_shared,
        "memories_shared": event.memories_shared,
        "organizer_id": event.organizer.id,
        "organizer_username": event.organizer.username,
        "participants_count": event.participants.count(),
        "occurred_at": event.occurred_at.isoformat(),
        "remembered_at": event.remembered_at.isoformat(),
        "emotional_impact": event.emotional_impact,
        "is_annual": event.is_annual,
        "times_remembered": event.times_remembered,
        "created_at": event.created_at.isoformat(),
    }


def _serialize_collaborative_mission(mission: CollaborativeMission) -> dict:
    """Serialize a CollaborativeMission instance to dict."""
    return {
        "id": str(mission.id),
        "title": mission.title,
        "description": mission.description,
        "mission_type": mission.mission_type,
        "mission_type_display": mission.get_mission_type_display(),
        "status": mission.status,
        "status_display": mission.get_status_display(),
        "objectives": mission.objectives,
        "requirements": mission.requirements,
        "rewards": mission.rewards,
        "mission_leader_id": mission.mission_leader.id,
        "mission_leader_username": mission.mission_leader.username,
        "participants_count": mission.participants.count(),
        "teams": mission.teams,
        "progress_percentage": mission.progress_percentage,
        "milestones_completed": mission.milestones_completed,
        "contributions": mission.contributions,
        "total_contributions": mission.total_contributions,
        "community_impact_score": mission.community_impact_score,
        "started_at": mission.started_at.isoformat() if mission.started_at else None,
        "completed_at": mission.completed_at.isoformat() if mission.completed_at else None,
        "deadline": mission.deadline.isoformat() if mission.deadline else None,
        "is_legendary": mission.is_legendary,
        "legacy_impact": mission.legacy_impact,
        "created_at": mission.created_at.isoformat(),
        "updated_at": mission.updated_at.isoformat(),
    }


def _serialize_kingdom_culture(culture: KingdomCulture) -> dict:
    """Serialize a KingdomCulture instance to dict."""
    return {
        "id": str(culture.id),
        "name": culture.name,
        "aspect_type": culture.aspect_type,
        "aspect_type_display": culture.get_aspect_type_display(),
        "description": culture.description,
        "meaning": culture.meaning,
        "origin": culture.origin,
        "how_to_embrace": culture.how_to_embrace,
        "examples": culture.examples,
        "practitioners": [{"id": u.id, "username": u.username} for u in culture.practitioners.all()],
        "adoption_count": culture.adoption_count,
        "is_core": culture.is_core,
        "is_evolving": culture.is_evolving,
        "evolution_history": culture.evolution_history,
        "established_at": culture.established_at.isoformat(),
        "last_evolved": culture.last_evolved.isoformat(),
        "created_at": culture.created_at.isoformat(),
    }


def _serialize_legacy_passing(passing: LegacyPassing) -> dict:
    """Serialize a LegacyPassing instance to dict."""
    return {
        "id": str(passing.id),
        "from_member_id": passing.from_member.id,
        "from_member_username": passing.from_member.username,
        "to_member_id": passing.to_member.id,
        "to_member_username": passing.to_member.username,
        "passing_type": passing.passing_type,
        "passing_type_display": passing.get_passing_type_display(),
        "legacy_project_id": str(passing.legacy_project.id) if passing.legacy_project else None,
        "legacy_project_title": passing.legacy_project.title if passing.legacy_project else None,
        "wisdom_teachings": [{"id": str(t.id), "title": t.title} for t in passing.wisdom_teachings.all()],
        "traditions": [{"id": str(t.id), "name": t.name} for t in passing.traditions.all()],
        "description": passing.description,
        "responsibilities": passing.responsibilities,
        "guidance": passing.guidance,
        "ceremony_held": passing.ceremony_held,
        "witnesses": [{"id": u.id, "username": u.username} for u in passing.witnesses.all()],
        "successful_transition": passing.successful_transition,
        "legacy_continues": passing.legacy_continues,
        "passed_at": passing.passed_at.isoformat(),
        "created_at": passing.created_at.isoformat(),
    }


def _serialize_member_legacy(legacy: MemberLegacy) -> dict:
    """Serialize a MemberLegacy instance to dict."""
    return {
        "id": str(legacy.id),
        "user_id": legacy.user.id,
        "username": legacy.user.username,
        "creations_count": legacy.creations_count,
        "teachings_count": legacy.teachings_count,
        "mentorship_count": legacy.mentorship_count,
        "friendships_formed": legacy.friendships_formed,
        "lives_touched": legacy.lives_touched,
        "active_legacy_projects": legacy.active_legacy_projects,
        "completed_legacy_projects": legacy.completed_legacy_projects,
        "legacy_projects_inherited": legacy.legacy_projects_inherited,
        "wisdom_teachings_count": legacy.wisdom_teachings_count,
        "wisdom_impact_score": legacy.wisdom_impact_score,
        "traditions_established": legacy.traditions_established,
        "traditions_practiced": legacy.traditions_practiced,
        "total_impact_score": legacy.total_impact_score,
        "kingdom_contributions": legacy.kingdom_contributions,
        "legacy_level": legacy.legacy_level,
        "legacy_level_display": legacy.get_legacy_level_display(),
        "legacy_story": legacy.legacy_story,
        "epitaph": legacy.epitaph,
        "joined_at": legacy.joined_at.isoformat(),
        "legacy_established_at": legacy.legacy_established_at.isoformat() if legacy.legacy_established_at else None,
        "last_legacy_activity": legacy.last_legacy_activity.isoformat() if legacy.last_legacy_activity else None,
        "created_at": legacy.created_at.isoformat(),
        "updated_at": legacy.updated_at.isoformat(),
    }


# ── Legacy Project Endpoints ───────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def legacy_projects(request):
    """Get legacy projects or create a new one."""
    if request.method == "GET":
        project_type = request.GET.get("project_type")
        status = request.GET.get("status")
        creator_id = request.GET.get("creator_id")
        search = request.GET.get("search")

        projects = LegacyProject.objects.filter(is_active=True, is_public=True)

        if project_type:
            projects = projects.filter(project_type=project_type)

        if status:
            projects = projects.filter(status=status)

        if creator_id:
            projects = projects.filter(creator_id=creator_id)

        if search:
            projects = projects.filter(
                Q(title__icontains=search) | Q(description__icontains=search)
            )

        projects = projects.order_by("-total_impact_score", "-created_at")
        data = [_serialize_legacy_project(p) for p in projects]

        return JsonResponse({"legacy_projects": data, "count": len(data)})

    # POST - Create new legacy project
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    creator_id = body.get("creator_id")
    title = body.get("title")
    description = body.get("description")
    project_type = body.get("project_type")
    content = body.get("content", {})
    artifacts = body.get("artifacts", [])

    if not all([title, description, project_type]):
        return JsonResponse({"error": "title, description, and project_type are required"}, status=400)

    if creator_id not in (None, ""):
        claimed_creator = _get_user(creator_id)
        if claimed_creator is None or claimed_creator.pk != request.user.pk:
            return JsonResponse({"error": "Cannot create a legacy project on behalf of another user"}, status=403)
    creator = request.user

    project = LegacyProject.objects.create(
        creator=creator,
        title=title,
        description=description,
        project_type=project_type,
        content=content,
        artifacts=artifacts,
    )

    # Update member legacy
    legacy, _ = MemberLegacy.objects.get_or_create(user=creator)
    legacy.active_legacy_projects += 1
    legacy.save()

    logger.info(f"[legacy_projects] Created: {title} by {creator.username}")

    return JsonResponse({"legacy_project": _serialize_legacy_project(project)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
def legacy_project_detail(request, project_id):
    """Get or update a legacy project."""
    try:
        project = LegacyProject.objects.get(id=project_id)
    except LegacyProject.DoesNotExist:
        return JsonResponse({"error": "Legacy project not found"}, status=404)

    if request.method == "GET":
        data = _serialize_legacy_project(project)
        return JsonResponse({"legacy_project": data})

    # PATCH - Update project (creator, successor, or admin only)
    if (
        request.user.pk not in (project.creator_id, project.successor_id)
        and not AuthorizationManager.has_role(request.user, "admin", request)
    ):
        return JsonResponse({"error": "Forbidden"}, status=403)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    for field in ["title", "description", "content", "artifacts", "documentation", "status"]:
        if field in body:
            setattr(project, field, body[field])

    # Only admins can directly override computed impact metrics
    if AuthorizationManager.has_role(request.user, "admin", request):
        if "total_impact_score" in body:
            val = InputSanitizer.sanitize_integer(body["total_impact_score"], min_val=0, max_val=1000000)
            if val is not None:
                project.total_impact_score = val
        if "lives_touched" in body:
            val = InputSanitizer.sanitize_integer(body["lives_touched"], min_val=0, max_val=1000000)
            if val is not None:
                project.lives_touched = val

    project.save()

    return JsonResponse({"legacy_project": _serialize_legacy_project(project)})


# ── Wisdom Teaching Endpoints ──────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def wisdom_teachings(request):
    """Get wisdom teachings or create a new one."""
    if request.method == "GET":
        teaching_type = request.GET.get("teaching_type")
        teacher_id = request.GET.get("teacher_id")
        featured = request.GET.get("featured", "false").lower() == "true"
        search = request.GET.get("search")

        teachings = WisdomTeaching.objects.select_related("teacher").all()

        if teaching_type:
            teachings = teachings.filter(teaching_type=teaching_type)

        if teacher_id:
            teachings = teachings.filter(teacher_id=teacher_id)

        if featured:
            teachings = teachings.filter(is_featured=True)

        if search:
            teachings = teachings.filter(
                Q(title__icontains=search) | Q(content__icontains=search)
            )

        teachings = teachings.order_by("-is_featured", "-times_accessed", "-taught_at")
        items, total, limit, offset = _paginate_queryset(teachings, request, default_limit=25)
        data = [_serialize_wisdom_teaching(t) for t in items]

        return JsonResponse({"wisdom_teachings": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new wisdom teaching
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    teacher_id = body.get("teacher_id")
    title = body.get("title")
    description = body.get("description")
    teaching_type = body.get("teaching_type")
    content = body.get("content")
    examples = body.get("examples", [])
    applications = body.get("applications", [])

    if not all([title, description, teaching_type, content]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    if teacher_id not in (None, ""):
        claimed_teacher = _get_user(teacher_id)
        if claimed_teacher is None or claimed_teacher.pk != request.user.pk:
            return JsonResponse({"error": "Cannot create a wisdom teaching on behalf of another user"}, status=403)
    teacher = request.user

    teaching = WisdomTeaching.objects.create(
        teacher=teacher,
        title=title,
        description=description,
        teaching_type=teaching_type,
        content=content,
        examples=examples,
        applications=applications,
    )

    # Update member legacy
    legacy, _ = MemberLegacy.objects.get_or_create(user=teacher)
    legacy.teachings_count += 1
    legacy.wisdom_teachings_count += 1
    legacy.save()

    logger.info(f"[wisdom_teachings] Created: {title} by {teacher.username}")

    return JsonResponse({"wisdom_teaching": _serialize_wisdom_teaching(teaching)}, status=201)


# ── Community Ritual Endpoints ─────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def community_rituals(request):
    """Get community rituals or create a new one."""
    if request.method == "GET":
        ritual_type = request.GET.get("ritual_type")
        frequency = request.GET.get("frequency")
        organizer_id = request.GET.get("organizer_id")
        upcoming = request.GET.get("upcoming", "false").lower() == "true"

        rituals = CommunityRitual.objects.select_related("organizer").all()

        if ritual_type:
            rituals = rituals.filter(ritual_type=ritual_type)

        if frequency:
            rituals = rituals.filter(frequency=frequency)

        if organizer_id:
            rituals = rituals.filter(organizer_id=organizer_id)

        if upcoming:
            rituals = rituals.filter(scheduled_at__gte=datetime.now(), started_at__isnull=True)

        rituals = rituals.order_by("-scheduled_at", "-created_at")
        items, total, limit, offset = _paginate_queryset(rituals, request, default_limit=25)
        data = [_serialize_community_ritual(r) for r in items]

        return JsonResponse({"community_rituals": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new community ritual
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    organizer_id = body.get("organizer_id")
    title = body.get("title")
    description = body.get("description")
    ritual_type = body.get("ritual_type")
    purpose = body.get("purpose")
    meaning = body.get("meaning")
    activities = body.get("activities", [])
    scheduled_at = body.get("scheduled_at")

    if not all([title, description, ritual_type, purpose, meaning]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    if organizer_id not in (None, ""):
        claimed_org = _get_user(organizer_id)
        if claimed_org is None or claimed_org.pk != request.user.pk:
            return JsonResponse({"error": "Cannot create a community ritual on behalf of another user"}, status=403)
    organizer = request.user

    # Parse scheduled_at
    scheduled_dt = None
    if scheduled_at:
        try:
            scheduled_dt = datetime.fromisoformat(scheduled_at)
        except ValueError:
            scheduled_dt = None

    ritual = CommunityRitual.objects.create(
        organizer=organizer,
        title=title,
        description=description,
        ritual_type=ritual_type,
        purpose=purpose,
        meaning=meaning,
        activities=activities,
        scheduled_at=scheduled_dt,
    )

    # Add co-organizers if provided
    co_organizers = body.get("co_organizers", [])
    ritual.co_organizers.set(co_organizers)

    logger.info(f"[community_rituals] Created: {title} by {organizer.username}")

    return JsonResponse({"community_ritual": _serialize_community_ritual(ritual)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "POST"])
def ritual_participations(request):
    """Get ritual participations or create a new one."""
    if request.method == "GET":
        ritual_id = request.GET.get("ritual_id")
        user_id = request.GET.get("user_id")

        participations = RitualParticipation.objects.select_related("user", "ritual").all()

        if ritual_id:
            participations = participations.filter(ritual_id=ritual_id)

        if user_id:
            participations = participations.filter(user_id=user_id)

        participations = participations.order_by("-participated_at")
        items, total, limit, offset = _paginate_queryset(participations, request, default_limit=25)
        data = [_serialize_ritual_participation(p) for p in items]

        return JsonResponse({"ritual_participations": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new participation
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    ritual_id = body.get("ritual_id")
    user_id = body.get("user_id")
    role = body.get("role", "participant")
    contribution = body.get("contribution")
    reflection = body.get("reflection")

    if not all([ritual_id, user_id]):
        return JsonResponse({"error": "ritual_id and user_id are required"}, status=400)

    try:
        ritual = CommunityRitual.objects.get(id=ritual_id)
    except CommunityRitual.DoesNotExist:
        return JsonResponse({"error": "Ritual not found"}, status=404)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Check if already participating
    if RitualParticipation.objects.filter(ritual=ritual, user=user).exists():
        return JsonResponse({"error": "Already participating in this ritual"}, status=400)

    participation = RitualParticipation.objects.create(
        ritual=ritual,
        user=user,
        role=role,
        contribution=contribution,
        reflection=reflection,
    )

    # Add user to ritual participants
    ritual.participants.add(user)
    ritual.attendance_count += 1
    ritual.save()

    logger.info(f"[ritual_participations] {user.username} joined {ritual.title}")

    return JsonResponse({"ritual_participation": _serialize_ritual_participation(participation)}, status=201)


# ── Kingdom Tradition Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def kingdom_traditions(request):
    """Get kingdom traditions or create a new one."""
    if request.method == "GET":
        tradition_type = request.GET.get("tradition_type")
        core_only = request.GET.get("core_only", "false").lower() == "true"

        traditions = KingdomTradition.objects.filter(is_active=True)

        if tradition_type:
            traditions = traditions.filter(tradition_type=tradition_type)

        if core_only:
            traditions = traditions.filter(is_core=True)

        traditions = traditions.order_by("-is_core", "-participants_count")
        data = [_serialize_kingdom_tradition(t) for t in traditions]

        return JsonResponse({"kingdom_traditions": data, "count": len(data)})

    # POST - Create new kingdom tradition
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = body.get("name")
    description = body.get("description")
    tradition_type = body.get("tradition_type")
    meaning = body.get("meaning")
    significance = body.get("significance")
    how_to_practice = body.get("how_to_practice")
    when_to_practice = body.get("when_to_practice")

    if not all([name, description, tradition_type, meaning, significance, how_to_practice, when_to_practice]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    # Check if tradition with same name exists
    if KingdomTradition.objects.filter(name=name).exists():
        return JsonResponse({"error": "Tradition with this name already exists"}, status=400)

    tradition = KingdomTradition.objects.create(
        name=name,
        description=description,
        tradition_type=tradition_type,
        meaning=meaning,
        significance=significance,
        how_to_practice=how_to_practice,
        when_to_practice=when_to_practice,
    )

    logger.info(f"[kingdom_traditions] Created: {name}")

    return JsonResponse({"kingdom_tradition": _serialize_kingdom_tradition(tradition)}, status=201)


# ── Mentorship Graduation Endpoints ────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def mentorship_graduations(request):
    """Get mentorship graduations or create a new one."""
    if request.method == "GET":
        mentor_id = request.GET.get("mentor_id")
        mentee_id = request.GET.get("mentee_id")

        graduations = MentorshipGraduation.objects.select_related("mentor", "mentee").all()

        if mentor_id:
            graduations = graduations.filter(mentor_id=mentor_id)

        if mentee_id:
            graduations = graduations.filter(mentee_id=mentee_id)

        graduations = graduations.order_by("-graduated_at")
        items, total, limit, offset = _paginate_queryset(graduations, request, default_limit=25)
        data = [_serialize_mentorship_graduation(g) for g in items]

        return JsonResponse({"mentorship_graduations": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new graduation
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    mentor_id = body.get("mentor_id")
    mentee_id = body.get("mentee_id")
    mentorship_relationship_id = body.get("mentorship_relationship_id")
    duration_days = body.get("duration_days")
    skills_learned = body.get("skills_learned", [])
    goals_achieved = body.get("goals_achieved", [])
    transformations = body.get("transformations", [])

    if not all([mentor_id, mentee_id, mentorship_relationship_id, duration_days]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    mentor = _get_user(mentor_id)
    mentee = _get_user(mentee_id)
    if not mentor or not mentee:
        return JsonResponse({"error": "Mentor or mentee not found"}, status=404)

    try:
        relationship = MentorshipRelationship.objects.get(id=mentorship_relationship_id)
    except MentorshipRelationship.DoesNotExist:
        return JsonResponse({"error": "Mentorship relationship not found"}, status=404)

    graduation = MentorshipGraduation.objects.create(
        mentor=mentor,
        mentee=mentee,
        mentorship_relationship=relationship,
        duration_days=duration_days,
        skills_learned=skills_learned,
        goals_achieved=goals_achieved,
        transformations=transformations,
    )

    # Update member legacy
    mentor_legacy, _ = MemberLegacy.objects.get_or_create(user=mentor)
    mentor_legacy.mentorship_count += 1
    mentor_legacy.save()

    mentee_legacy, _ = MemberLegacy.objects.get_or_create(user=mentee)
    mentee_legacy.mentorship_count += 1
    mentee_legacy.save()

    logger.info(f"[mentorship_graduations] {mentee.username} graduated from {mentor.username}'s mentorship")

    return JsonResponse({"mentorship_graduation": _serialize_mentorship_graduation(graduation)}, status=201)


# ── Welcome Ceremony Endpoints ─────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def welcome_ceremonies(request):
    """Get welcome ceremonies or create a new one."""
    if request.method == "GET":
        new_member_id = request.GET.get("new_member_id")
        host_id = request.GET.get("host_id")

        ceremonies = WelcomeCeremony.objects.select_related("new_member").all()

        if new_member_id:
            ceremonies = ceremonies.filter(new_member_id=new_member_id)

        if host_id:
            ceremonies = ceremonies.filter(hosts__id=host_id)

        ceremonies = ceremonies.order_by("-celebrated_at")
        items, total, limit, offset = _paginate_queryset(ceremonies, request, default_limit=25)
        data = [_serialize_welcome_ceremony(c) for c in items]

        return JsonResponse({"welcome_ceremonies": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new welcome ceremony
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    new_member_id = body.get("new_member_id")
    ceremony_name = body.get("ceremony_name")
    description = body.get("description")
    activities = body.get("activities", [])
    host_ids = body.get("hosts", [])
    gifts_given = body.get("gifts_given", [])
    blessings = body.get("blessings", [])

    if not all([new_member_id, ceremony_name, description]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    new_member = _get_user(new_member_id)
    if not new_member:
        return JsonResponse({"error": "New member not found"}, status=404)

    ceremony = WelcomeCeremony.objects.create(
        new_member=new_member,
        ceremony_name=ceremony_name,
        description=description,
        activities=activities,
        gifts_given=gifts_given,
        blessings=blessings,
    )

    # Add hosts
    if host_ids:
        ceremony.hosts.set(host_ids)

    logger.info(f"[welcome_ceremonies] Created ceremony for {new_member.username}")

    return JsonResponse({"welcome_ceremony": _serialize_welcome_ceremony(ceremony)}, status=201)


# ── Seasonal Festival Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def seasonal_festivals(request):
    """Get seasonal festivals or create a new one."""
    if request.method == "GET":
        festival_type = request.GET.get("festival_type")
        season = request.GET.get("season")
        year = request.GET.get("year")

        festivals = SeasonalFestival.objects.all()

        if festival_type:
            festivals = festivals.filter(festival_type=festival_type)

        if season:
            festivals = festivals.filter(season=season)

        if year:
            festivals = festivals.filter(year=year)

        festivals = festivals.order_by("-year", "-started_at")
        items, total, limit, offset = _paginate_queryset(festivals, request, default_limit=25)
        data = [_serialize_seasonal_festival(f) for f in items]

        return JsonResponse({"seasonal_festivals": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new seasonal festival
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    title = body.get("title")
    festival_type = body.get("festival_type")
    description = body.get("description")
    theme = body.get("theme")
    season = body.get("season")
    year = body.get("year")
    activities = body.get("activities", [])
    started_at = body.get("started_at")

    if not all([title, festival_type, description, theme, season, year]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    # Parse started_at
    started_dt = None
    if started_at:
        try:
            started_dt = datetime.fromisoformat(started_at)
        except ValueError:
            started_dt = datetime.now()

    festival = SeasonalFestival.objects.create(
        title=title,
        festival_type=festival_type,
        description=description,
        theme=theme,
        season=season,
        year=year,
        activities=activities,
        started_at=started_dt,
    )

    # Add organizers if provided
    organizer_ids = body.get("organizers", [])
    if organizer_ids:
        festival.organizers.set(organizer_ids)

    logger.info(f"[seasonal_festivals] Created: {title} - {season} {year}")

    return JsonResponse({"seasonal_festival": _serialize_seasonal_festival(festival)}, status=201)


# ── Remembrance Event Endpoints ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def remembrance_events(request):
    """Get remembrance events or create a new one."""
    if request.method == "GET":
        remembrance_type = request.GET.get("remembrance_type")
        organizer_id = request.GET.get("organizer_id")
        honoree_id = request.GET.get("honoree_id")

        events = RemembranceEvent.objects.select_related("organizer", "honoree").all()

        if remembrance_type:
            events = events.filter(remembrance_type=remembrance_type)

        if organizer_id:
            events = events.filter(organizer_id=organizer_id)

        if honoree_id:
            events = events.filter(honoree_id=honoree_id)

        events = events.order_by("-occurred_at")
        items, total, limit, offset = _paginate_queryset(events, request, default_limit=25)
        data = [_serialize_remembrance_event(e) for e in items]

        return JsonResponse({"remembrance_events": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new remembrance event
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    organizer_id = body.get("organizer_id")
    title = body.get("title")
    remembrance_type = body.get("remembrance_type")
    description = body.get("description")
    significance = body.get("significance")
    activities = body.get("activities", [])
    occurred_at = body.get("occurred_at")
    honoree_id = body.get("honoree_id")

    if not all([organizer_id, title, remembrance_type, description, significance, occurred_at]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    organizer = _get_user(organizer_id)
    if not organizer:
        return JsonResponse({"error": "Organizer not found"}, status=404)

    # Parse occurred_at
    try:
        occurred_dt = datetime.fromisoformat(occurred_at)
    except ValueError:
        return JsonResponse({"error": "Invalid occurred_at format"}, status=400)

    event = RemembranceEvent.objects.create(
        organizer=organizer,
        title=title,
        remembrance_type=remembrance_type,
        description=description,
        significance=significance,
        activities=activities,
        occurred_at=occurred_dt,
    )

    # Add honoree if provided
    if honoree_id:
        honoree = _get_user(honoree_id)
        if honoree:
            event.honoree = honoree
            event.save()

    logger.info(f"[remembrance_events] Created: {title}")

    return JsonResponse({"remembrance_event": _serialize_remembrance_event(event)}, status=201)


# ── Collaborative Mission Endpoints ───────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def collaborative_missions(request):
    """Get collaborative missions or create a new one."""
    if request.method == "GET":
        mission_type = request.GET.get("mission_type")
        status = request.GET.get("status")
        leader_id = request.GET.get("leader_id")

        missions = CollaborativeMission.objects.select_related("mission_leader").all()

        if mission_type:
            missions = missions.filter(mission_type=mission_type)

        if status:
            missions = missions.filter(status=status)

        if leader_id:
            missions = missions.filter(mission_leader_id=leader_id)

        missions = missions.order_by("-created_at")
        items, total, limit, offset = _paginate_queryset(missions, request, default_limit=25)
        data = [_serialize_collaborative_mission(m) for m in items]

        return JsonResponse({"collaborative_missions": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new collaborative mission
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    leader_id = body.get("leader_id")
    title = body.get("title")
    description = body.get("description")
    mission_type = body.get("mission_type")
    objectives = body.get("objectives", [])
    requirements = body.get("requirements", [])
    rewards = body.get("rewards", [])
    deadline = body.get("deadline")

    if not all([leader_id, title, description, mission_type]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    leader = _get_user(leader_id)
    if not leader:
        return JsonResponse({"error": "Leader not found"}, status=404)

    # Parse deadline
    deadline_dt = None
    if deadline:
        try:
            deadline_dt = datetime.fromisoformat(deadline)
        except ValueError:
            deadline_dt = None

    mission = CollaborativeMission.objects.create(
        mission_leader=leader,
        title=title,
        description=description,
        mission_type=mission_type,
        objectives=objectives,
        requirements=requirements,
        rewards=rewards,
        deadline=deadline_dt,
    )

    # Add participants if provided
    participant_ids = body.get("participants", [])
    if participant_ids:
        mission.participants.set(participant_ids)

    logger.info(f"[collaborative_missions] Created: {title} by {leader.username}")

    return JsonResponse({"collaborative_mission": _serialize_collaborative_mission(mission)}, status=201)


# ── Kingdom Culture Endpoints ──────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def kingdom_cultures(request):
    """Get kingdom cultures or create a new one."""
    if request.method == "GET":
        aspect_type = request.GET.get("aspect_type")
        core_only = request.GET.get("core_only", "false").lower() == "true"

        cultures = KingdomCulture.objects.all()

        if aspect_type:
            cultures = cultures.filter(aspect_type=aspect_type)

        if core_only:
            cultures = cultures.filter(is_core=True)

        cultures = cultures.order_by("-is_core", "-adoption_count")
        items, total, limit, offset = _paginate_queryset(cultures, request, default_limit=25)
        data = [_serialize_kingdom_culture(c) for c in items]

        return JsonResponse({"kingdom_cultures": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new kingdom culture
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = body.get("name")
    aspect_type = body.get("aspect_type")
    description = body.get("description")
    meaning = body.get("meaning")
    significance = body.get("significance")
    how_to_embrace = body.get("how_to_embrace")

    if not all([name, aspect_type, description, meaning, significance, how_to_embrace]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    # Check if culture with same name exists
    if KingdomCulture.objects.filter(name=name).exists():
        return JsonResponse({"error": "Culture with this name already exists"}, status=400)

    culture = KingdomCulture.objects.create(
        name=name,
        aspect_type=aspect_type,
        description=description,
        meaning=meaning,
        significance=significance,
        how_to_embrace=how_to_embrace,
    )

    logger.info(f"[kingdom_cultures] Created: {name}")

    return JsonResponse({"kingdom_culture": _serialize_kingdom_culture(culture)}, status=201)


# ── Member Legacy Endpoints ────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def member_legacy(request, user_id):
    """Get a member's legacy profile."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    legacy, _ = MemberLegacy.objects.get_or_create(user=user)
    data = _serialize_member_legacy(legacy)

    return JsonResponse({"member_legacy": data})


@csrf_exempt
@require_http_methods(["GET"])
def legacy_leaderboard(request):
    """Get legacy leaderboard."""
    limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
    offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

    legacies = MemberLegacy.objects.all().order_by("-total_impact_score")[offset:offset + limit]
    data = [_serialize_member_legacy(l) for l in legacies]

    return JsonResponse({"legacy_leaderboard": data, "count": len(data)})

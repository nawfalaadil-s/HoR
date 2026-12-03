"""
API endpoints for Living Memory System, Legacy System, and Real World Impact System.
These endpoints allow the frontend to track, retrieve, and celebrate meaningful moments.
"""

import json
import logging

from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.models import User
from django.db.models import Sum, Q

from .auth import AuthorizationManager, InputSanitizer, authenticate_api
from .pagination import paginate_queryset as _paginate_queryset


from .models import (
    LivingMemory,
    LegacyBook,
    RealWorldImpact,
    ImpactMetric,
    Anniversary,
    Milestone,
    MeaningfulConversation,
    UsageSession,
    DailyReflection,
    CouncilMember,
    CommunityEvent,
    MentorshipRelationship,
    Contribution,
    ContributionType,
    ContributionMetric,
    Skill,
    UserSkill,
    AccessibilityPreference,
    LanguagePreference,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


# ── Helper Functions ───────────────────────────────────────────────────────────

def _get_user(user_id: str) -> User | None:
    """Get user by ID."""
    return resolve_user_identifier(user_id)


def _serialize_memory(memory: LivingMemory) -> dict:
    """Serialize a LivingMemory instance to dict."""
    return {
        "id": str(memory.id),
        "memory_type": memory.memory_type,
        "title": memory.title,
        "description": memory.description,
        "context_data": memory.context_data,
        "occurred_at": memory.occurred_at.isoformat(),
        "created_at": memory.created_at.isoformat(),
        "celebrated": memory.celebrated,
    }


def _serialize_legacy_book(book: LegacyBook) -> dict:
    """Serialize a LegacyBook instance to dict."""
    return {
        "id": str(book.id),
        "book_type": book.book_type,
        "title": book.title,
        "period_start": book.period_start.isoformat(),
        "period_end": book.period_end.isoformat(),
        "content": book.content,
        "summary": book.summary,
        "highlights": book.highlights,
        "impact_metrics": book.impact_metrics,
        "generated_at": book.generated_at.isoformat(),
        "viewed": book.viewed,
    }


def _serialize_impact(impact: RealWorldImpact) -> dict:
    """Serialize a RealWorldImpact instance to dict."""
    return {
        "id": str(impact.id),
        "category": impact.category,
        "title": impact.title,
        "description": impact.description,
        "impact_score": impact.impact_score,
        "related_users": impact.related_users,
        "related_guilds": impact.related_guilds,
        "related_projects": impact.related_projects,
        "evidence": impact.evidence,
        "verified": impact.verified,
        "occurred_at": impact.occurred_at.isoformat(),
        "created_at": impact.created_at.isoformat(),
    }


def _serialize_impact_metrics(metrics: ImpactMetric) -> dict:
    """Serialize ImpactMetric instance to dict."""
    return {
        "friendships_formed": metrics.friendships_formed,
        "communities_built": metrics.communities_built,
        "people_helped": metrics.people_helped,
        "projects_completed": metrics.projects_completed,
        "volunteer_work": metrics.volunteer_work,
        "learning_shared": metrics.learning_shared,
        "collaborations": metrics.collaborations,
        "lives_improved": metrics.lives_improved,
        "mentorship_given": metrics.mentorship_given,
        "creative_contributions": metrics.creative_contributions,
        "total_impact_score": metrics.total_impact_score,
        "impact_level": metrics.impact_level,
        "last_calculated": metrics.last_calculated.isoformat(),
    }


def _serialize_anniversary(anniversary: Anniversary) -> dict:
    """Serialize an Anniversary instance to dict."""
    return {
        "id": str(anniversary.id),
        "anniversary_type": anniversary.anniversary_type,
        "title": anniversary.title,
        "description": anniversary.description,
        "original_date": anniversary.original_date.isoformat(),
        "is_annual": anniversary.is_annual,
        "context_data": anniversary.context_data,
        "created_at": anniversary.created_at.isoformat(),
    }


def _serialize_milestone(milestone: Milestone) -> dict:
    """Serialize a Milestone instance to dict."""
    return {
        "id": str(milestone.id),
        "milestone_type": milestone.milestone_type,
        "title": milestone.title,
        "description": milestone.description,
        "achieved_at": milestone.achieved_at.isoformat(),
        "context_data": milestone.context_data,
        "created_at": milestone.created_at.isoformat(),
    }


def _serialize_conversation(conversation: MeaningfulConversation) -> dict:
    """Serialize a MeaningfulConversation instance to dict."""
    return {
        "id": str(conversation.id),
        "participant_ids": conversation.participant_ids,
        "summary": conversation.summary,
        "key_insights": conversation.key_insights,
        "emotional_impact": conversation.emotional_impact,
        "occurred_at": conversation.occurred_at.isoformat(),
        "created_at": conversation.created_at.isoformat(),
    }


# ── Living Memory Endpoints ───────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def memories(request):
    """Get all memories for a user or create a new memory."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        memory_type = request.GET.get("memory_type")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        memories_qs = LivingMemory.objects.filter(user=user)

        if memory_type:
            memories_qs = memories_qs.filter(memory_type=memory_type)

        memories = memories_qs[offset:offset + limit]
        data = [_serialize_memory(m) for m in memories]

        return JsonResponse({"memories": data, "count": len(data)})

    # POST - Create new memory
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    memory_type = body.get("memory_type")
    title = body.get("title")
    description = body.get("description")
    context_data = body.get("context_data", {})
    occurred_at = body.get("occurred_at")

    if not all([user_id, memory_type, title, description]):
        return JsonResponse(
            {"error": "user_id, memory_type, title, and description are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse occurred_at or use now
    if occurred_at:
        try:
            occurred_at = datetime.fromisoformat(occurred_at)
        except ValueError:
            occurred_at = datetime.now()
    else:
        occurred_at = datetime.now()

    memory = LivingMemory.objects.create(
        user=user,
        memory_type=memory_type,
        title=title,
        description=description,
        context_data=context_data,
        occurred_at=occurred_at,
    )

    logger.info(f"[memories] Created memory for {user.username}: {memory_type} - {title}")

    return JsonResponse({"memory": _serialize_memory(memory)}, status=201)


@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def memory_detail(request, memory_id):
    """Update or delete a specific memory."""
    try:
        memory = LivingMemory.objects.get(id=memory_id)
    except LivingMemory.DoesNotExist:
        return JsonResponse({"error": "Memory not found"}, status=404)

    if request.method == "DELETE":
        memory.delete()
        return JsonResponse({"success": True})

    # PATCH - Update memory
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    if "celebrated" in body:
        memory.celebrated = body["celebrated"]

    if "title" in body:
        memory.title = body["title"]

    if "description" in body:
        memory.description = body["description"]

    memory.save()

    return JsonResponse({"memory": _serialize_memory(memory)})


# ── Legacy Book Endpoints ─────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def legacy_books(request):
    """Get all legacy books for a user or generate a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        book_type = request.GET.get("book_type")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        books = LegacyBook.objects.filter(user=user)

        if book_type:
            books = books.filter(book_type=book_type)

        data = [_serialize_legacy_book(b) for b in books]

        return JsonResponse({"legacy_books": data, "count": len(data)})

    # POST - Generate new legacy book
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    book_type = body.get("book_type", "monthly")
    period_start = body.get("period_start")
    period_end = body.get("period_end")

    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse dates or use defaults
    if period_start and period_end:
        try:
            period_start = datetime.fromisoformat(period_start).date()
            period_end = datetime.fromisoformat(period_end).date()
        except ValueError:
            return JsonResponse({"error": "Invalid date format"}, status=400)
    else:
        # Default to last month
        today = datetime.now().date()
        period_end = today
        period_start = today - relativedelta(months=1)

    # Generate legacy book content
    book_data = _generate_legacy_book(user, book_type, period_start, period_end)

    book = LegacyBook.objects.create(
        user=user,
        book_type=book_type,
        title=book_data["title"],
        period_start=period_start,
        period_end=period_end,
        content=book_data["content"],
        summary=book_data["summary"],
        highlights=book_data["highlights"],
        impact_metrics=book_data["impact_metrics"],
    )

    logger.info(f"[legacy_books] Generated {book_type} book for {user.username}")

    return JsonResponse({"legacy_book": _serialize_legacy_book(book)}, status=201)


def _generate_legacy_book(user: User, book_type: str, period_start, period_end) -> dict:
    """Generate legacy book content for a user."""
    # Get memories in period
    memories = LivingMemory.objects.filter(
        user=user,
        occurred_at__date__gte=period_start,
        occurred_at__date__lte=period_end,
    )

    # Get impact events in period
    impacts = RealWorldImpact.objects.filter(
        user=user,
        occurred_at__date__gte=period_start,
        occurred_at__date__lte=period_end,
    )

    # Get milestones in period
    milestones = Milestone.objects.filter(
        user=user,
        achieved_at__date__gte=period_start,
        achieved_at__date__lte=period_end,
    )

    # Get impact metrics
    try:
        impact_metrics = ImpactMetric.objects.get(user=user)
        metrics_data = _serialize_impact_metrics(impact_metrics)
    except ImpactMetric.DoesNotExist:
        metrics_data = {
            "total_impact_score": 0,
            "impact_level": "seed",
        }

    # Build highlights
    highlights = []
    for memory in memories[:10]:
        highlights.append({
            "type": "memory",
            "title": memory.title,
            "description": memory.description,
            "date": memory.occurred_at.isoformat(),
        })

    for impact in impacts[:5]:
        highlights.append({
            "type": "impact",
            "title": impact.title,
            "category": impact.category,
            "date": impact.occurred_at.isoformat(),
        })

    for milestone in milestones[:5]:
        highlights.append({
            "type": "milestone",
            "title": milestone.title,
            "description": milestone.description,
            "date": milestone.achieved_at.isoformat(),
        })

    # Generate title
    if book_type == "monthly":
        title = f"{user.username}'s {period_start.strftime('%B %Y')} Legacy"
    elif book_type == "annual":
        title = f"{user.username}'s {period_start.year} Annual Legacy"
    else:
        title = f"{user.username}'s Legacy Book"

    # Generate summary
    summary = (
        f"From {period_start.strftime('%B %d')} to {period_end.strftime('%B %d, %Y')}, "
        f"{user.username} experienced {memories.count()} meaningful moments, "
        f"created {impacts.count()} positive impacts, and achieved {milestones.count()} milestones. "
        f"Their impact level is {metrics_data.get('impact_level', 'seed').title()}."
    )

    # Build structured content
    content = {
        "period": {
            "start": period_start.isoformat(),
            "end": period_end.isoformat(),
        },
        "memories_count": memories.count(),
        "impacts_count": impacts.count(),
        "milestones_count": milestones.count(),
        "top_memories": [
            {
                "type": m.memory_type,
                "title": m.title,
                "description": m.description,
            }
            for m in memories[:5]
        ],
        "top_impacts": [
            {
                "category": i.category,
                "title": i.title,
                "score": i.impact_score,
            }
            for i in impacts[:5]
        ],
    }

    return {
        "title": title,
        "summary": summary,
        "highlights": highlights,
        "content": content,
        "impact_metrics": metrics_data,
    }


@csrf_exempt
@require_http_methods(["GET"])
def legacy_book_detail(request, book_id):
    """Get a specific legacy book."""
    try:
        book = LegacyBook.objects.get(id=book_id)
    except LegacyBook.DoesNotExist:
        return JsonResponse({"error": "Legacy book not found"}, status=404)

    # Mark as viewed
    if not book.viewed:
        book.viewed = True
        book.save()

    return JsonResponse({"legacy_book": _serialize_legacy_book(book)})


# ── Real World Impact Endpoints ───────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def impacts(request):
    """Get all impact events for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        category = request.GET.get("category")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        impacts_qs = RealWorldImpact.objects.filter(user=user)

        if category:
            impacts_qs = impacts_qs.filter(category=category)

        impacts = impacts_qs[offset:offset + limit]
        data = [_serialize_impact(i) for i in impacts]

        return JsonResponse({"impacts": data, "count": len(data)})

    # POST - Create new impact event
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    category = body.get("category")
    title = body.get("title")
    description = body.get("description")
    impact_score = InputSanitizer.sanitize_integer(body.get("impact_score", 1), min_val=1, max_val=50) or 1
    related_users = body.get("related_users", [])
    related_guilds = body.get("related_guilds", [])
    related_projects = body.get("related_projects", [])
    evidence = body.get("evidence", {})
    occurred_at = body.get("occurred_at")

    if not all([user_id, category, title, description]):
        return JsonResponse(
            {"error": "user_id, category, title, and description are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse occurred_at or use now
    if occurred_at:
        try:
            occurred_at = datetime.fromisoformat(occurred_at)
        except ValueError:
            occurred_at = datetime.now()
    else:
        occurred_at = datetime.now()

    impact = RealWorldImpact.objects.create(
        user=user,
        category=category,
        title=title,
        description=description,
        impact_score=impact_score,
        related_users=related_users,
        related_guilds=related_guilds,
        related_projects=related_projects,
        evidence=evidence,
        occurred_at=occurred_at,
    )

    # Update impact metrics
    _update_impact_metrics(user)

    logger.info(f"[impacts] Created impact for {user.username}: {category} - {title}")

    return JsonResponse({"impact": _serialize_impact(impact)}, status=201)


def _update_impact_metrics(user: User):
    """Update aggregated impact metrics for a user."""
    metrics, created = ImpactMetric.objects.get_or_create(user=user)

    # Aggregate impacts
    impacts = RealWorldImpact.objects.filter(user=user)
    metrics.friendships_formed = impacts.filter(category="friendship_formed").count()
    metrics.communities_built = impacts.filter(category="community_built").count()
    metrics.people_helped = impacts.filter(category="people_helped").count()
    metrics.projects_completed = impacts.filter(category="project_completed").count()
    metrics.volunteer_work = impacts.filter(category="volunteer_work").count()
    metrics.learning_shared = impacts.filter(category="learning_shared").count()
    metrics.collaborations = impacts.filter(category="collaboration").count()
    metrics.lives_improved = impacts.filter(category="life_improved").count()
    metrics.mentorship_given = impacts.filter(category="mentorship").count()
    metrics.creative_contributions = impacts.filter(category="creative_contribution").count()

    # Calculate total score
    metrics.total_impact_score = impacts.aggregate(Sum("impact_score"))["impact_score__sum"] or 0

    # Determine impact level
    score = metrics.total_impact_score
    if score >= 1000:
        metrics.impact_level = "sanctuary"
    elif score >= 500:
        metrics.impact_level = "forest"
    elif score >= 200:
        metrics.impact_level = "tree"
    elif score >= 50:
        metrics.impact_level = "sprout"
    else:
        metrics.impact_level = "seed"

    metrics.save()


@csrf_exempt
@require_http_methods(["GET"])
def impact_metrics(request, user_id):
    """Get impact metrics for a user."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        metrics = ImpactMetric.objects.get(user=user)
    except ImpactMetric.DoesNotExist:
        # Create default metrics
        metrics = ImpactMetric.objects.create(user=user)
        metrics_data = {
            "total_impact_score": 0,
            "impact_level": "seed",
        }
    else:
        metrics_data = _serialize_impact_metrics(metrics)

    return JsonResponse({"impact_metrics": metrics_data})


# ── Anniversary Endpoints ─────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def anniversaries(request):
    """Get all anniversaries for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        upcoming = request.GET.get("upcoming", "false").lower() == "true"

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        anniversaries_qs = Anniversary.objects.filter(user=user)

        if upcoming:
            # Get anniversaries coming up in the next 30 days
            today = datetime.now().date()
            thirty_days = today + timedelta(days=30)
            anniversaries_qs = anniversaries_qs.filter(
                original_date__month__gte=today.month,
                original_date__day__gte=today.day,
            )
            anniversaries_qs = anniversaries_qs.filter(
                original_date__date__lte=thirty_days
            )

        data = [_serialize_anniversary(a) for a in anniversaries_qs]

        return JsonResponse({"anniversaries": data, "count": len(data)})

    # POST - Create new anniversary
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    anniversary_type = body.get("anniversary_type")
    title = body.get("title")
    description = body.get("description")
    original_date = body.get("original_date")
    is_annual = body.get("is_annual", True)
    context_data = body.get("context_data", {})

    if not all([user_id, anniversary_type, title, description, original_date]):
        return JsonResponse(
            {"error": "user_id, anniversary_type, title, description, and original_date are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        original_date = datetime.fromisoformat(original_date).date()
    except ValueError:
        return JsonResponse({"error": "Invalid date format"}, status=400)

    anniversary = Anniversary.objects.create(
        user=user,
        anniversary_type=anniversary_type,
        title=title,
        description=description,
        original_date=original_date,
        is_annual=is_annual,
        context_data=context_data,
    )

    return JsonResponse({"anniversary": _serialize_anniversary(anniversary)}, status=201)


# ── Milestone Endpoints ───────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def milestones(request):
    """Get all milestones for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        milestone_type = request.GET.get("milestone_type")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        milestones_qs = Milestone.objects.filter(user=user)

        if milestone_type:
            milestones_qs = milestones_qs.filter(milestone_type=milestone_type)

        milestones = milestones_qs[offset:offset + limit]
        data = [_serialize_milestone(m) for m in milestones]

        return JsonResponse({"milestones": data, "count": len(data)})

    # POST - Create new milestone
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    milestone_type = body.get("milestone_type")
    title = body.get("title")
    description = body.get("description")
    achieved_at = body.get("achieved_at")
    context_data = body.get("context_data", {})

    if not all([user_id, milestone_type, title, description]):
        return JsonResponse(
            {"error": "user_id, milestone_type, title, and description are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse achieved_at or use now
    if achieved_at:
        try:
            achieved_at = datetime.fromisoformat(achieved_at)
        except ValueError:
            achieved_at = datetime.now()
    else:
        achieved_at = datetime.now()

    milestone = Milestone.objects.create(
        user=user,
        milestone_type=milestone_type,
        title=title,
        description=description,
        achieved_at=achieved_at,
        context_data=context_data,
    )

    logger.info(f"[milestones] Created milestone for {user.username}: {milestone_type} - {title}")

    return JsonResponse({"milestone": _serialize_milestone(milestone)}, status=201)


# ── Meaningful Conversation Endpoints ────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def conversations(request):
    """Get all meaningful conversations for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        conversations = MeaningfulConversation.objects.filter(user=user)[offset:offset + limit]
        data = [_serialize_conversation(c) for c in conversations]

        return JsonResponse({"conversations": data, "count": len(data)})

    # POST - Create new conversation record
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    participant_ids = body.get("participant_ids", [])
    summary = body.get("summary")
    key_insights = body.get("key_insights", [])
    emotional_impact = body.get("emotional_impact")
    occurred_at = body.get("occurred_at")

    if not all([user_id, summary, emotional_impact]):
        return JsonResponse(
            {"error": "user_id, summary, and emotional_impact are required"},
            status=400,
        )

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse occurred_at or use now
    if occurred_at:
        try:
            occurred_at = datetime.fromisoformat(occurred_at)
        except ValueError:
            occurred_at = datetime.now()
    else:
        occurred_at = datetime.now()

    conversation = MeaningfulConversation.objects.create(
        user=user,
        participant_ids=participant_ids,
        summary=summary,
        key_insights=key_insights,
        emotional_impact=emotional_impact,
        occurred_at=occurred_at,
    )

    return JsonResponse({"conversation": _serialize_conversation(conversation)}, status=201)


# ── Dashboard Endpoints ───────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET"])
def memory_dashboard(request, user_id):
    """Get a comprehensive memory dashboard for a user."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get recent memories
    recent_memories = LivingMemory.objects.filter(user=user)[:10]
    memories_data = [_serialize_memory(m) for m in recent_memories]

    # Get upcoming anniversaries
    today = datetime.now().date()
    thirty_days = today + timedelta(days=30)
    upcoming_anniversaries = Anniversary.objects.filter(
        user=user,
        original_date__month__gte=today.month,
        original_date__day__gte=today.day,
    )
    anniversaries_data = [_serialize_anniversary(a) for a in upcoming_anniversaries[:5]]

    # Get recent milestones
    recent_milestones = Milestone.objects.filter(user=user)[:5]
    milestones_data = [_serialize_milestone(m) for m in recent_milestones]

    # Get impact metrics
    try:
        impact_metrics = ImpactMetric.objects.get(user=user)
        metrics_data = _serialize_impact_metrics(impact_metrics)
    except ImpactMetric.DoesNotExist:
        metrics_data = {
            "total_impact_score": 0,
            "impact_level": "seed",
        }

    # Get recent impacts
    recent_impacts = RealWorldImpact.objects.filter(user=user)[:5]
    impacts_data = [_serialize_impact(i) for i in recent_impacts]

    # Get legacy books
    legacy_books = LegacyBook.objects.filter(user=user)[:5]
    books_data = [_serialize_legacy_book(b) for b in legacy_books]

    return JsonResponse({
        "recent_memories": memories_data,
        "upcoming_anniversaries": anniversaries_data,
        "recent_milestones": milestones_data,
        "impact_metrics": metrics_data,
        "recent_impacts": impacts_data,
        "legacy_books": books_data,
    })


# ─── Time Well Spent System ────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def usage_sessions(request):
    """Get usage sessions for a user or create a new session."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        sessions = UsageSession.objects.filter(user=user)[offset:offset + limit]
        data = [_serialize_usage_session(s) for s in sessions]

        return JsonResponse({"sessions": data, "count": len(data)})

    # POST - Create new session
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    started_at = body.get("started_at")
    ended_at = body.get("ended_at")
    duration_minutes = body.get("duration_minutes", 0)
    break_taken = body.get("break_taken", False)
    break_duration_minutes = body.get("break_duration_minutes", 0)
    activities = body.get("activities", [])
    mood_before = body.get("mood_before")
    mood_after = body.get("mood_after")
    reflection = body.get("reflection")

    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse timestamps
    if started_at:
        started_at = datetime.fromisoformat(started_at)
    else:
        started_at = datetime.now()

    if ended_at:
        try:
            ended_at = datetime.fromisoformat(ended_at)
        except ValueError:
            ended_at = None

    session = UsageSession.objects.create(
        user=user,
        started_at=started_at,
        ended_at=ended_at,
        duration_minutes=duration_minutes,
        break_taken=break_taken,
        break_duration_minutes=break_duration_minutes,
        activities=activities,
        mood_before=mood_before,
        mood_after=mood_after,
        reflection=reflection,
    )

    logger.info(f"[usage_sessions] Created session for {user.username}: {duration_minutes} minutes")

    return JsonResponse({"session": _serialize_usage_session(session)}, status=201)


def _serialize_usage_session(session: UsageSession) -> dict:
    """Serialize a UsageSession instance to dict."""
    return {
        "id": str(session.id),
        "started_at": session.started_at.isoformat(),
        "ended_at": session.ended_at.isoformat() if session.ended_at else None,
        "duration_minutes": session.duration_minutes,
        "break_taken": session.break_taken,
        "break_duration_minutes": session.break_duration_minutes,
        "activities": session.activities,
        "mood_before": session.mood_before,
        "mood_after": session.mood_after,
        "reflection": session.reflection,
        "created_at": session.created_at.isoformat(),
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def daily_reflections(request):
    """Get daily reflections for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 30), min_val=1, max_val=100) or 30
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        reflections = DailyReflection.objects.filter(user=user)[offset:offset + limit]
        data = [_serialize_daily_reflection(r) for r in reflections]

        return JsonResponse({"reflections": data, "count": len(data)})

    # POST - Create new reflection
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    date = body.get("date")
    highlights = body.get("highlights", [])
    challenges = body.get("challenges", [])
    gratitude = body.get("gratitude")
    lessons_learned = body.get("lessons_learned")
    tomorrow_intention = body.get("tomorrow_intention")
    mood_rating = body.get("mood_rating")

    if not user_id or not date:
        return JsonResponse({"error": "user_id and date are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse date
    try:
        date_obj = datetime.fromisoformat(date).date()
    except ValueError:
        return JsonResponse({"error": "Invalid date format"}, status=400)

    # Create or update reflection
    reflection, created = DailyReflection.objects.update_or_create(
        user=user,
        date=date_obj,
        defaults={
            "highlights": highlights,
            "challenges": challenges,
            "gratitude": gratitude,
            "lessons_learned": lessons_learned,
            "tomorrow_intention": tomorrow_intention,
            "mood_rating": mood_rating,
        }
    )

    logger.info(f"[daily_reflections] {'Created' if created else 'Updated'} reflection for {user.username}")

    return JsonResponse({"reflection": _serialize_daily_reflection(reflection)}, status=201 if created else 200)


def _serialize_daily_reflection(reflection: DailyReflection) -> dict:
    """Serialize a DailyReflection instance to dict."""
    return {
        "id": str(reflection.id),
        "date": reflection.date.isoformat(),
        "highlights": reflection.highlights,
        "challenges": reflection.challenges,
        "gratitude": reflection.gratitude,
        "lessons_learned": reflection.lessons_learned,
        "tomorrow_intention": reflection.tomorrow_intention,
        "mood_rating": reflection.mood_rating,
        "created_at": reflection.created_at.isoformat(),
    }


# ─── Community Council System ──────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def council_members(request):
    """Get council members or appoint a new member (admin only for POST)."""
    if request.method == "GET":
        role = request.GET.get("role")
        active_only = request.GET.get("active_only", "true").lower() == "true"
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        members_qs = CouncilMember.objects.select_related("user").all()

        if role:
            members_qs = members_qs.filter(role=role)

        if active_only:
            members_qs = members_qs.filter(is_active=True)

        total = members_qs.count()
        data = [_serialize_council_member(m) for m in members_qs[offset:offset + limit]]

        return JsonResponse({"council_members": data, "count": len(data), "total": total})

    if not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Only administrators can appoint council members"}, status=403)

    # POST - Appoint new council member
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    role = body.get("role")
    responsibilities = body.get("responsibilities", [])
    expires_at = body.get("expires_at")

    if not user_id or not role:
        return JsonResponse({"error": "user_id and role are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Parse expires_at if provided
    expires_at_dt = None
    if expires_at:
        try:
            expires_at_dt = datetime.fromisoformat(expires_at)
        except ValueError:
            return JsonResponse({"error": "Invalid expires_at format"}, status=400)

    member = CouncilMember.objects.create(
        user=user,
        role=role,
        responsibilities=responsibilities,
        expires_at=expires_at_dt,
    )

    logger.info(f"[council_members] Appointed {user.username} as {role}")

    return JsonResponse({"council_member": _serialize_council_member(member)}, status=201)


def _serialize_council_member(member: CouncilMember) -> dict:
    """Serialize a CouncilMember instance to dict."""
    return {
        "id": str(member.id),
        "user_id": member.user.id,
        "username": member.user.username,
        "display_name": member.user.profile.display_name if hasattr(member.user, 'profile') else None,
        "avatar_url": member.user.profile.avatar_url if hasattr(member.user, 'profile') else None,
        "role": member.role,
        "role_display": member.get_role_display(),
        "appointed_at": member.appointed_at.isoformat(),
        "expires_at": member.expires_at.isoformat() if member.expires_at else None,
        "is_active": member.is_active,
        "responsibilities": member.responsibilities,
        "reputation_score": member.reputation_score,
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def community_events(request):
    """Get community events or create a new one."""
    if request.method == "GET":
        event_type = request.GET.get("event_type")
        upcoming = request.GET.get("upcoming", "false").lower() == "true"

        events = CommunityEvent.objects.select_related("organizer").all()

        if event_type:
            events = events.filter(event_type=event_type)

        if upcoming:
            events = events.filter(start_date__gte=datetime.now())

        events = events.order_by("-start_date")
        items, total, limit, offset = _paginate_queryset(events, request, default_limit=25)
        data = [_serialize_community_event(e) for e in items]

        return JsonResponse({"events": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new event
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    title = body.get("title")
    description = body.get("description")
    event_type = body.get("event_type")
    organizer_id = body.get("organizer_id")
    start_date = body.get("start_date")
    end_date = body.get("end_date")
    location = body.get("location")
    max_participants = body.get("max_participants")
    requirements = body.get("requirements", [])
    rewards = body.get("rewards", [])
    is_public = body.get("is_public", True)

    if not all([title, description, event_type, start_date, end_date]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    if organizer_id not in (None, ""):
        claimed_org = _get_user(organizer_id)
        if claimed_org is None or (claimed_org.pk != request.user.pk and not AuthorizationManager.has_role(request.user, "admin", request)):
            return JsonResponse({"error": "Cannot create an event on behalf of another user"}, status=403)
        organizer = claimed_org
    else:
        organizer = request.user

    # Parse dates
    try:
        start_dt = datetime.fromisoformat(start_date)
        end_dt = datetime.fromisoformat(end_date)
    except ValueError:
        return JsonResponse({"error": "Invalid date format"}, status=400)

    event = CommunityEvent.objects.create(
        title=title,
        description=description,
        event_type=event_type,
        organizer=organizer,
        start_date=start_dt,
        end_date=end_dt,
        location=location,
        max_participants=max_participants,
        requirements=requirements,
        rewards=rewards,
        is_public=is_public,
    )

    logger.info(f"[community_events] Created event: {title}")

    return JsonResponse({"event": _serialize_community_event(event)}, status=201)


def _serialize_community_event(event: CommunityEvent) -> dict:
    """Serialize a CommunityEvent instance to dict."""
    return {
        "id": str(event.id),
        "title": event.title,
        "description": event.description,
        "event_type": event.event_type,
        "event_type_display": event.get_event_type_display(),
        "organizer_id": event.organizer.id,
        "organizer_name": event.organizer.username,
        "start_date": event.start_date.isoformat(),
        "end_date": event.end_date.isoformat(),
        "location": event.location,
        "max_participants": event.max_participants,
        "participants_count": event.participants.count(),
        "requirements": event.requirements,
        "rewards": event.rewards,
        "is_public": event.is_public,
        "created_at": event.created_at.isoformat(),
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def mentorship_relationships(request):
    """Get mentorship relationships or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        role = request.GET.get("role")  # "mentor" or "mentee"

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        if role == "mentor":
            relationships = MentorshipRelationship.objects.filter(mentor=user)
        elif role == "mentee":
            relationships = MentorshipRelationship.objects.filter(mentee=user)
        else:
            relationships = MentorshipRelationship.objects.filter(
                Q(mentor=user) | Q(mentee=user)
            )

        data = [_serialize_mentorship(r) for r in relationships]

        return JsonResponse({"relationships": data, "count": len(data)})

    # POST - Create new mentorship relationship
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    mentor_id = body.get("mentor_id")
    mentee_id = body.get("mentee_id")
    goals = body.get("goals", [])

    if not mentor_id or not mentee_id:
        return JsonResponse({"error": "mentor_id and mentee_id are required"}, status=400)

    mentor = _get_user(mentor_id)
    mentee = _get_user(mentee_id)

    if not mentor or not mentee:
        return JsonResponse({"error": "Mentor or mentee not found"}, status=404)

    if request.user.pk not in (mentor.pk, mentee.pk) and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Forbidden"}, status=403)

    # Check if relationship already exists
    if MentorshipRelationship.objects.filter(mentor=mentor, mentee=mentee).exists():
        return JsonResponse({"error": "Mentorship relationship already exists"}, status=400)

    relationship = MentorshipRelationship.objects.create(
        mentor=mentor,
        mentee=mentee,
        goals=goals,
    )

    logger.info(f"[mentorship] Created relationship: {mentor.username} mentoring {mentee.username}")

    return JsonResponse({"relationship": _serialize_mentorship(relationship)}, status=201)


def _serialize_mentorship(rel: MentorshipRelationship) -> dict:
    """Serialize a MentorshipRelationship instance to dict."""
    return {
        "id": str(rel.id),
        "mentor_id": rel.mentor.id,
        "mentor_name": rel.mentor.username,
        "mentee_id": rel.mentee.id,
        "mentee_name": rel.mentee.username,
        "status": rel.status,
        "goals": rel.goals,
        "started_at": rel.started_at.isoformat(),
        "ended_at": rel.ended_at.isoformat() if rel.ended_at else None,
        "sessions_completed": rel.sessions_completed,
        "notes": rel.notes,
    }


# ─── Contribution Economy System ────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def contributions(request):
    """Get contributions for a user or create a new one."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")
        category = request.GET.get("category")
        limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
        offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        contributions_qs = Contribution.objects.filter(user=user)

        if category:
            contributions_qs = contributions_qs.filter(contribution_type__category=category)

        contributions = contributions_qs[offset:offset + limit]
        data = [_serialize_contribution(c) for c in contributions]

        return JsonResponse({"contributions": data, "count": len(data)})

    # POST - Create new contribution
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    contribution_type_id = body.get("contribution_type_id")
    title = body.get("title")
    description = body.get("description")
    points_earned = body.get("points_earned")
    related_users = body.get("related_users", [])
    related_content = body.get("related_content", {})
    evidence = body.get("evidence", {})
    occurred_at = body.get("occurred_at")

    if not all([user_id, contribution_type_id, title, description, points_earned]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        contribution_type = ContributionType.objects.get(id=contribution_type_id)
    except ContributionType.DoesNotExist:
        return JsonResponse({"error": "Contribution type not found"}, status=404)

    # Bound points_earned to the contribution type's base_points (or admin override)
    max_points = max(1, contribution_type.base_points * 2)
    points_earned = InputSanitizer.sanitize_integer(points_earned, min_val=1, max_val=max_points) or contribution_type.base_points

    # Parse occurred_at or use now
    if occurred_at:
        try:
            occurred_at = datetime.fromisoformat(occurred_at)
        except ValueError:
            occurred_at = datetime.now()
    else:
        occurred_at = datetime.now()

    contribution = Contribution.objects.create(
        user=user,
        contribution_type=contribution_type,
        title=title,
        description=description,
        points_earned=points_earned,
        related_users=related_users,
        related_content=related_content,
        evidence=evidence,
        occurred_at=occurred_at,
    )

    # Update contribution metrics
    _update_contribution_metrics(user)

    logger.info(f"[contributions] Created contribution for {user.username}: {title}")

    return JsonResponse({"contribution": _serialize_contribution(contribution)}, status=201)


def _serialize_contribution(contribution: Contribution) -> dict:
    """Serialize a Contribution instance to dict."""
    return {
        "id": str(contribution.id),
        "contribution_type": contribution.contribution_type.name,
        "category": contribution.contribution_type.category,
        "title": contribution.title,
        "description": contribution.description,
        "points_earned": contribution.points_earned,
        "related_users": contribution.related_users,
        "related_content": contribution.related_content,
        "evidence": contribution.evidence,
        "verified": contribution.verified,
        "occurred_at": contribution.occurred_at.isoformat(),
        "created_at": contribution.created_at.isoformat(),
    }


def _update_contribution_metrics(user: User):
    """Update aggregated contribution metrics for a user."""
    metrics, created = ContributionMetric.objects.get_or_create(user=user)

    # Aggregate contributions
    contributions = Contribution.objects.filter(user=user)
    metrics.helping_count = contributions.filter(contribution_type__category="helping").count()
    metrics.creating_count = contributions.filter(contribution_type__category="creating").count()
    metrics.teaching_count = contributions.filter(contribution_type__category="teaching").count()
    metrics.organizing_count = contributions.filter(contribution_type__category="organizing").count()
    metrics.supporting_count = contributions.filter(contribution_type__category="supporting").count()
    metrics.innovating_count = contributions.filter(contribution_type__category="innovating").count()

    # Calculate totals
    metrics.total_contributions = contributions.count()
    metrics.total_points = contributions.aggregate(Sum("points_earned"))["points_earned__sum"] or 0

    # Determine reputation level
    total_points = metrics.total_points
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

    metrics.save()


@csrf_exempt
@require_http_methods(["GET"])
@authenticate_api
def contribution_metrics(request, user_id):
    """Get contribution metrics for a user."""
    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        metrics = ContributionMetric.objects.get(user=user)
        metrics_data = {
            "helping_count": metrics.helping_count,
            "creating_count": metrics.creating_count,
            "teaching_count": metrics.teaching_count,
            "organizing_count": metrics.organizing_count,
            "supporting_count": metrics.supporting_count,
            "innovating_count": metrics.innovating_count,
            "total_contributions": metrics.total_contributions,
            "total_points": metrics.total_points,
            "reputation_level": metrics.reputation_level,
        }
    except ContributionMetric.DoesNotExist:
        metrics_data = {
            "total_contributions": 0,
            "total_points": 0,
            "reputation_level": "helper",
        }

    return JsonResponse({"contribution_metrics": metrics_data})


@csrf_exempt
@require_http_methods(["GET"])
def contribution_types(request):
    """Get all active contribution types."""
    types = ContributionType.objects.filter(is_active=True)
    data = [_serialize_contribution_type(t) for t in types]

    return JsonResponse({"contribution_types": data, "count": len(data)})


def _serialize_contribution_type(ct: ContributionType) -> dict:
    """Serialize a ContributionType instance to dict."""
    return {
        "id": str(ct.id),
        "name": ct.name,
        "category": ct.category,
        "category_display": ct.get_category_display(),
        "description": ct.description,
        "base_points": ct.base_points,
        "icon": ct.icon,
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def skills(request):
    """Get all skills or create a new one."""
    if request.method == "GET":
        category = request.GET.get("category")
        difficulty = request.GET.get("difficulty")

        skills_qs = Skill.objects.all().order_by("category", "name")

        if category:
            skills_qs = skills_qs.filter(category=category)

        if difficulty:
            skills_qs = skills_qs.filter(difficulty=difficulty)

        items, total, limit, offset = _paginate_queryset(skills_qs, request, default_limit=50)
        data = [_serialize_skill(s) for s in items]

        return JsonResponse({"skills": data, "count": len(data), "total": total, "limit": limit, "offset": offset})

    # POST - Create new skill (admin/council only)
    if not AuthorizationManager.has_any_role(request.user, ("council", "admin", "superadmin"), request):
        return JsonResponse({"error": "Insufficient permissions"}, status=403)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = body.get("name")
    description = body.get("description")
    category = body.get("category")
    difficulty = body.get("difficulty")

    if not all([name, description, category, difficulty]):
        return JsonResponse({"error": "Missing required fields"}, status=400)

    skill = Skill.objects.create(
        name=name,
        description=description,
        category=category,
        difficulty=difficulty,
    )

    return JsonResponse({"skill": _serialize_skill(skill)}, status=201)


def _serialize_skill(skill: Skill) -> dict:
    """Serialize a Skill instance to dict."""
    return {
        "id": str(skill.id),
        "name": skill.name,
        "description": skill.description,
        "category": skill.category,
        "difficulty": skill.difficulty,
        "difficulty_display": skill.get_difficulty_display(),
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def user_skills(request):
    """Get user skills or add a new skill."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        user_skills = UserSkill.objects.filter(user=user)
        data = [_serialize_user_skill(us) for us in user_skills]

        return JsonResponse({"user_skills": data, "count": len(data)})

    # POST - Add skill to user
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    skill_id = body.get("skill_id")
    proficiency = body.get("proficiency", "learning")

    if not user_id or not skill_id:
        return JsonResponse({"error": "user_id and skill_id are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    try:
        skill = Skill.objects.get(id=skill_id)
    except Skill.DoesNotExist:
        return JsonResponse({"error": "Skill not found"}, status=404)

    user_skill, created = UserSkill.objects.get_or_create(
        user=user,
        skill=skill,
        defaults={"proficiency": proficiency}
    )

    logger.info(f"[user_skills] {'Added' if created else 'Updated'} skill {skill.name} for {user.username}")

    return JsonResponse({"user_skill": _serialize_user_skill(user_skill)}, status=201 if created else 200)


def _serialize_user_skill(user_skill: UserSkill) -> dict:
    """Serialize a UserSkill instance to dict."""
    return {
        "id": str(user_skill.id),
        "skill_id": str(user_skill.skill.id),
        "skill_name": user_skill.skill.name,
        "category": user_skill.skill.category,
        "difficulty": user_skill.skill.difficulty,
        "proficiency": user_skill.proficiency,
        "proficiency_display": user_skill.get_proficiency_display(),
        "learned_at": user_skill.learned_at.isoformat(),
        "last_practiced": user_skill.last_practiced.isoformat(),
        "teaching_sessions": user_skill.teaching_sessions,
    }


# ─── Accessibility & Inclusion System ──────────────────────────────────────────

@csrf_exempt
@require_http_methods(["GET", "POST"])
def accessibility_preferences(request):
    """Get or update user accessibility preferences."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        try:
            prefs = user.accessibility_preferences
            data = _serialize_accessibility_preferences(prefs)
        except AccessibilityPreference.DoesNotExist:
            # Create default preferences
            prefs = AccessibilityPreference.objects.create(user=user)
            data = _serialize_accessibility_preferences(prefs)

        return JsonResponse({"accessibility_preferences": data})

    # POST - Create or update preferences
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    if not user_id:
        return JsonResponse({"error": "user_id is required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # Get or create preferences
    prefs, created = AccessibilityPreference.objects.get_or_create(user=user)

    # Update fields
    for field in [
        "high_contrast", "large_text", "reduced_motion", "screen_reader_optimized",
        "keyboard_navigation", "voice_control", "simplified_interface",
        "language", "text_size", "reading_guide", "focus_indicators", "content_warnings"
    ]:
        if field in body:
            setattr(prefs, field, body[field])

    prefs.save()

    logger.info(f"[accessibility] {'Created' if created else 'Updated'} preferences for {user.username}")

    return JsonResponse({"accessibility_preferences": _serialize_accessibility_preferences(prefs)})


def _serialize_accessibility_preferences(prefs: AccessibilityPreference) -> dict:
    """Serialize AccessibilityPreference instance to dict."""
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


@csrf_exempt
@require_http_methods(["GET", "POST"])
def language_preferences(request):
    """Get or update user language preferences."""
    if request.method == "GET":
        user_id = request.GET.get("user_id")

        if not user_id:
            return JsonResponse({"error": "user_id is required"}, status=400)

        user = _get_user(user_id)
        if not user:
            return JsonResponse({"error": "User not found"}, status=404)

        languages = LanguagePreference.objects.filter(user=user)
        data = [_serialize_language_preference(lang) for lang in languages]

        return JsonResponse({"language_preferences": data, "count": len(data)})

    # POST - Add language preference
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    user_id = body.get("user_id")
    language_code = body.get("language_code")
    language_name = body.get("language_name")
    is_primary = body.get("is_primary", False)
    proficiency = body.get("proficiency", "conversational")

    if not user_id or not language_code or not language_name:
        return JsonResponse({"error": "user_id, language_code, and language_name are required"}, status=400)

    user = _get_user(user_id)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)

    # If setting as primary, unset other primary languages
    if is_primary:
        LanguagePreference.objects.filter(user=user, is_primary=True).update(is_primary=False)

    language, created = LanguagePreference.objects.get_or_create(
        user=user,
        language_code=language_code,
        defaults={
            "language_name": language_name,
            "is_primary": is_primary,
            "proficiency": proficiency,
        }
    )

    logger.info(f"[languages] {'Added' if created else 'Updated'} language {language_name} for {user.username}")

    return JsonResponse({"language_preference": _serialize_language_preference(language)}, status=201 if created else 200)


def _serialize_language_preference(lang: LanguagePreference) -> dict:
    """Serialize a LanguagePreference instance to dict."""
    return {
        "id": str(lang.id),
        "language_code": lang.language_code,
        "language_name": lang.language_name,
        "is_primary": lang.is_primary,
        "proficiency": lang.proficiency,
        "proficiency_display": lang.get_proficiency_display(),
    }

"""
Unified Living Experience - The final API that brings everything together.
This is the single endpoint that provides the complete living kingdom experience.
Every system works together through this unified interface.
"""

import logging
from datetime import datetime, timedelta
from typing import Dict, Any
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .cassie_orchestrator import CassieOrchestrator, get_cassie_experience
from .civilization_system import CivilizationSystem
from .real_world_bridge import RealWorldBridge
from .legacy_continuation import LegacyContinuationSystem
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie")


@csrf_exempt
@require_http_methods(["GET"])
def unified_living_experience(request, user_id: str):
    """
    The unified living experience API.
    This single endpoint provides everything a member needs to feel at home.
    
    Returns:
    - Daily purpose (Why am I here?)
    - Recommendations (Who needs me?)
    - Memories (Who remembered me?)
    - Kingdom status (What changed?)
    - Opportunities (What will I create today?)
    - Surprises (The kingdom's gifts)
    - Serendipity (Meaningful moments)
    - Connections (Invisible threads)
    - Civilization (Kingdom identity)
    - Real world (Bridge to life)
    - Legacy (Your lasting impact)
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        # Initialize all systems
        cassie = CassieOrchestrator(user)
        civilization = CivilizationSystem()
        real_world = RealWorldBridge(user)
        legacy = LegacyContinuationSystem(user)
        
        # Build the complete experience
        experience = {
            # The 5 questions
            "why_am_i_here": cassie.orchestrate_daily_purpose(),
            "who_needs_me": cassie.orchestrate_recommendations(),
            "who_remembered_me": cassie.orchestrate_memories(),
            "what_changed": cassie.orchestrate_kingdom_status(),
            "what_will_i_create": {
                "opportunities": cassie.orchestrate_recommendations(),
                "serendipity": cassie.orchestrate_serendipity(),
            },
            
            # Kingdom life
            "kingdom": {
                "greeting": civilization.get_kingdom_greeting(user),
                "symbols": civilization.get_kingdom_symbols(),
                "traditions": civilization.get_kingdom_traditions(),
                "ceremonies": civilization.get_kingdom_ceremonies(),
                "lore": civilization.get_kingdom_lore(),
                "identity": civilization.get_kingdom_identity(),
                "locations": civilization.get_living_locations(),
                "guild_culture": civilization.get_guild_culture(),
            },
            
            # Invisible connections
            "connections": cassie.orchestrate_connections(),
            
            # Proactive surprises
            "surprises": cassie.orchestrate_surprises(),
            
            # Real world bridge
            "real_world": {
                "opportunities": real_world.get_real_world_opportunities(),
                "impact_history": real_world.get_real_world_impact_history(),
                "impact_stats": real_world.get_real_world_impact_stats(),
                "legacy_plan": real_world.get_legacy_continuation_plan(),
            },
            
            # Legacy continuation
            "legacy": {
                "continuation_plan": legacy.get_legacy_continuation_plan(),
                "impact_report": legacy.get_legacy_impact_report(),
                "wisdom_archive": legacy.get_wisdom_archive(),
                "time_capsule_suggestions": real_world.get_time_capsule_suggestions(),
            },
            
            # User context
            "user_context": cassie.context,
            
            # Metadata
            "generated_at": datetime.now().isoformat(),
            "cassie_presence": "Cassie is here, watching over the kingdom, connecting hearts and creating moments of meaning.",
            "kingdom_alive": True,
        }
        
        return JsonResponse({"experience": experience})
        
    except Exception as e:
        logger.error(f"Error generating unified experience: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def kingdom_home(request, user_id: str):
    """
    The kingdom home page experience.
    Simplified version of the unified experience for the home page.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        cassie = CassieOrchestrator(user)
        civilization = CivilizationSystem()
        
        home = {
            # Welcome
            "welcome": civilization.get_kingdom_greeting(user),
            
            # The 5 questions (simplified)
            "why_am_i_here": cassie.orchestrate_daily_purpose(),
            "who_needs_me": cassie.orchestrate_recommendations()[:3],
            "who_remembered_me": cassie.orchestrate_memories()[:3],
            "what_changed": cassie.orchestrate_kingdom_status(),
            "opportunities": cassie.orchestrate_recommendations()[:3],
            
            # Quick stats
            "stats": {
                "friends": cassie.context.get("friend_count", 0),
                "quests_completed": cassie.context.get("completed_quests_count", 0),
                "discoveries": cassie.context.get("discovery_count", 0),
                "impact_score": cassie.context.get("lives_touched", 0),
            },
            
            # Cassie's presence
            "cassie_message": "Welcome home. The kingdom is alive because of you.",
        }
        
        return JsonResponse({"home": home})
        
    except Exception as e:
        logger.error(f"Error generating kingdom home: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def cassie_moment(request, user_id: str, moment_type: str):
    """
    Trigger a specific Cassie moment.
    Moment types: surprise, serendipity, memory, connection
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        cassie = CassieOrchestrator(user)
        
        if moment_type == "surprise":
            data = {"surprises": cassie.orchestrate_surprises()}
        elif moment_type == "serendipity":
            data = {"serendipity": cassie.orchestrate_serendipity()}
        elif moment_type == "memory":
            data = {"memories": cassie.orchestrate_memories()}
        elif moment_type == "connection":
            data = {"connections": cassie.orchestrate_connections()}
        else:
            return JsonResponse({"error": "Unknown moment type"}, status=400)
        
        data["cassie_note"] = "Cassie is always here, creating moments of meaning."
        data["timestamp"] = datetime.now().isoformat()
        
        return JsonResponse(data)
        
    except Exception as e:
        logger.error(f"Error triggering Cassie moment: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def kingdom_culture(request, user_id: str):
    """
    Get the complete kingdom culture and identity.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        civilization = CivilizationSystem()
        culture = civilization.get_community_identity()
        
        return JsonResponse({"culture": culture})
        
    except Exception as e:
        logger.error(f"Error fetching kingdom culture: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def legacy_report(request, user_id: str):
    """
    Get a comprehensive legacy report for a user.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        legacy = LegacyContinuationSystem(user)
        report = legacy.get_legacy_impact_report()
        
        return JsonResponse({"legacy_report": report})
        
    except Exception as e:
        logger.error(f"Error generating legacy report: {e}")
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def record_real_world_impact(request, user_id: str):
    """
    Record a real-world impact.
    """
    try:
        user = resolve_user_identifier(user_id)
        if not user:
            raise User.DoesNotExist
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)
    
    try:
        import json
        body = json.loads(request.body)
        
        category = body.get("category")
        title = body.get("title")
        description = body.get("description")
        impact_score = body.get("impact_score", 1)
        related_users = body.get("related_users", [])
        evidence = body.get("evidence", {})
        
        if not category or not title or not description:
            return JsonResponse({"error": "Missing required fields"}, status=400)
        
        bridge = RealWorldBridge(user)
        result = bridge.record_real_world_impact(
            category=category,
            title=title,
            description=description,
            impact_score=impact_score,
            related_users=related_users,
            evidence=evidence
        )
        
        return JsonResponse(result)
        
    except Exception as e:
        logger.error(f"Error recording real-world impact: {e}")
        return JsonResponse({"error": str(e)}, status=500)

"""
Health Check System for House of Ravana
Provides comprehensive health checks for all system components
"""

import logging
from django.http import JsonResponse
from django.db import connection
from django.conf import settings
import redis
import json

logger = logging.getLogger("cassie.health")

def health_check(request):
    """
    Comprehensive health check endpoint
    Returns status of all system components
    """
    health_status = {
        "status": "healthy",
        "timestamp": None,
        "components": {}
    }
    
    import datetime
    health_status["timestamp"] = datetime.datetime.now().isoformat()
    
    # Check database
    try:
        cursor = connection.cursor()
        cursor.execute("SELECT 1")
        health_status["components"]["database"] = {
            "status": "healthy",
            "message": "Database connection successful"
        }
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status["components"]["database"] = {
            "status": "unhealthy",
            "message": str(e)
        }
        health_status["status"] = "degraded"
    
    # Check Redis (if configured)
    try:
        if hasattr(settings, 'REDIS_URL') and settings.REDIS_URL:
            r = redis.from_url(settings.REDIS_URL)
            r.ping()
            health_status["components"]["redis"] = {
                "status": "healthy",
                "message": "Redis connection successful"
            }
        else:
            health_status["components"]["redis"] = {
                "status": "not_configured",
                "message": "Redis URL not configured"
            }
    except Exception as e:
        logger.error(f"Redis health check failed: {e}")
        health_status["components"]["redis"] = {
            "status": "unhealthy",
            "message": str(e)
        }
        health_status["status"] = "degraded"
    
    # Check OpenAI API (if configured)
    try:
        if hasattr(settings, 'OPENAI_API_KEY') and settings.OPENAI_API_KEY:
            health_status["components"]["openai"] = {
                "status": "configured",
                "message": "OpenAI API key configured"
            }
        else:
            health_status["components"]["openai"] = {
                "status": "not_configured",
                "message": "OpenAI API key not configured (optional)"
            }
    except Exception as e:
        health_status["components"]["openai"] = {
            "status": "error",
            "message": str(e)
        }
    
    # Check Supabase (if configured)
    try:
        if hasattr(settings, 'SUPABASE_URL') and settings.SUPABASE_URL:
            health_status["components"]["supabase"] = {
                "status": "configured",
                "message": "Supabase URL configured"
            }
        else:
            health_status["components"]["supabase"] = {
                "status": "not_configured",
                "message": "Supabase not configured (optional)"
            }
    except Exception as e:
        health_status["components"]["supabase"] = {
            "status": "error",
            "message": str(e)
        }
    
    # Check Celery (if configured)
    try:
        from celery import current_app
        inspect = current_app.control.inspect()
        active_workers = inspect.active()
        if active_workers:
            health_status["components"]["celery"] = {
                "status": "healthy",
                "message": f"Celery workers active: {len(active_workers)}"
            }
        else:
            health_status["components"]["celery"] = {
                "status": "no_workers",
                "message": "No active Celery workers found"
            }
    except Exception as e:
        health_status["components"]["celery"] = {
            "status": "not_configured",
            "message": "Celery not configured or not running"
        }
    
    # Determine overall status
    if health_status["status"] == "degraded":
        return JsonResponse(health_status, status=503)
    
    return JsonResponse(health_status, status=200)


def readiness_check(request):
    """
    Kubernetes readiness probe
    Checks if the application is ready to serve traffic
    """
    try:
        # Check database connection
        cursor = connection.cursor()
        cursor.execute("SELECT 1")
        
        return JsonResponse({"status": "ready"}, status=200)
    except Exception as e:
        logger.error(f"Readiness check failed: {e}")
        return JsonResponse({"status": "not_ready", "error": str(e)}, status=503)


def liveness_check(request):
    """
    Kubernetes liveness probe
    Checks if the application is running
    """
    return JsonResponse({"status": "alive"}, status=200)

</parameter>
<task_progress>
- [x] Examine project structure
- [x] Check existing tests
- [x] Check Docker/CI/CD setup
- [x] Document verification status
- [x] Create comprehensive report
- [x] Create Docker configuration
- [x] Create CI/CD pipeline
- [x] Create health checks
- [ ] Create monitoring setup
- [ ] Final QA
</task_progress>
</write_to_file>
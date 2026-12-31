# Developer: Nawfal Aadil S (Co-Founder)
"""Aggregated API v1 router combining all House of Ravana domain routers."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    auth,
    calls,
    chat,
    feed,
    games,
    health,
    identity,
    kingdom,
    kingdom_engine,
    legacy,
    living_engine,
    memory,
    messages,
    onboarding,
    personalization,
    privacy,
    stories,
    unified_living,
    wellbeing,
)

api_v1_router = APIRouter()

api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(identity.router)
api_v1_router.include_router(personalization.router)
api_v1_router.include_router(chat.router)
api_v1_router.include_router(privacy.router)
api_v1_router.include_router(admin.router)
api_v1_router.include_router(memory.router)
api_v1_router.include_router(onboarding.router)
api_v1_router.include_router(kingdom.router)
api_v1_router.include_router(wellbeing.router)
api_v1_router.include_router(legacy.router)
api_v1_router.include_router(living_engine.router)
api_v1_router.include_router(kingdom_engine.router)
api_v1_router.include_router(unified_living.router)
api_v1_router.include_router(games.router)
api_v1_router.include_router(messages.users_router)
api_v1_router.include_router(messages.router)
api_v1_router.include_router(calls.router)
api_v1_router.include_router(feed.router)
api_v1_router.include_router(stories.router)

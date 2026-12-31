# Developer: Nawfal Aadil S (Co-Founder)
"""Arcade Hub API: 8-game catalog, server-issued session nonces, anti-cheat scoring, and live leaderboards."""

from __future__ import annotations

import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.cache import cache
from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.arcade import Game, GameScore, GameSession
from app.models.kingdom import Guild, GuildMembership, guild_members
from app.models.onboarding import Relationship
from app.models.user import User
from app.services.supabase_service import broadcast_supabase_realtime
from app.utils.helpers import clamp_int
from app.utils.profile_projection import project_users_map

router = APIRouter(prefix="/games", tags=["Arcade Hub"])

DEFAULT_ARCADE_GAMES: tuple[dict[str, Any], ...] = (
    {
        "slug": "memory-match",
        "title": "Memory Match",
        "category": "Puzzle",
        "difficulty": "easy",
        "description": "Flip matching rune pairs quickly with minimal moves.",
        "max_score": 5000,
        "min_duration_seconds": 1.0,
        "max_xp_per_session": 120,
    },
    {
        "slug": "snake",
        "title": "Snake",
        "category": "Arcade",
        "difficulty": "easy",
        "description": "Steer across the grid, collect embers, and avoid your tail.",
        "max_score": 25000,
        "min_duration_seconds": 1.0,
        "max_xp_per_session": 150,
    },
    {
        "slug": "trivia",
        "title": "Trivia",
        "category": "Knowledge",
        "difficulty": "easy",
        "description": "Answer rapid science, geography, tech, and realm trivia.",
        "max_score": 5000,
        "min_duration_seconds": 1.0,
        "max_xp_per_session": 120,
    },
    {
        "slug": "brick-breaker",
        "title": "Brick Breaker",
        "category": "Arcade",
        "difficulty": "medium",
        "description": "Deflect energy orbs through multi-tier citadel bricks.",
        "max_score": 50000,
        "min_duration_seconds": 2.0,
        "max_xp_per_session": 160,
    },
    {
        "slug": "tetris-stack",
        "title": "Tetris Stack",
        "category": "Puzzle",
        "difficulty": "hard",
        "description": "Rotate and drop falling blocks to clear lines before overflow.",
        "max_score": 100000,
        "min_duration_seconds": 2.0,
        "max_xp_per_session": 180,
    },
    {
        "slug": "reaction-reflex",
        "title": "Reaction Reflex",
        "category": "Reflex",
        "difficulty": "easy",
        "description": "Strike the luminous signal the instant it turns gold across 5 rounds.",
        "max_score": 5000,
        "min_duration_seconds": 1.0,
        "max_xp_per_session": 110,
    },
    {
        "slug": "word-forge",
        "title": "Word Forge",
        "category": "Word",
        "difficulty": "medium",
        "description": "Unscramble sanctuary words against the countdown clock.",
        "max_score": 25000,
        "min_duration_seconds": 1.0,
        "max_xp_per_session": 150,
    },
    {
        "slug": "minesweeper-grid",
        "title": "Minesweeper Grid",
        "category": "Strategy",
        "difficulty": "hard",
        "description": "Deduce hidden hazards and clear the board without triggering a trap.",
        "max_score": 30000,
        "min_duration_seconds": 2.0,
        "max_xp_per_session": 180,
    },
)


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def ensure_default_games(db: Session) -> list[Game]:
    """Ensure the 8 official Arcade Hub games exist idempotently."""
    existing = {g.slug: g for g in db.scalars(select(Game)).all()}
    created = False
    for spec in DEFAULT_ARCADE_GAMES:
        if spec["slug"] not in existing:
            game = Game(**spec)
            db.add(game)
            existing[spec["slug"]] = game
            created = True
    if created:
        db.commit()
    return [existing[s["slug"]] for s in DEFAULT_ARCADE_GAMES if s["slug"] in existing]


class SubmitScoreRequest(BaseModel):
    session_id: UUID
    nonce: str = Field(..., min_length=16, max_length=128)
    score: int = Field(..., ge=0, le=1_000_000)
    duration_seconds: int = Field(..., ge=0, le=86_400)
    metadata: dict[str, Any] = Field(default_factory=dict)


@router.get("")
def list_arcade_games(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the 8 Arcade Hub games with caller's personal best scores."""
    games = ensure_default_games(db)
    best_rows = db.execute(
        select(GameScore.game_id, func.max(GameScore.score))
        .where(GameScore.user_id == user.id)
        .group_by(GameScore.game_id)
    ).all()
    best_map = {gid: int(max_s or 0) for gid, max_s in best_rows}

    return {
        "games": [
            {
                "id": str(g.id),
                "slug": g.slug,
                "title": g.title,
                "category": g.category,
                "difficulty": g.difficulty,
                "description": g.description,
                "max_score": g.max_score,
                "min_duration_seconds": g.min_duration_seconds,
                "max_xp_per_session": g.max_xp_per_session,
                "personal_best": best_map.get(g.id, 0),
            }
            for g in games
        ]
    }


@router.post("/{game_slug}/sessions", status_code=status.HTTP_201_CREATED)
def start_game_session(
    game_slug: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Start a server-verified Arcade session returning a single-use anti-cheat nonce."""
    ensure_default_games(db)
    game = db.scalar(select(Game).where(Game.slug == game_slug.strip().lower(), Game.is_active.is_(True)))
    if game is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(seconds=settings.GAME_SESSION_TTL_SECONDS)
    session = GameSession(
        game_id=game.id,
        user_id=user.id,
        nonce=secrets.token_urlsafe(32),
        status="active",
        started_at=now,
        expires_at=expires_at,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "session_id": str(session.id),
        "nonce": session.nonce,
        "game_slug": game.slug,
        "started_at": session.started_at.isoformat(),
        "expires_at": session.expires_at.isoformat(),
        "max_score": game.max_score,
    }


@router.post("/{game_slug}/scores", status_code=status.HTTP_201_CREATED)
def submit_game_score(
    game_slug: str,
    payload: SubmitScoreRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Validate nonce, expiry, ownership, and score bounds before recording an Arcade score."""
    ensure_default_games(db)
    game = db.scalar(select(Game).where(Game.slug == game_slug.strip().lower(), Game.is_active.is_(True)))
    if game is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

    session = db.get(GameSession, payload.session_id)
    if session is None or session.game_id != game.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game session not found")
    if session.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    if session.status != "active":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Game session already completed or expired")

    now = datetime.now(timezone.utc)
    if now > _as_utc(session.expires_at):
        session.status = "expired"
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Game session expired")

    if not hmac.compare_digest(session.nonce, payload.nonce):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid session nonce")

    if payload.score > game.max_score:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Score exceeds maximum allowed limit ({game.max_score})",
        )

    if payload.score > 0 and payload.duration_seconds < int(game.min_duration_seconds):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submitted round duration is implausibly short",
        )

    max_rate_bound = max(2500, max(1, payload.duration_seconds) * 1500)
    if payload.score > max_rate_bound:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Score rate exceeds plausible gameplay bounds",
        )

    # Atomic single-use completion guard
    updated = (
        db.query(GameSession)
        .filter(GameSession.id == session.id, GameSession.status == "active")
        .update({"status": "completed", "completed_at": now}, synchronize_session=False)
    )
    if updated == 0:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Game session already submitted")

    score_entry = GameScore(
        game_id=game.id,
        user_id=user.id,
        session_id=session.id,
        score=payload.score,
        duration_seconds=payload.duration_seconds,
        metadata_json=payload.metadata if isinstance(payload.metadata, dict) else {},
        created_at=now,
    )
    db.add(score_entry)
    db.commit()
    db.refresh(score_entry)

    prev_best = db.scalar(
        select(func.max(GameScore.score)).where(GameScore.game_id == game.id, GameScore.user_id == user.id)
    )
    personal_best = int(prev_best or payload.score)

    lb_ver = int(cache.get("arcade:lb:ver", 1) or 1) + 1
    cache.set("arcade:lb:ver", lb_ver, timeout=86400)

    broadcast_supabase_realtime(
        "arcade:leaderboards",
        "new_score",
        {
            "game_slug": game.slug,
            "user_id": user.id,
            "username": user.username,
            "score": score_entry.score,
            "created_at": score_entry.created_at.isoformat(),
        },
    )

    return {
        "score_id": str(score_entry.id),
        "game_slug": game.slug,
        "score": score_entry.score,
        "personal_best": personal_best,
        "duration_seconds": score_entry.duration_seconds,
        "created_at": score_entry.created_at.isoformat(),
    }


@router.get("/leaderboards")
def get_arcade_leaderboard(
    game_slug: Optional[str] = Query(default=None),
    scope: Literal["global", "guild", "friends"] = Query(default="global"),
    period: Literal["daily", "weekly", "all"] = Query(default="all"),
    limit: int = Query(default=25),
    offset: int = Query(default=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return paginated leaderboard filtered by game, scope (global|guild|friends), and period, plus caller rank."""
    ensure_default_games(db)
    bounded_limit = clamp_int(limit, 1, 100, 25)
    bounded_offset = clamp_int(offset, 0, 10_000, 0)

    filters = []
    if game_slug and game_slug.strip() and game_slug.strip().lower() != "all":
        game = db.scalar(select(Game).where(Game.slug == game_slug.strip().lower()))
        if game is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
        filters.append(GameScore.game_id == game.id)

    now = datetime.now(timezone.utc)
    if period == "daily":
        filters.append(GameScore.created_at >= now - timedelta(days=1))
    elif period == "weekly":
        filters.append(GameScore.created_at >= now - timedelta(days=7))

    if scope == "friends":
        rel_rows = db.scalars(
            select(Relationship).where(
                or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id),
                Relationship.status != "ended",
            )
        ).all()
        friend_ids = {user.id}
        for rel in rel_rows:
            friend_ids.add(rel.user_a_id if rel.user_b_id == user.id else rel.user_b_id)
        filters.append(GameScore.user_id.in_(sorted(friend_ids)))
    elif scope == "guild":
        caller_guild_ids = set(
            db.scalars(
                select(GuildMembership.guild_id).where(
                    GuildMembership.user_id == user.id, GuildMembership.is_active.is_(True)
                )
            ).all()
        )
        caller_guild_ids.update(
            db.scalars(select(guild_members.c.guild_id).where(guild_members.c.user_id == user.id)).all()
        )
        caller_guild_ids.update(
            db.scalars(select(Guild.id).where(Guild.founder_id == user.id)).all()
        )
        guild_peer_ids = {user.id}
        if caller_guild_ids:
            guild_peer_ids.update(
                db.scalars(
                    select(GuildMembership.user_id).where(
                        GuildMembership.guild_id.in_(caller_guild_ids),
                        GuildMembership.is_active.is_(True),
                    )
                ).all()
            )
            guild_peer_ids.update(
                db.scalars(
                    select(guild_members.c.user_id).where(guild_members.c.guild_id.in_(caller_guild_ids))
                ).all()
            )
        filters.append(GameScore.user_id.in_(sorted(guild_peer_ids)))

    agg_stmt = (
        select(
            GameScore.user_id.label("user_id"),
            func.max(GameScore.score).label("best_score"),
            func.count(GameScore.id).label("rounds_played"),
            func.max(GameScore.created_at).label("last_played_at"),
        )
        .where(*filters)
        .group_by(GameScore.user_id)
        .order_by(desc("best_score"), desc("rounds_played"))
    )

    lb_ver = int(cache.get("arcade:lb:ver", 1) or 1)
    cache_key = (
        f"arcade:lb:v{lb_ver}:{game_slug or 'all'}:{scope}:{period}"
        if scope == "global"
        else None
    )
    cached_rows = cache.get(cache_key) if cache_key else None
    if cached_rows is None:
        raw_rows = db.execute(agg_stmt).all()
        cached_rows = [
            {
                "user_id": r.user_id,
                "best_score": int(r.best_score or 0),
                "rounds_played": int(r.rounds_played or 0),
                "last_played_at": r.last_played_at.isoformat() if r.last_played_at else None,
            }
            for r in raw_rows
        ]
        if cache_key:
            cache.set(cache_key, cached_rows, timeout=15)

    total = len(cached_rows)
    page_rows = cached_rows[bounded_offset : bounded_offset + bounded_limit]

    user_ids = [r["user_id"] for r in page_rows]
    user_map = project_users_map(db, user_ids)

    entries = []
    current_user_rank: Optional[dict[str, Any]] = None
    for idx, row in enumerate(cached_rows):
        rank_num = idx + 1
        if row["user_id"] == user.id:
            current_user_rank = {
                "rank": rank_num,
                "score": row["best_score"],
                "rounds_played": row["rounds_played"],
            }
        if bounded_offset <= idx < bounded_offset + bounded_limit:
            profile = user_map.get(row["user_id"], {"id": row["user_id"], "username": f"user_{row['user_id']}"})
            entries.append(
                {
                    "rank": rank_num,
                    "user": profile,
                    "score": row["best_score"],
                    "rounds_played": row["rounds_played"],
                    "last_played_at": row["last_played_at"],
                }
            )

    return {
        "game_slug": game_slug or "all",
        "scope": scope,
        "period": period,
        "total": total,
        "limit": bounded_limit,
        "offset": bounded_offset,
        "entries": entries,
        "current_user_rank": current_user_rank,
    }

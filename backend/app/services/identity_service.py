# Developer: Nawfal Aadil S (Co-Founder)
"""Dynamic anonymous identity, username generation, and procedural avatar service."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer, validate_and_normalize_username
from app.models.personalization import AnonymousIdentity, generate_avatar_seed, generate_public_id
from app.models.user import User, UserPrivacyPreference

# Rich combinatorial word banks for dynamic username generation (thousands of unique combinations)
ADJECTIVE_BANKS = (
    "Silent", "Cosmic", "Eternal", "Mystic", "Astral", "Velvet", "Sovereign",
    "Hidden", "Forgotten", "Luminous", "Shadow", "Obsidian", "Golden", "Radiant",
    "Serene", "Ancient", "Wandering", "Crescent", "Solar", "Lunar", "Nebula",
    "Starlit", "Crimson", "Emerald", "Ivory", "Twilight", "Sacred", "Quiet",
    "Echoing", "Distant", "Silver", "Phantom", "Horizon", "Amber", "Celestial",
)

NOUN_BANKS = (
    "Phoenix", "Wanderer", "Raven", "Nomad", "Chronicle", "Sentinel", "Voyager",
    "Oracle", "Beacon", "Monarch", "Pilgrim", "Lantern", "Comet", "Guardian",
    "Scribe", "Sovereign", "Archivist", "Horizon", "Stargazer", "Sanctuary",
    "Vanguard", "Harbinger", "Whisper", "Drifter", "Tempest", "Sage", "Alchemist",
    "Ember", "Falcon", "Astronomer", "Seeker", "Keeper", "Mirage", "Odyssey",
)

AVATAR_PALETTES = (
    "cosmic_gold",
    "terracotta_ember",
    "aurora_teal",
    "sakura_rose",
    "royal_amethyst",
    "obsidian_silver",
)

USERNAME_CHANGE_COOLDOWN_DAYS = 7

ANONYMITY_NOTICE = (
    "House of Ravana separates your public anonymous identity from your internal account credentials. "
    "No platform can promise absolute anonymity: operational infrastructure logs, security monitoring, "
    "and legal obligations may still retain necessary metadata."
)


def _normalize_avatar_config(config: Any) -> dict[str, Any]:
    if not isinstance(config, dict):
        config = {}
    palette = str(config.get("palette", "cosmic_gold"))
    if palette not in AVATAR_PALETTES:
        palette = "cosmic_gold"
    frame = str(config.get("frame", "ring"))
    if frame not in {"ring", "hex", "crest", "none"}:
        frame = "ring"
    emblem = str(config.get("emblem", "star"))
    if emblem not in {"star", "crescent", "crown", "lotus", "orb", "prism"}:
        emblem = "star"
    return {
        "palette": palette,
        "frame": frame,
        "emblem": emblem,
        "complexity": max(3, min(8, int(config.get("complexity", 5) or 5)))
        if str(config.get("complexity", "5")).isdigit()
        else 5,
    }


def get_or_create_anonymous_identity(db: Session, user: User) -> AnonymousIdentity:
    """Ensure every user has an isolated AnonymousIdentity record."""
    identity = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.user_id == user.id))
    if identity is not None:
        return identity

    public_id = generate_public_id()
    while db.scalar(select(AnonymousIdentity.id).where(AnonymousIdentity.public_id == public_id)) is not None:
        public_id = generate_public_id()

    identity = AnonymousIdentity(
        user_id=user.id,
        public_id=public_id,
        avatar_style="cosmic",
        avatar_seed=generate_avatar_seed(),
        avatar_config=_normalize_avatar_config({}),
        legacy_title="Initiate of the Sanctuary",
        bio="",
    )
    db.add(identity)
    try:
        db.commit()
        db.refresh(identity)
    except IntegrityError:
        db.rollback()
        existing = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.user_id == user.id))
        if existing is None:
            raise HTTPException(status_code=401, detail="User account no longer exists.")
        return existing
    return identity


def check_username_availability(db: Session, raw_username: str, exclude_user_id: Optional[int] = None) -> dict[str, Any]:
    """Validate format/reserved/profanity rules and verify uniqueness against Users."""
    try:
        normalized = validate_and_normalize_username(raw_username)
    except ValueError as exc:
        return {"valid": False, "available": False, "normalized": "", "reason": str(exc)}

    stmt = select(User.id).where(func.lower(User.username) == normalized.casefold())
    if exclude_user_id is not None:
        stmt = stmt.where(User.id != exclude_user_id)
    taken = db.scalar(stmt) is not None
    if taken:
        return {
            "valid": True,
            "available": False,
            "normalized": normalized,
            "reason": "Username is already claimed.",
        }
    return {"valid": True, "available": True, "normalized": normalized, "reason": None}


def generate_unique_usernames(db: Session, count: int = 5) -> list[str]:
    """Generate unique combinatorial anonymous usernames verified against DB."""
    count = max(1, min(12, count))
    results: list[str] = []
    seen_lower: set[str] = set()
    attempts = 0

    while len(results) < count and attempts < count * 12:
        attempts += 1
        adj = secrets.choice(ADJECTIVE_BANKS)
        noun = secrets.choice(NOUN_BANKS)
        # Mix clean two-word handles and numeric-suffixed handles dynamically
        use_suffix = attempts > count * 2 or secrets.randbelow(4) == 0
        candidate = f"{adj}{noun}{secrets.randbelow(900) + 100}" if use_suffix else f"{adj}{noun}"
        if candidate.casefold() in seen_lower:
            continue
        check = check_username_availability(db, candidate)
        if check["valid"] and check["available"]:
            seen_lower.add(candidate.casefold())
            results.append(check["normalized"])

    return results


def serialize_identity(identity: AnonymousIdentity, user: User, include_notice: bool = True) -> dict[str, Any]:
    """Serialize public anonymous identity; strictly excludes email, internal user_id, and auth credentials."""
    data: dict[str, Any] = {
        "public_id": identity.public_id,
        "username": user.username,
        "avatar_style": identity.avatar_style,
        "avatar_seed": identity.avatar_seed,
        "avatar_config": identity.avatar_config or _normalize_avatar_config({}),
        "legacy_title": identity.legacy_title,
        "bio": identity.bio,
        "last_username_change": identity.last_username_change.isoformat() if identity.last_username_change else None,
        "created_at": identity.created_at.isoformat() if identity.created_at else None,
    }
    if include_notice:
        data["anonymity_notice"] = ANONYMITY_NOTICE
    return data


def update_anonymous_identity(db: Session, user: User, payload: dict[str, Any]) -> dict[str, Any]:
    """Update anonymous handle, procedural avatar style/seed/config, legacy title, or bio."""
    identity = get_or_create_anonymous_identity(db, user)

    if "username" in payload and payload["username"] is not None:
        raw_username = str(payload["username"]).strip()
        if raw_username and raw_username.casefold() != user.username.casefold():
            now = datetime.now(timezone.utc)
            if identity.last_username_change is not None:
                last_change = identity.last_username_change
                if last_change.tzinfo is None:
                    last_change = last_change.replace(tzinfo=timezone.utc)
                cooldown_until = last_change + timedelta(days=USERNAME_CHANGE_COOLDOWN_DAYS)
                if now < cooldown_until:
                    raise HTTPException(
                        status_code=429,
                        detail=f"Username can be changed once every {USERNAME_CHANGE_COOLDOWN_DAYS} days.",
                    )
            check = check_username_availability(db, raw_username, exclude_user_id=user.id)
            if not check["valid"]:
                raise HTTPException(status_code=400, detail=check["reason"] or "Invalid username")
            if not check["available"]:
                raise HTTPException(status_code=409, detail=check["reason"] or "Username unavailable")
            user.username = check["normalized"]
            identity.last_username_change = now

    if "avatar_style" in payload and payload["avatar_style"] is not None:
        style = str(payload["avatar_style"]).strip().lower()
        if style not in AnonymousIdentity.AVATAR_STYLES:
            raise HTTPException(
                status_code=400,
                detail=f"avatar_style must be one of: {', '.join(AnonymousIdentity.AVATAR_STYLES)}",
            )
        identity.avatar_style = style

    if payload.get("regenerate_avatar"):
        identity.avatar_seed = generate_avatar_seed()
    elif "avatar_seed" in payload and payload["avatar_seed"] is not None:
        seed = InputSanitizer.sanitize_string(str(payload["avatar_seed"]), max_length=64)
        if seed:
            identity.avatar_seed = seed

    if "avatar_config" in payload and payload["avatar_config"] is not None:
        merged = dict(identity.avatar_config or {})
        if isinstance(payload["avatar_config"], dict):
            merged.update(payload["avatar_config"])
        identity.avatar_config = _normalize_avatar_config(merged)

    if "legacy_title" in payload and payload["legacy_title"] is not None:
        clean_title = InputSanitizer.sanitize_string(str(payload["legacy_title"]), max_length=80)
        if clean_title:
            identity.legacy_title = clean_title

    if "bio" in payload and payload["bio"] is not None:
        identity.bio = InputSanitizer.sanitize_string(str(payload["bio"]), max_length=500)

    db.commit()
    db.refresh(user)
    db.refresh(identity)
    return serialize_identity(identity, user)


def get_public_identity_by_public_id(db: Session, public_id: str) -> dict[str, Any]:
    """Return public anonymous profile by public_id, respecting privacy settings."""
    clean_pid = InputSanitizer.sanitize_string(public_id, max_length=32)
    identity = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.public_id == clean_pid))
    if identity is None:
        raise HTTPException(status_code=404, detail="Identity not found")
    user = db.get(User, identity.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=404, detail="Identity not found")
    priv = db.scalar(select(UserPrivacyPreference).where(UserPrivacyPreference.user_id == user.id))
    if priv is not None and priv.is_private:
        return {
            "public_id": identity.public_id,
            "username": user.username,
            "avatar_style": identity.avatar_style,
            "avatar_seed": identity.avatar_seed,
            "avatar_config": identity.avatar_config or _normalize_avatar_config({}),
            "legacy_title": identity.legacy_title,
            "is_private": True,
        }
    data = serialize_identity(identity, user, include_notice=False)
    data["is_private"] = False
    return data

# Developer: Nawfal Aadil S (Co-Founder)
"""Least-privilege public user projection and block/privacy lookup helpers."""

from __future__ import annotations

from typing import Iterable, Optional

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.messaging import UserBlock
from app.models.personalization import AnonymousIdentity
from app.models.user import SupabaseIdentity, User


def build_public_user_payload(
    user: User,
    identity: Optional[AnonymousIdentity] = None,
    supabase_identity: Optional[SupabaseIdentity] = None,
    online_user_ids: Optional[set[int]] = None,
) -> dict:
    """Return a strict public projection of a User (never exposes email, password, or admin flags)."""
    public_id = identity.public_id if identity else f"hor_{user.id}"
    avatar_url = None
    if supabase_identity and isinstance(supabase_identity.meta, dict):
        raw_avatar = supabase_identity.meta.get("avatar_url")
        if isinstance(raw_avatar, str) and raw_avatar.startswith(("https://", "http://")):
            avatar_url = raw_avatar
    display_name = None
    if supabase_identity and isinstance(supabase_identity.meta, dict):
        raw_name = supabase_identity.meta.get("display_name") or supabase_identity.meta.get("full_name")
        if isinstance(raw_name, str) and raw_name.strip():
            display_name = raw_name.strip()[:80]
    if not display_name:
        display_name = user.username

    return {
        "id": user.id,
        "supabase_user_id": str(supabase_identity.supabase_user_id) if supabase_identity else None,
        "public_id": public_id,
        "username": user.username,
        "display_name": display_name,
        "avatar_url": avatar_url,
        "avatar_style": identity.avatar_style if identity else "cosmic",
        "avatar_seed": identity.avatar_seed if identity else None,
        "avatar_config": identity.avatar_config if identity else {},
        "legacy_title": identity.legacy_title if identity else "Initiate of the Sanctuary",
        "is_online": user.id in online_user_ids if online_user_ids else False,
    }


def project_users_map(
    db: Session,
    user_ids: Iterable[int],
    online_user_ids: Optional[set[int]] = None,
) -> dict[int, dict]:
    """Batch-load users and identities cleanly without N+1 queries."""
    unique_ids = sorted({int(uid) for uid in user_ids if uid is not None})
    if not unique_ids:
        return {}

    users = list(db.scalars(select(User).where(User.id.in_(unique_ids))).all())
    identities = {
        row.user_id: row
        for row in db.scalars(select(AnonymousIdentity).where(AnonymousIdentity.user_id.in_(unique_ids))).all()
    }
    sb_identities = {
        row.user_id: row
        for row in db.scalars(select(SupabaseIdentity).where(SupabaseIdentity.user_id.in_(unique_ids))).all()
    }
    return {
        u.id: build_public_user_payload(u, identities.get(u.id), sb_identities.get(u.id), online_user_ids)
        for u in users
    }


def get_blocked_user_ids(db: Session, user_id: int) -> set[int]:
    """Return user IDs blocked by or blocking `user_id`."""
    rows = db.scalars(
        select(UserBlock).where(or_(UserBlock.blocker_id == user_id, UserBlock.blocked_id == user_id))
    ).all()
    blocked: set[int] = set()
    for row in rows:
        if row.blocker_id == user_id:
            blocked.add(row.blocked_id)
        else:
            blocked.add(row.blocker_id)
    return blocked


def is_blocked_pair(db: Session, user_a: int, user_b: int) -> bool:
    row = db.scalar(
        select(UserBlock.id).where(
            or_(
                (UserBlock.blocker_id == user_a) & (UserBlock.blocked_id == user_b),
                (UserBlock.blocker_id == user_b) & (UserBlock.blocked_id == user_a),
            )
        )
    )
    return row is not None

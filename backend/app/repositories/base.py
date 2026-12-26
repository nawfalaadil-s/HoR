# Developer: Nawfal Aadil S (Co-Founder)
"""Shared repository helpers for SQLAlchemy queries and common lookups."""

from __future__ import annotations

from typing import Optional

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.kingdom import Kingdom
from app.models.user import UserPrivacyPreference


def get_or_create_kingdom(db: Session) -> Kingdom:
    kingdom = db.scalar(select(Kingdom).where(Kingdom.name == "House of Ravana"))
    if kingdom is None:
        kingdom = Kingdom(
            name="House of Ravana",
            description="A living world where every member matters",
        )
        db.add(kingdom)
        try:
            db.commit()
            db.refresh(kingdom)
        except IntegrityError:
            db.rollback()
            kingdom = db.scalar(select(Kingdom).where(Kingdom.name == "House of Ravana"))
            if kingdom is None:
                raise
    return kingdom


def get_or_create_privacy_preference(db: Session, user_id: int) -> UserPrivacyPreference:
    pref = db.scalar(select(UserPrivacyPreference).where(UserPrivacyPreference.user_id == user_id))
    if pref is None:
        pref = UserPrivacyPreference(user_id=user_id)
        db.add(pref)
        try:
            db.commit()
            db.refresh(pref)
        except IntegrityError:
            db.rollback()
            pref = db.scalar(select(UserPrivacyPreference).where(UserPrivacyPreference.user_id == user_id))
            if pref is None:
                raise
    return pref


def get_by_pk(db: Session, model_cls, pk) -> Optional[object]:
    if pk is None:
        return None
    return db.get(model_cls, pk)

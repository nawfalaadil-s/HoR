# Developer: Nawfal Aadil S (Co-Founder)
"""SQLAlchemy Declarative Base and shared column helpers."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


def utcnow() -> datetime:
    """Timezone-aware UTC timestamp helper."""
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class ChoiceDisplayMixin:
    """Provides Django-compatible get_<field>_display() lookups on SQLAlchemy models."""

    _choice_maps: dict[str, dict[str, str]] = {}

    def _display_for(self, field_name: str, default: str | None = None) -> str:
        val = getattr(self, field_name, "")
        mapping = self._choice_maps.get(field_name, {})
        return mapping.get(val, default if default is not None else str(val or ""))

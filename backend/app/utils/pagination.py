# Developer: Nawfal Aadil S (Co-Founder)
"""Shared SQLAlchemy pagination helper."""

from __future__ import annotations

from typing import Any

from fastapi import Request
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer


def paginate_query(
    db: Session,
    stmt: Select[Any],
    request: Request,
    default_limit: int = 25,
    max_limit: int = 100,
) -> tuple[list[Any], int, int, int]:
    """Return bounded slice (items, total, limit, offset) for list endpoints."""
    limit = (
        InputSanitizer.sanitize_integer(
            request.query_params.get("limit", default_limit),
            min_val=1,
            max_val=max_limit,
        )
        or default_limit
    )
    offset = (
        InputSanitizer.sanitize_integer(
            request.query_params.get("offset", 0),
            min_val=0,
            max_val=100_000,
        )
        or 0
    )
    count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
    total = int(db.scalar(count_stmt) or 0)
    items = list(db.scalars(stmt.offset(offset).limit(limit)).all())
    return items, total, limit, offset

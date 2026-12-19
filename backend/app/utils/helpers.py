# Developer: Nawfal Aadil S (Co-Founder)
"""Shared request payload parsing, serialization, and IDOR/user helpers."""

from __future__ import annotations

import json
import uuid
from datetime import date, datetime, timezone
from typing import Any

from fastapi import HTTPException, Request, status
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer, assert_account_owner
from app.models.user import User


async def parse_json_body(request: Request) -> dict[str, Any]:
    """Read sanitized dict payload from JSON or form body."""
    cached = getattr(request.state, "sanitized_payload", None)
    if isinstance(cached, dict):
        return cached

    content_type = request.headers.get("content-type", "").lower()
    raw = await request.body()
    if raw and ("application/json" in content_type or not content_type):
        try:
            parsed = json.loads(raw.decode("utf-8", errors="ignore") or "{}")
            if isinstance(parsed, dict):
                return InputSanitizer.sanitize_json(parsed)
        except (json.JSONDecodeError, ValueError):
            pass

    if "application/x-www-form-urlencoded" in content_type or "multipart/form-data" in content_type:
        form = await request.form()
        return InputSanitizer.sanitize_json({k: v for k, v in form.items() if isinstance(v, str)})

    return {}


def json_safe(value: Any) -> Any:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, dict):
        return {str(k): json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(item) for item in value]
    return value


def sa_model_to_dict(obj: Any) -> dict[str, Any]:
    """Serialize a SQLAlchemy ORM instance's column attributes to JSON-safe dict."""
    mapper = inspect(obj.__class__)
    data: dict[str, Any] = {}
    for col in mapper.column_attrs:
        data[col.key] = json_safe(getattr(obj, col.key))
    return data


def clamp_int(value: Any, min_val: int, max_val: int, default: int) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return default
    return max(min_val, min(max_val, parsed))


def parse_uuid(value: Any, field_name: str = "id") -> uuid.UUID:
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError, AttributeError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Invalid {field_name}")


def parse_iso_datetime(value: Any, default: datetime | None = None) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str) and value.strip():
        try:
            dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return default or datetime.now(timezone.utc)


def parse_iso_date(value: Any, default: date | None = None) -> date:
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if isinstance(value, str) and value.strip():
        try:
            return date.fromisoformat(value.strip()[:10])
        except ValueError:
            pass
    return default or datetime.now(timezone.utc).date()


def resolve_authorized_user(
    db: Session,
    request: Request,
    current_user: User,
    claimed_user_id: Any = None,
) -> User:
    """Resolve user identifier from path/query/body while preventing cross-account IDOR."""
    if claimed_user_id in (None, ""):
        return current_user
    auth_payload = getattr(request.state, "auth_payload", None)
    return assert_account_owner(db, current_user, claimed_user_id, auth_payload)

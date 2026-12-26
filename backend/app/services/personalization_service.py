# Developer: Nawfal Aadil S (Co-Founder)
"""User personalization service for themes, 11-token custom colors, saved themes, and dashboard layouts."""

from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer
from app.models.personalization import UserPersonalization

PRESET_THEMES = ("cosmic", "dark", "light", "aurora", "sakura", "royal", "custom")

COLOR_TOKENS = (
    "primary",
    "secondary",
    "accent",
    "background",
    "surface",
    "card",
    "text",
    "border",
    "button",
    "sidebar",
    "navigation",
)

DEFAULT_CUSTOM_COLORS: dict[str, str] = {
    "primary": "#C97A63",
    "secondary": "#232738",
    "accent": "#E8DCC4",
    "background": "#0B0C10",
    "surface": "#121520",
    "card": "#171B28",
    "text": "#F7F4EF",
    "border": "#2A3042",
    "button": "#C97A63",
    "sidebar": "#0F121A",
    "navigation": "#11141E",
}

DEFAULT_WIDGETS = [
    {"id": "personal_legacy", "title": "Personal Legacy", "visible": True, "order": 0, "size": "wide"},
    {"id": "kingdom_progress", "title": "Kingdom Progress", "visible": True, "order": 1, "size": "standard"},
    {"id": "community_feed", "title": "Community Feed", "visible": True, "order": 2, "size": "wide"},
    {"id": "ai_companion", "title": "AI Companion", "visible": True, "order": 3, "size": "standard"},
    {"id": "achievements", "title": "Achievements", "visible": True, "order": 4, "size": "standard"},
    {"id": "activity_timeline", "title": "Activity Timeline", "visible": True, "order": 5, "size": "standard"},
    {"id": "emotional_wellbeing", "title": "Emotional Wellbeing", "visible": True, "order": 6, "size": "standard"},
    {"id": "personal_collections", "title": "Personal Collections", "visible": True, "order": 7, "size": "standard"},
    {"id": "notifications", "title": "Notifications", "visible": True, "order": 8, "size": "compact"},
    {"id": "daily_reflection", "title": "Daily Reflection", "visible": True, "order": 9, "size": "standard"},
]

ALLOWED_WIDGET_IDS = {w["id"] for w in DEFAULT_WIDGETS}
WIDGET_TITLES = {w["id"]: w["title"] for w in DEFAULT_WIDGETS}
HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


def default_dashboard_layout() -> dict[str, Any]:
    return {
        "widgets": [dict(w) for w in DEFAULT_WIDGETS],
        "sidebarVisible": True,
        "sidebarCollapsed": False,
        "navLayout": "sidebar",
        "density": "comfortable",
    }


def _hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def _relative_luminance(hex_color: str) -> float:
    def channel(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = _hex_to_rgb(hex_color)
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast_ratio(fg_hex: str, bg_hex: str) -> float:
    """Calculate WCAG 2.1 contrast ratio between two #RRGGBB colors."""
    l1 = _relative_luminance(fg_hex)
    l2 = _relative_luminance(bg_hex)
    lighter, darker = max(l1, l2), min(l1, l2)
    return round((lighter + 0.05) / (darker + 0.05), 2)


def validate_colors(raw_colors: Any, base: dict[str, str] | None = None) -> dict[str, str]:
    merged = dict(base or DEFAULT_CUSTOM_COLORS)
    if not isinstance(raw_colors, dict):
        return merged
    for token in COLOR_TOKENS:
        if token in raw_colors and raw_colors[token] is not None:
            val = str(raw_colors[token]).strip()
            if not HEX_COLOR_RE.match(val):
                raise HTTPException(status_code=400, detail=f"Invalid hex color for '{token}': must be #RRGGBB")
            merged[token] = val.upper()
    return merged


def sanitize_saved_themes(raw_saved: Any) -> list[dict[str, Any]]:
    if not isinstance(raw_saved, list):
        return []
    clean: list[dict[str, Any]] = []
    for item in raw_saved[:20]:
        if not isinstance(item, dict):
            continue
        name = InputSanitizer.sanitize_string(str(item.get("name", "Custom Theme")), max_length=40) or "Custom Theme"
        tid = InputSanitizer.sanitize_string(str(item.get("id", "")), max_length=48) or f"saved_{uuid.uuid4().hex[:8]}"
        colors = validate_colors(item.get("colors"), DEFAULT_CUSTOM_COLORS)
        clean.append({
            "id": tid,
            "name": name,
            "colors": colors,
            "created_at": str(item.get("created_at") or datetime.now(timezone.utc).isoformat()),
        })
    return clean


def sanitize_dashboard_layout(raw_layout: Any, existing: dict[str, Any] | None = None) -> dict[str, Any]:
    base = dict(existing or default_dashboard_layout())
    if not isinstance(raw_layout, dict):
        return base

    if "sidebarVisible" in raw_layout:
        base["sidebarVisible"] = bool(raw_layout["sidebarVisible"])
    if "sidebarCollapsed" in raw_layout:
        base["sidebarCollapsed"] = bool(raw_layout["sidebarCollapsed"])
    if "navLayout" in raw_layout:
        nl = str(raw_layout["navLayout"]).lower()
        if nl not in {"sidebar", "top"}:
            raise HTTPException(status_code=400, detail="navLayout must be 'sidebar' or 'top'")
        base["navLayout"] = nl
    if "density" in raw_layout:
        density = str(raw_layout["density"]).lower()
        if density not in {"compact", "comfortable", "spacious"}:
            raise HTTPException(status_code=400, detail="density must be 'compact', 'comfortable', or 'spacious'")
        base["density"] = density

    if "widgets" in raw_layout and isinstance(raw_layout["widgets"], list):
        seen: set[str] = set()
        normalized: list[dict[str, Any]] = []
        for idx, item in enumerate(raw_layout["widgets"]):
            if not isinstance(item, dict):
                continue
            wid = str(item.get("id", "")).strip()
            if wid not in ALLOWED_WIDGET_IDS or wid in seen:
                continue
            seen.add(wid)
            size = str(item.get("size", "standard")).lower()
            if size not in {"compact", "standard", "wide"}:
                size = "standard"
            normalized.append({
                "id": wid,
                "title": WIDGET_TITLES[wid],
                "visible": bool(item.get("visible", True)),
                "order": idx,
                "size": size,
            })
        # Ensure any newly added system widgets remain available
        for default_w in DEFAULT_WIDGETS:
            if default_w["id"] not in seen:
                normalized.append({
                    **default_w,
                    "order": len(normalized),
                })
        base["widgets"] = normalized

    return base


def get_or_create_personalization(db: Session, user_id: int) -> UserPersonalization:
    pref = db.scalar(select(UserPersonalization).where(UserPersonalization.user_id == user_id))
    if pref is None:
        pref = UserPersonalization(
            user_id=user_id,
            active_theme_id="cosmic",
            custom_colors=dict(DEFAULT_CUSTOM_COLORS),
            saved_themes=[],
            dashboard_layout=default_dashboard_layout(),
        )
        db.add(pref)
        try:
            db.commit()
            db.refresh(pref)
        except IntegrityError:
            db.rollback()
            pref = db.scalar(select(UserPersonalization).where(UserPersonalization.user_id == user_id))
            if pref is None:
                raise HTTPException(status_code=401, detail="User account no longer exists.")
    return pref


def serialize_personalization(pref: UserPersonalization) -> dict[str, Any]:
    colors = validate_colors(pref.custom_colors, DEFAULT_CUSTOM_COLORS)
    layout = sanitize_dashboard_layout(pref.dashboard_layout, default_dashboard_layout())
    text_bg_contrast = contrast_ratio(colors["text"], colors["background"])
    text_card_contrast = contrast_ratio(colors["text"], colors["card"])
    return {
        "active_theme_id": pref.active_theme_id or "cosmic",
        "custom_colors": colors,
        "saved_themes": pref.saved_themes or [],
        "dashboard_layout": layout,
        "contrast": {
            "text_on_background": text_bg_contrast,
            "text_on_card": text_card_contrast,
            "wcag_aa_ok": text_bg_contrast >= 4.5 and text_card_contrast >= 4.5,
        },
        "updated_at": pref.updated_at.isoformat() if pref.updated_at else None,
    }


def update_personalization(db: Session, user_id: int, payload: dict[str, Any]) -> dict[str, Any]:
    pref = get_or_create_personalization(db, user_id)

    if "saved_themes" in payload and payload["saved_themes"] is not None:
        pref.saved_themes = sanitize_saved_themes(payload["saved_themes"])

    if "active_theme_id" in payload and payload["active_theme_id"] is not None:
        tid = InputSanitizer.sanitize_string(str(payload["active_theme_id"]), max_length=64)
        saved_ids = {t["id"] for t in (pref.saved_themes or []) if isinstance(t, dict) and "id" in t}
        if tid not in PRESET_THEMES and tid not in saved_ids:
            raise HTTPException(status_code=400, detail="Unsupported theme id")
        pref.active_theme_id = tid

    if "custom_colors" in payload and payload["custom_colors"] is not None:
        pref.custom_colors = validate_colors(payload["custom_colors"], pref.custom_colors or DEFAULT_CUSTOM_COLORS)

    if "dashboard_layout" in payload and payload["dashboard_layout"] is not None:
        pref.dashboard_layout = sanitize_dashboard_layout(payload["dashboard_layout"], pref.dashboard_layout)

    db.commit()
    db.refresh(pref)
    return serialize_personalization(pref)


def reset_personalization(db: Session, user_id: int, scope: str = "all") -> dict[str, Any]:
    pref = get_or_create_personalization(db, user_id)
    if scope in ("all", "theme"):
        pref.active_theme_id = "cosmic"
        pref.custom_colors = dict(DEFAULT_CUSTOM_COLORS)
    if scope in ("all", "layout"):
        pref.dashboard_layout = default_dashboard_layout()
    db.commit()
    db.refresh(pref)
    return serialize_personalization(pref)

# Developer: Nawfal Aadil S (Co-Founder)
"""Validated media upload service for chat-media and social-media Supabase Storage buckets."""

from __future__ import annotations

import base64
import uuid
from typing import Tuple

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings
from app.services.supabase_service import supabase_storage_upload_bytes

ALLOWED_MEDIA_TYPES: dict[str, tuple[str, str]] = {
    "image/jpeg": ("image", ".jpg"),
    "image/png": ("image", ".png"),
    "image/webp": ("image", ".webp"),
    "image/gif": ("image", ".gif"),
    "video/mp4": ("video", ".mp4"),
    "video/webm": ("video", ".webm"),
    "audio/webm": ("audio", ".webm"),
    "audio/ogg": ("audio", ".ogg"),
    "audio/mpeg": ("audio", ".mp3"),
}


def _check_magic_bytes(content_type: str, data: bytes) -> bool:
    if len(data) < 4:
        return False
    if content_type == "image/jpeg":
        return data[:2] == b"\xff\xd8"
    if content_type == "image/png":
        return data[:8] == b"\x89PNG\r\n\x1a\n"
    if content_type == "image/gif":
        return data[:4] in (b"GIF8", b"GIF9")
    if content_type == "image/webp":
        return data[:4] == b"RIFF" and b"WEBP" in data[:16]
    if content_type in {"video/mp4"}:
        return len(data) >= 8 and b"ftyp" in data[:16]
    if content_type in {"video/webm", "audio/webm"}:
        return data[:4] == b"\x1a\x45\xdf\xa3"
    if content_type == "audio/ogg":
        return data[:4] == b"OggS"
    if content_type == "audio/mpeg":
        return data[:3] == b"ID3" or (data[0] == 0xFF and (data[1] & 0xE0) == 0xE0)
    return False


async def validate_and_upload_media(
    file: UploadFile,
    bucket: str,
    owner_user_id: int,
) -> Tuple[str, str, int]:
    """Validate MIME type, magic signature, and size, then store in Supabase Storage (or safe inline fallback in local dev)."""
    raw_type = (file.content_type or "").split(";")[0].strip().lower()
    if raw_type not in ALLOWED_MEDIA_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported media type {raw_type or 'unknown'}. Allowed: images, mp4/webm video, webm/ogg/mp3 audio.",
        )

    media_kind, ext = ALLOWED_MEDIA_TYPES[raw_type]
    max_bytes = min(settings.MEDIA_MAX_UPLOAD_BYTES, settings.MAX_REQUEST_SIZE)
    payload = await file.read(max_bytes + 1)
    if not payload:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")
    if len(payload) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {max_bytes // (1024 * 1024)} MB upload limit",
        )
    if not _check_magic_bytes(raw_type, payload):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File binary header does not match its declared Content-Type",
        )

    object_path = f"{owner_user_id}/{uuid.uuid4().hex}{ext}"
    uploaded_url = supabase_storage_upload_bytes(bucket, object_path, payload, raw_type)
    if uploaded_url:
        return uploaded_url, media_kind, len(payload)

    # Local/offline test fallback when Supabase Storage isn't configured (never exceeds 1MB data URL)
    if len(payload) <= 1024 * 1024 and (settings.TESTING or settings.DEBUG):
        encoded = base64.b64encode(payload).decode("ascii")
        return f"data:{raw_type};base64,{encoded}", media_kind, len(payload)

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"Supabase Storage bucket '{bucket}' is not configured on this server",
    )

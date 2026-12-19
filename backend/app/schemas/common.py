# Developer: Nawfal Aadil S (Co-Founder)
"""Pydantic schemas for authentication, chat, privacy, admin, and health."""

from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, Field


class UserSummary(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    roles: list[str] = Field(default_factory=list)


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: Optional[str] = None


class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    expires_in: int
    token_type: str = "bearer"
    user: Optional[UserSummary] = None


class ChatRequest(BaseModel):
    user_id: Optional[str] = ""
    session_id: Optional[str] = None
    message: str


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    stored: bool
    memory_consent: bool
    retention_days: int
    ai_provider: str


class PrivacyPreferencesOut(BaseModel):
    is_private: bool
    allow_messages_from: str
    cassie_memory_consent: bool
    cassie_retention_days: int
    ai_provider_disclosure_accepted: bool
    updated_at: Optional[str] = None


class PrivacyPreferencesUpdate(BaseModel):
    is_private: Optional[bool] = None
    allow_messages_from: Optional[str] = None
    cassie_memory_consent: Optional[bool] = None
    cassie_retention_days: Optional[int] = None
    ai_provider_disclosure_accepted: Optional[bool] = None


class AccountDeleteRequest(BaseModel):
    confirm_text: str
    password: Optional[str] = ""


class BanUserRequest(BaseModel):
    reason: str
    permanent: bool = False


class RoleUpdateRequest(BaseModel):
    role: str
    action: str = "grant"


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    components: dict[str, Any]

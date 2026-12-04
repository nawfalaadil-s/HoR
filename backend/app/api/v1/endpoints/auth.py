"""Authentication endpoints: register, login, refresh, logout, me, and CSRF token."""

from __future__ import annotations

import logging
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.cache import cache, cache_rate_limit
from app.core.config import settings
from app.core.security import (
    AuthorizationManager,
    InputSanitizer,
    JWTManager,
    get_client_ip,
    get_current_user,
    hash_password,
    is_user_banned,
    validate_password_strength,
    verify_password,
)
from app.db.session import get_db
from app.models.user import User
from app.utils.helpers import parse_json_body

router = APIRouter(prefix="/auth", tags=["Authentication"])
security_logger = logging.getLogger("cassie.security")


def _new_csrf_token() -> str:
    return secrets.token_urlsafe(32)


@router.post("/register", status_code=201)
async def auth_register(request: Request, db: Session = Depends(get_db)):
    if not settings.ALLOW_LOCAL_AUTH:
        return JSONResponse({"error": "Local registration is disabled. Sign up with Supabase."}, status_code=403)

    body = await parse_json_body(request)
    username = InputSanitizer.sanitize_username(body.get("username", ""))
    email = InputSanitizer.sanitize_email(body.get("email", ""))
    password = InputSanitizer.sanitize_string(body.get("password", ""), max_length=256)

    if not username:
        return JSONResponse({"error": "username is required"}, status_code=400)
    if not email:
        return JSONResponse({"error": "email is required"}, status_code=400)
    if not password:
        return JSONResponse({"error": "password is required"}, status_code=400)

    try:
        validate_password_strength(password, username=username, email=email)
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)

    if db.scalar(select(User.id).where(User.username == username)) is not None:
        return JSONResponse({"error": "Username already taken"}, status_code=409)
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        return JSONResponse({"error": "Email already registered"}, status_code=409)

    user = User(
        username=username,
        email=email,
        password_hash=hash_password(password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    roles = ["user"]
    access_token = JWTManager.create_access_token(user.id, user.username, roles)
    refresh_token = JWTManager.create_refresh_token(user.id)
    csrf_token = _new_csrf_token()

    response = JSONResponse(
        {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "expires_in": settings.JWT_ACCESS_TOKEN_EXPIRY,
            "token_type": "bearer",
            "user": {"id": user.id, "username": user.username, "email": user.email, "roles": roles},
        },
        status_code=201,
    )
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="lax",
        max_age=settings.JWT_REFRESH_TOKEN_EXPIRY,
    )
    response.set_cookie("hor_csrftoken", csrf_token, httponly=False, secure=not settings.DEBUG, samesite="lax")
    return response


@router.post("/login")
async def auth_login(request: Request, db: Session = Depends(get_db)):
    if not settings.ALLOW_LOCAL_AUTH:
        return JSONResponse({"error": "Local login is disabled. Sign in with Supabase."}, status_code=403)

    body = await parse_json_body(request)
    client_ip = get_client_ip(request)
    username = InputSanitizer.sanitize_username(body.get("username", ""))
    password = InputSanitizer.sanitize_string(body.get("password", ""), max_length=256)
    if not username or not password:
        return JSONResponse({"error": "username and password are required"}, status_code=400)

    if cache_rate_limit(f"rl:login_ip:{client_ip}", 20, 300):
        security_logger.warning("Login IP throttle triggered for %s", client_ip)
        return JSONResponse({"error": "Too many login attempts. Please wait before retrying."}, status_code=429)

    fail_key = f"login_fail:{username}"
    fail_count = cache.get(fail_key) or 0
    if fail_count >= 5:
        security_logger.warning("Suspicious repeated login failures for account=%s ip=%s", username, client_ip)
        return JSONResponse({"error": "Account temporarily throttled due to failed login attempts."}, status_code=429)

    user = db.scalar(select(User).options(joinedload(User.groups)).where(User.username == username))
    if user is None or not verify_password(password, user.password_hash):
        cache.set(fail_key, fail_count + 1, timeout=300)
        security_logger.warning("Failed login attempt for account=%s ip=%s count=%s", username, client_ip, fail_count + 1)
        return JSONResponse({"error": "Invalid credentials"}, status_code=401)

    if is_user_banned(db, user):
        security_logger.warning("Banned account login attempt account=%s ip=%s", username, client_ip)
        return JSONResponse({"error": "Account suspended"}, status_code=403)

    cache.delete(fail_key)
    user.last_login = datetime.now(timezone.utc)
    db.commit()

    roles = AuthorizationManager.get_user_roles(db, user)
    access_token = JWTManager.create_access_token(user.id, user.username, roles)
    refresh_token = JWTManager.create_refresh_token(user.id)
    csrf_token = _new_csrf_token()

    response = JSONResponse(
        {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "expires_in": settings.JWT_ACCESS_TOKEN_EXPIRY,
            "token_type": "bearer",
            "user": {"id": user.id, "username": user.username, "roles": roles},
        }
    )
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="lax",
        max_age=settings.JWT_REFRESH_TOKEN_EXPIRY,
    )
    response.set_cookie("hor_csrftoken", csrf_token, httponly=False, secure=not settings.DEBUG, samesite="lax")
    return response


@router.post("/refresh")
async def auth_refresh(request: Request, db: Session = Depends(get_db)):
    body = await parse_json_body(request)
    refresh_token = body.get("refresh_token") or request.cookies.get("refresh_token")
    if not refresh_token:
        return JSONResponse({"error": "Refresh token required"}, status_code=400)

    result = JWTManager.refresh_access_token(db, refresh_token)
    if not result:
        return JSONResponse({"error": "Invalid or expired refresh token"}, status_code=401)

    response = JSONResponse(result)
    response.set_cookie(
        "refresh_token",
        result["refresh_token"],
        httponly=True,
        secure=not settings.DEBUG,
        samesite="lax",
        max_age=settings.JWT_REFRESH_TOKEN_EXPIRY,
    )
    return response


@router.post("/logout")
async def auth_logout(request: Request):
    body = await parse_json_body(request)
    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        JWTManager.revoke_access_token(auth_header[7:].strip())
    refresh_tokens = {
        token
        for token in (body.get("refresh_token"), request.cookies.get("refresh_token"))
        if isinstance(token, str) and token
    }
    for refresh_token in refresh_tokens:
        JWTManager.revoke_refresh_token(refresh_token)
    response = JSONResponse({"success": True})
    response.delete_cookie("refresh_token")
    return response


@router.get("/me")
def auth_me(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    payload = getattr(request.state, "auth_payload", None)
    if is_user_banned(db, user, payload):
        return JSONResponse({"error": "Account suspended"}, status_code=403)
    roles = AuthorizationManager.get_user_roles(db, user, payload)
    return {"user": {"id": user.id, "username": user.username, "roles": roles}}


@router.get("/csrf")
def auth_csrf(request: Request):
    token = request.cookies.get("hor_csrftoken") or _new_csrf_token()
    response = JSONResponse({"csrfToken": token})
    response.set_cookie("hor_csrftoken", token, httponly=False, secure=not settings.DEBUG, samesite="lax")
    return response

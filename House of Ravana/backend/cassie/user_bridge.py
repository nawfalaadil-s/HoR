import uuid
from typing import Any

from django.contrib.auth.models import User
from django.db import IntegrityError, transaction

from .models import SupabaseIdentity


def _uuid_or_none(value: Any) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError, AttributeError):
        return None


def _unique_username(base: str) -> str:
    cleaned = "".join(ch for ch in base if ch.isalnum() or ch in {"_", "-"}).strip("_-")[:30]
    if len(cleaned) < 3:
        cleaned = "supabase_user"

    candidate = cleaned
    suffix = 1
    while User.objects.filter(username=candidate).exists():
        tail = f"_{suffix}"
        candidate = f"{cleaned[:30 - len(tail)]}{tail}"
        suffix += 1
    return candidate


def django_user_for_supabase_claims(claims: dict[str, Any]) -> tuple[User, uuid.UUID]:
    supabase_user_id = _uuid_or_none(claims.get("sub"))
    if not supabase_user_id:
        raise ValueError("Supabase token missing UUID subject")

    metadata = claims.get("user_metadata") or claims.get("app_metadata") or {}
    email = claims.get("email") or metadata.get("email") or ""
    preferred_username = metadata.get("username") or metadata.get("preferred_username") or email.split("@")[0]

    try:
        with transaction.atomic():
            identity = SupabaseIdentity.objects.select_related("user").filter(
                supabase_user_id=supabase_user_id,
            ).first()
            if identity:
                if email and identity.email != email:
                    identity.email = email
                    identity.save(update_fields=["email", "updated_at"])
                return identity.user, supabase_user_id

            username = _unique_username(preferred_username or f"supabase_{supabase_user_id.hex[:12]}")
            user = User.objects.create_user(username=username, email=email)
            user.set_unusable_password()
            user.save(update_fields=["password"])
            SupabaseIdentity.objects.create(
                supabase_user_id=supabase_user_id,
                user=user,
                email=email,
                metadata=metadata if isinstance(metadata, dict) else {},
            )
            return user, supabase_user_id
    except IntegrityError:
        # Concurrent provisioning race: a parallel first request created this
        # user+identity between our identity lookup and our inserts, and our own
        # transaction rolled back on the unique constraint. The winner has now
        # committed, so resolve the identity again instead of surfacing a 500.
        identity = SupabaseIdentity.objects.select_related("user").filter(
            supabase_user_id=supabase_user_id,
        ).first()
        if identity:
            return identity.user, supabase_user_id
        raise


def resolve_user_identifier(user_id: Any) -> User | None:
    supabase_user_id = _uuid_or_none(user_id)
    if supabase_user_id:
        identity = SupabaseIdentity.objects.select_related("user").filter(
            supabase_user_id=supabase_user_id,
        ).first()
        return identity.user if identity else None

    try:
        return User.objects.get(id=user_id)
    except (User.DoesNotExist, ValueError, TypeError):
        return None

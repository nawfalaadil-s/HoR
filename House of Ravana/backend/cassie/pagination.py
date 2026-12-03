"""Shared queryset pagination helper for Django API views."""

from .auth import InputSanitizer


def paginate_queryset(queryset, request, default_limit: int = 25, max_limit: int = 100):
    """Return bounded slice (items, total, limit, offset) for list endpoints."""
    limit = (
        InputSanitizer.sanitize_integer(
            request.GET.get("limit", default_limit),
            min_val=1,
            max_val=max_limit,
        )
        or default_limit
    )
    offset = (
        InputSanitizer.sanitize_integer(
            request.GET.get("offset", 0),
            min_val=0,
            max_val=100000,
        )
        or 0
    )
    total = queryset.count()
    items = list(queryset[offset : offset + limit])
    return items, total, limit, offset

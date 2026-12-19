# Developer: Nawfal Aadil S (Co-Founder)
"""TTL cache and sliding-window rate limiter (Redis-backed when configured, in-memory fallback)."""

from __future__ import annotations

import json
import threading
import time
from typing import Any, Optional

from app.core.config import settings

try:
    import redis as _redis_pkg
except ImportError:  # pragma: no cover
    _redis_pkg = None


class CacheBackend:
    """Thread-safe key/value TTL cache with optional Redis backing."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._store: dict[str, tuple[Any, Optional[float]]] = {}
        self._redis_client = None
        if settings.REDIS_URL and _redis_pkg is not None:
            try:
                self._redis_client = _redis_pkg.from_url(settings.REDIS_URL, decode_responses=True)
            except Exception:
                self._redis_client = None

    def get(self, key: str, default: Any = None) -> Any:
        if self._redis_client is not None:
            try:
                raw = self._redis_client.get(key)
                return json.loads(raw) if raw is not None else default
            except Exception:
                pass

        now = time.time()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return default
            value, expires_at = entry
            if expires_at is not None and expires_at <= now:
                del self._store[key]
                return default
            return value

    def set(self, key: str, value: Any, timeout: Optional[int] = None) -> None:
        if self._redis_client is not None:
            try:
                serialized = json.dumps(value)
                if timeout is not None and timeout > 0:
                    self._redis_client.setex(key, int(timeout), serialized)
                else:
                    self._redis_client.set(key, serialized)
                return
            except Exception:
                pass

        expires_at = (time.time() + timeout) if timeout and timeout > 0 else None
        with self._lock:
            self._store[key] = (value, expires_at)

    def delete(self, key: str) -> None:
        if self._redis_client is not None:
            try:
                self._redis_client.delete(key)
            except Exception:
                pass
        with self._lock:
            self._store.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()


cache = CacheBackend()


def cache_rate_limit(key: str, max_requests: int, window_seconds: int) -> bool:
    """Sliding-window rate check. Returns True if limit exceeded."""
    now = time.time()
    timestamps = cache.get(key)
    if not isinstance(timestamps, list):
        timestamps = []
    recent = [ts for ts in timestamps if isinstance(ts, (int, float)) and now - ts < window_seconds]
    if len(recent) >= max_requests:
        cache.set(key, recent, timeout=window_seconds)
        return True
    recent.append(now)
    cache.set(key, recent, timeout=window_seconds)
    return False

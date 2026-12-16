"""In-process fixed-window rate limiter (pure, framework-free, deterministic tests).

One bucket per client key (the client IP) per window. The HTTP adapter in `app.py` is thin: it
feeds the key and writes the standard `RateLimit-*` / `Retry-After` headers. The store is bounded
so a scan with spoofed/rotating addresses cannot grow memory without limit. For a single instance
this is enough; a multi-instance deployment would move the same two counters to its proxy or Redis.
"""
from __future__ import annotations

import math
import threading
import time
from dataclasses import dataclass


@dataclass(frozen=True)
class RateDecision:
    allowed: bool
    limit: int
    remaining: int
    reset_seconds: int
    retry_after: int

    def headers(self) -> dict[str, str]:
        h = {
            "RateLimit-Limit": str(self.limit),
            "RateLimit-Remaining": str(self.remaining),
            "RateLimit-Reset": str(self.reset_seconds),
        }
        if not self.allowed:
            h["Retry-After"] = str(self.retry_after)
        return h


class RateLimiter:
    """Fixed-window counter: at most `limit` requests per key per `window_seconds` (0 = unlimited)."""

    def __init__(self, limit: int, window_seconds: float = 60.0, *, max_keys: int = 10_000) -> None:
        if limit < 0:
            raise ValueError("limit must be >= 0")
        if window_seconds <= 0:
            raise ValueError("window_seconds must be > 0")
        if max_keys < 1:
            raise ValueError("max_keys must be >= 1")
        self.limit = int(limit)
        self.window_seconds = float(window_seconds)
        self.max_keys = max_keys
        self._lock = threading.Lock()
        # key -> (window_start, count)
        self._buckets: dict[str, tuple[float, int]] = {}

    def check(self, key: str, now: float | None = None) -> RateDecision:
        now = time.monotonic() if now is None else float(now)
        window_start = math.floor(now / self.window_seconds) * self.window_seconds
        reset_seconds = max(1, math.ceil(window_start + self.window_seconds - now))
        if self.limit == 0:
            return RateDecision(True, 0, 0, reset_seconds, 0)
        with self._lock:
            bucket = self._buckets.get(key)
            if bucket is None or bucket[0] != window_start:
                if bucket is None and len(self._buckets) >= self.max_keys:
                    self._evict(window_start)
                self._buckets[key] = (window_start, 1)
                return RateDecision(True, self.limit, self.limit - 1, reset_seconds, 0)
            _, count = bucket
            if count >= self.limit:
                return RateDecision(False, self.limit, 0, reset_seconds, reset_seconds)
            count += 1
            self._buckets[key] = (window_start, count)
            return RateDecision(True, self.limit, self.limit - count, reset_seconds, 0)

    def _evict(self, current_window: float) -> None:
        """Drop stale windows first; if still full, drop the oldest inserted key (bounded memory)."""
        for k in [k for k, (ws, _) in self._buckets.items() if ws != current_window]:
            del self._buckets[k]
        while len(self._buckets) >= self.max_keys:
            self._buckets.pop(next(iter(self._buckets)))

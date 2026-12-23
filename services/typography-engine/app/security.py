"""Security helpers for SVG validation, environment-driven CORS, and IP rate-limiting."""

import re
import time
from collections import deque

from fastapi import HTTPException

MAX_SVG_BYTES = 1_500_000  # 1.5 MB ceiling per persisted artwork SVG

DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
]

_FORBIDDEN_SVG_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"<\s*script\b", re.IGNORECASE), "SVG must not contain <script> elements."),
    (re.compile(r"<\s*foreignobject\b", re.IGNORECASE), "SVG must not contain <foreignObject> elements."),
    (re.compile(r"javascript\s*:", re.IGNORECASE), "SVG must not contain javascript: URIs."),
    (re.compile(r"\bon[a-z]+\s*=", re.IGNORECASE), "SVG must not contain inline event handlers."),
]


def parse_allowed_origins(raw: str | None) -> list[str]:
    """Parses comma-separated origins from KHATT_ALLOWED_ORIGINS or returns dev defaults."""
    if not raw or not raw.strip():
        return list(DEFAULT_ALLOWED_ORIGINS)
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or list(DEFAULT_ALLOWED_ORIGINS)


def validate_safe_svg(svg: str) -> None:
    """Rejects non-SVG payloads, oversized documents, and active XSS vectors."""
    if not isinstance(svg, str) or "<svg" not in svg.lower():
        raise HTTPException(status_code=422, detail="Artwork svg must contain a valid <svg> root element.")

    size = len(svg.encode("utf-8"))
    if size > MAX_SVG_BYTES:
        raise HTTPException(
            status_code=422,
            detail=f"Artwork SVG exceeds maximum allowed size ({MAX_SVG_BYTES} bytes).",
        )

    for pattern, reason in _FORBIDDEN_SVG_PATTERNS:
        if pattern.search(svg):
            raise HTTPException(status_code=422, detail=reason)


class SlidingWindowRateLimiter:
    """Lightweight in-memory per-client sliding-window limiter (60-second window)."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60):
        self.max_requests = max(1, max_requests)
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        bucket = self._hits.get(key)
        if bucket is None:
            bucket = deque()
            self._hits[key] = bucket

        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= self.max_requests:
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded. Please try again shortly.",
                headers={"Retry-After": str(self.window_seconds)},
            )

        bucket.append(now)

    def reset(self) -> None:
        self._hits.clear()

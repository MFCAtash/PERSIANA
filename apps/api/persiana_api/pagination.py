"""Offset pagination with an opaque cursor (pure, framework-free, unit-tested).

The site never needs cursor pagination for its ten works, but the contract promises a stable,
documented way to walk a list. Page numbers and a cursor are two views of the same offset:

  * ``page`` / ``page_size`` — classic, human-friendly paging;
  * ``cursor`` — an opaque token naming an offset, so a client can resume without caring which
    page a row landed on.

``encode_cursor`` / ``decode_cursor`` are reversible and validated; a malformed cursor is rejected by
the caller (HTTP 422), never silently treated as page 1. No dependency outside the standard library.
"""
from __future__ import annotations

import base64
import binascii
import json
from typing import Any

CURSOR_VERSION = 1
MAX_OFFSET = 1_000_000
MAX_CURSOR_LENGTH = 64


class CursorError(ValueError):
    """A cursor that did not come from :func:`encode_cursor` (or was tampered with)."""


def encode_cursor(offset: int) -> str:
    """Encode a non-negative row offset as an opaque, URL-safe token."""
    payload = json.dumps({"o": int(offset), "v": CURSOR_VERSION}, separators=(",", ":")).encode("utf-8")
    return base64.urlsafe_b64encode(payload).rstrip(b"=").decode("ascii")


def decode_cursor(cursor: str) -> int:
    """Decode a token produced by :func:`encode_cursor`; raise :class:`CursorError` otherwise."""
    raw = (cursor or "").strip()
    if not raw or len(raw) > MAX_CURSOR_LENGTH:
        raise CursorError(f"cursor must be 1..{MAX_CURSOR_LENGTH} characters")
    padded = raw + "=" * (-len(raw) % 4)
    try:
        payload = base64.urlsafe_b64decode(padded.encode("ascii"))
        data = json.loads(payload)
    except (binascii.Error, ValueError, UnicodeDecodeError) as exc:
        raise CursorError("cursor is not valid base64/json") from exc
    if not isinstance(data, dict) or data.get("v") != CURSOR_VERSION or not isinstance(data.get("o"), int):
        raise CursorError("cursor has an unexpected shape")
    if not 0 <= data["o"] <= MAX_OFFSET:
        raise CursorError("cursor offset out of range")
    return data["o"]


def paginate(items: list[Any], *, page: int = 1, page_size: int = 12, cursor: str | None = None) -> tuple[list[Any], dict[str, Any]]:
    """Slice ``items`` and return ``(chunk, pagination)``.

    Raises :class:`ValueError` (including :class:`CursorError`) for an out-of-range ``page_size``, a
    bad ``page`` or an invalid ``cursor``; the API layer maps that to 422 ``validation_error``.
    The pagination object carries both page-based and cursor-based navigation so a client can use
    whichever suits it.
    """
    if not isinstance(page_size, int) or not 1 <= page_size <= 50:
        raise ValueError("page_size must be between 1 and 50")
    total = len(items)
    if cursor is not None:
        offset = decode_cursor(cursor)
    else:
        if not isinstance(page, int) or page < 1:
            raise ValueError("page must be >= 1")
        offset = (page - 1) * page_size
    offset = min(offset, total)
    total_pages = max(1, (total + page_size - 1) // page_size)
    current_page = offset // page_size + 1
    chunk = items[offset : offset + page_size]
    has_next = offset + page_size < total
    # A clamped offset can land on page 1 even when offset > 0 (asking for page 9 of 1 page): there is
    # no previous *page* then, so derive prev from the page number to keep prev_page >= 1.
    has_prev = current_page > 1
    return chunk, {
        "page": current_page,
        "page_size": page_size,
        "total": total,
        "total_pages": total_pages,
        "has_next": has_next,
        "has_prev": has_prev,
        "next_page": current_page + 1 if has_next else None,
        "prev_page": current_page - 1 if has_prev else None,
        "next_cursor": encode_cursor(offset + page_size) if has_next else None,
        "prev_cursor": encode_cursor(max(0, (current_page - 2) * page_size)) if has_prev else None,
    }
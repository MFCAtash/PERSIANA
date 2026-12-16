"""Access-log formatting and request metadata (pure; no framework imports).

Every response gets an `X-Request-ID` (a safe incoming one is reused, otherwise generated) and one
structured line on the `persiana.access` logger. Formats:
  json  (default) one JSON object per line — the recommended shape for log shipping
  text            one compact human-readable line
  off             no access lines (the X-Request-ID header is still set in app.py)

Field values are stripped of control characters and length-capped so a crafted URL or User-Agent
cannot inject lines or flood the log. Query strings are logged sanitized, never request bodies.
"""
from __future__ import annotations

import json
import re
import uuid
from datetime import UTC, datetime
from typing import Any

FORMATS = ("json", "text", "off")
_REQUEST_ID = re.compile(r"^[A-Za-z0-9._-]{8,64}$")


def clean_access_format(value: str | None) -> str:
    v = (value or "json").strip().lower()
    return v if v in FORMATS else "json"


def request_id(incoming: str | None) -> str:
    """Reuse a well-formed caller id (safe chars, 8–64 long) or mint a new 32-hex id."""
    v = (incoming or "").strip()
    return v if _REQUEST_ID.fullmatch(v) else uuid.uuid4().hex


def client_ip(x_forwarded_for: str | None, client_host: str | None, *, trust_proxy: bool = False) -> str:
    """The address used for logs and rate-limiting. Forwarded headers are honoured only when explicitly trusted."""
    host = client_host or "unknown"
    if trust_proxy and x_forwarded_for:
        first = x_forwarded_for.split(",", 1)[0].strip()
        if first and len(first) <= 64 and all(32 <= ord(c) < 127 for c in first):
            return first
    return host


def _safe(value: Any, limit: int) -> str:
    text = "" if value is None else str(value)
    text = "".join(c if c >= " " and c != "\x7f" else "?" for c in text)
    return text[:limit]


def utc_timestamp() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def format_access_record(
    *,
    ts: str | None = None,
    request_id: str,
    client: str,
    method: str,
    path: str,
    query: str = "",
    status: int,
    duration_ms: float,
    bytes_sent: int = 0,
    user_agent: str = "",
) -> dict[str, Any]:
    """The canonical access record (JSON-serialisable); sanitization happens here once for both formats."""
    return {
        "ts": ts or utc_timestamp(),
        "request_id": _safe(request_id, 64),
        "client": _safe(client, 64),
        "method": _safe(method.upper(), 16),
        "path": _safe(path, 512),
        "query": _safe(query, 2048),
        "status": int(status),
        "duration_ms": round(float(duration_ms), 2),
        "bytes": max(0, int(bytes_sent)),
        "user_agent": _safe(user_agent, 256),
    }


def render_access_log(record: dict[str, Any], fmt: str = "json") -> str:
    """Render a record in `json` or `text` form (single line, no trailing newline)."""
    if fmt == "json":
        return json.dumps(record, ensure_ascii=False, separators=(",", ":"))
    if fmt == "text":
        target = record.get("path", "")
        if record.get("query"):
            target = f"{target}?{record['query']}"
        return (
            f"{record.get('ts', '')} {record.get('client', '-')} \"{record.get('method', '-')} {target} HTTP/1.1\" "
            f"{record.get('status', 0)} {record.get('bytes', 0)} {record.get('duration_ms', 0)}ms req={record.get('request_id', '-')}"
        )
    raise ValueError(f"unknown access log format: {fmt}")

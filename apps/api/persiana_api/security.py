"""Response security headers for the JSON API (ADR-0020).
Pure module: no framework import, so the rules are unit-tested without FastAPI; `app.py` wires it as
a thin middleware. The *static site's* headers have their own single source, scripts/lib/headers.mjs
(ADR-0017); this is the API's own, deliberately tighter set — the API only ever serves JSON.
"""
from __future__ import annotations

# Sent on every response. The API serves JSON only, so frame/referrer/type guarantees are cheap and absolute.
BASE_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-site",
}

# A JSON document never loads a script, style, image or frame: lock the whole document down.
API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

# Swagger UI (/docs) is HTML that loads scripts and styles from a CDN, so it must NOT get the strict
# CSP (it would render blank). Disable the docs page in production (FastAPI `docs_url=None`) if the
# owner prefers; the API itself never needs it.
_DOCS_PREFIX = "/docs"


def security_headers(path: str) -> dict[str, str]:
    """Headers to add to a response for `path`. The strict CSP is skipped for the interactive docs page."""
    headers = dict(BASE_HEADERS)
    if not path.startswith(_DOCS_PREFIX):
        headers["Content-Security-Policy"] = API_CSP
    return headers

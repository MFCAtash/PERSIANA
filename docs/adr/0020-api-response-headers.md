# ADR-0020: API response headers and the read-only boundary

Status: accepted · Date: 2026-12-14

## Context
The static site's headers have one source and an audit (ADR-0017). The API (`apps/api`) is a separate
origin and had **no** response-hardening policy: JSON replies carried only `Cache-Control`, an `ETag`
and `X-Content-Type-Options`, so a browser could frame the API (`X-Frame-Options` absent), the response
leaked the requested path in `Referer` on any outbound link, and there was no document policy. The
API's contract already declares it read-only except the monitoring ingest, but only a YAML/AST check
enforced that; no test issued a mutating HTTP request.

## Decision
1. `apps/api/persiana_api/security.py` is a pure module (no framework import) that returns the
   per-response header set: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
   `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`,
   `Cross-Origin-Resource-Policy: same-site`, and a strict document policy
   `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`.
2. A thin `@app.middleware("http")` in `app.py` adds those with `setdefault`, so an existing header
   (e.g. the route's own `X-Content-Type-Options`) is never overwritten.
3. The strict CSP is **skipped for `/docs`**: Swagger UI is HTML that loads scripts and styles from a
   CDN. Every other path — every JSON route, `/openapi.json`, `/health`, `/health/ready` — gets it.
   If the docs page is disabled in production (`docs_url=None`), the exception is moot.
4. The read-only boundary is enforced by an HTTP test (`apps/api/tests/test_security.py`): every
   content path returns **405** for `POST`, `PUT`, `PATCH`, `DELETE`, and the single accepted write is
   `POST /api/v1/vitals` (202). This complements the existing contract/AST check.

## Consequences
- The API is safe to expose as-is; a JSON response can never be framed, sniffed or asked to load a
  resource, and outbound links never carry the path.
- The docs exception is a deliberate, documented hole (it is dev-only UI, and can be switched off).
- No new runtime dependency; the rules are unit-tested without FastAPI (the HTTP part skips cleanly
  when fastapi/httpx are absent).
- This is separate from the static site's headers on purpose: the API has no CSP for scripts to run
  and no images to load, so its policy is far tighter than the site's. Both live in the repo and are
  reviewed together.

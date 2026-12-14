# ADR-0017: Security headers have one source and are audited for parity
Status: accepted · Date: 2026-11-15

## Context
The static site ships its headers from two hosts (Cloudflare Pages `_headers`, Nginx fallback). Reading them in v0.17.0 showed three problems:
1. **Drift.** Both files carried a hand-copied CSP that no longer matched `scripts/lib/csp.mjs` (no `media-src`, `object-src 'none'`, `connect-src`; `style-src` had `'unsafe-inline'`), although ADR-0015 says the generator is the source of truth.
2. **Nginx dropped the headers where it matters.** The server-level `add_header` lines are not inherited by a `location` that has its own `add_header`. Both locations that serve the site (`/` and the static assets) set `Cache-Control`, so HTML pages were served **without** any security header.
3. **Missing hardening:** no HSTS, COOP, CORP, `X-Permitted-Cross-Domain-Policies`; `Permissions-Policy` denied only three features.

## Decision
1. `scripts/lib/headers.mjs` is the single source: `SECURITY_HEADERS` + the CSP from `scripts/lib/csp.mjs`.
2. `_headers` and `deploy/nginx/security-headers.conf` carry exactly those values. Nginx includes the snippet at server level **and** in every location that sets its own `add_header`.
3. `npm run headers:audit` (CI, build job) fails on any missing/different header, a double CSP, `unsafe-eval`, wildcard/external CSP sources, HSTS below one year, `preload`, or an nginx location that would drop the headers. `npm run headers:test` holds the unit tests (also in `selftest:tools`). `--out` also checks the built `apps/web/out/_headers`.
4. New values: HSTS `max-age=31536000; includeSubDomains`; COOP `same-origin`; CORP `same-site`; `X-Permitted-Cross-Domain-Policies: none`; Permissions-Policy also denies payment, usb and motion sensors.
5. **CSP mode:** the CSP is now sent **enforced** (`Content-Security-Policy`), the default since the release-hardening step; `scripts/lib/csp.mjs` `policy()` defaults to `enforce` and `expectedHeaders()`/`headers:audit` follow. `--mode=report-only` still builds the observation variant for staging/preview. HSTS has no `preload`: that is an irreversible, domain-wide commitment for the owner to make once the domain is final.

## Consequences
- With `style-src 'self'` the first report-only run may list inline `<style>` tags from the framework; `npm run csp:audit` counts them (0 today). They would need hashes (or removal) only if a strict `style-src` is ever required.
- `Cross-Origin-Resource-Policy: same-site` stops other sites from hot-linking images; crawlers fetch server-side and are unaffected. If a CDN on a different site is ever used for images, revisit this header.
- HSTS makes plain-HTTP access to the domain fail for a year after the first HTTPS visit. Turn it on only when HTTPS works on the final domain (Cloudflare Pages: automatic).
- Open item for the owner, not done here: `deploy/well-known/security.txt` is a template with placeholder `Contact`/`Canonical`; the real address and domain must replace it before launch, and `security.txt` must be copied to the served root. `npm run security-txt:test` guards the structure (see ADR-0020 and `SECURITY.md`).

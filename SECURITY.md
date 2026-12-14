# Security policy

PERSIANA is a static Persian cultural-heritage website (a fully static Next.js export plus a
read-only API). This document says how to report a vulnerability, what is in scope, and what is
already enforced.

## Reporting a vulnerability

Please report privately. **Do not open a public issue for a security problem.**

- **Email:** `security@example.org` — ⚠️ **placeholder, owner action:** replace with a real,
  monitored address before launch (tracked in `docs/adr/0017-security-headers-single-source.md`).
- **GitHub private vulnerability reporting:** once the repository has a remote, use *Security →
  Report a vulnerability*. This is the preferred channel when available.

Please include:

- the affected URL or API route and the HTTP method;
- a description of the issue and its impact;
- reproduction steps (a minimal request or page is ideal);
- any suggested fix, if you have one.

**What to expect.** We aim to acknowledge within **7 days** and to give a first assessment within
**14 days**. We will keep you updated until the report is resolved and will credit you on request
once a fix has shipped.

## Scope

**In scope**

- the static site (`apps/web`) — CSP, security headers, cross-site scripting, open redirects, leaks of
  private data;
- the read-only API (`apps/api`) — parameter handling, error responses, the single monitoring ingest;
- the header and CSP configuration (`scripts/lib/csp.mjs`, `scripts/lib/headers.mjs`, `deploy/`).

**Out of scope**

- findings that require a compromised browser, extension or user device;
- missing headers on a host we do not control;
- content, spelling or translation issues (please send those as a normal issue/email);
- automated-scanner output with no demonstrated impact or reproduction;
- dependency advisories already tracked by the weekly `security` workflow (Dependabot/`npm audit`/
  CodeQL).

## What is already enforced

| Control | Where | Notes |
|---|---|---|
| Content-Security-Policy, **enforced** | `scripts/lib/csp.mjs` → `deploy/` | everything `'self'`; `object-src 'none'`, `frame-ancestors 'none'`, `frame-src 'none'`, `script-src-attr 'none'`, `form-action 'self'`, `base-uri 'self'`; scripts still need `'unsafe-inline'` until per-page hashes are proven to fit (ADR-0015) |
| HSTS, COOP, CORP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | `scripts/lib/headers.mjs` → `deploy/` | parity audited by `npm run headers:audit` (ADR-0017) |
| No outbound requests | `npm run net:audit` | fonts, images, video and scripts are all self-hosted |
| API is **read-only** except one POST | `apps/api` | the only write is `POST /api/v1/vitals` (monitoring ingest); a test fails if that changes |
| API response hardening | `apps/api/persiana_api/security.py` | frame/referrer/type headers + a strict JSON CSP (ADR-0020) |
| Monitoring is opt-in and privacy-preserving | `apps/web/src/lib/monitoring/` | nothing is collected unless an endpoint is set at build time; `Do-Not-Track` wins; no cookies, IDs or fingerprinting (docs/MONITORING.fa.md) |
| Secret scanning | `.github/workflows/security.yml` | gitleaks on every push and weekly |
| Dependency scanning | `.github/workflows/security.yml` | `npm audit`, `pip-audit`, Dependency review, CodeQL |

## Supported versions

Only the `main` branch and the site currently deployed from it are supported. v1.0.0 has not been
released yet, so there are no maintained release lines.

## Commitment

We report honestly. This policy does not promise a bug bounty, and there is no paid reward; we will
credit reporters who want it.

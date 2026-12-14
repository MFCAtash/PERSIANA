# ADR-0015: CSP strategy for the static export
Status: accepted (report-only through phase 6; enforced from the release-hardening step) · Date: 2026-11-05
## Context
The site is a static export with no backend (ADR-0001) and makes no outbound requests (`npm run net:audit`). Next.js emits inline `<script>` blocks on every page (flight data), whose content differs per page. Cloudflare Pages `_headers` allows 100 rules and 2000 characters per rule.
## Decision
1. Policy base: everything `'self'`; `object-src 'none'`, `frame-ancestors 'none'`, `frame-src 'none'` (we embed no third-party frames; videos are native `<video>`), `base-uri 'self'`, `form-action 'self'`, `media-src 'self'` (videos are self-hosted only). `script-src-attr 'none'` (nothing emits inline `on*=` handlers) and `style-src-attr 'unsafe-inline'` only for React `style={{…}}` attributes; style *elements* stay `'self'`.
2. Scripts: `'unsafe-inline'` until `node scripts/csp.mjs` (run on the real build) proves per-page hashes fit the host limits; then `--strict-hashes` emits one rule per page. The audit prints the numbers; nothing is assumed.
3. Mode: `Content-Security-Policy` (enforced) is the default from the release-hardening step, after a clean run on the real export (no console violations on the smoke/e2e pages). `--mode=report-only` still produces the observation variant for staging/preview.
4. No reporting endpoint: there is no server to receive reports and third-party collectors would break the privacy promise. Violations are read in the browser console (the e2e run fails on any console error).
## Consequences
Until hashes fit, the script policy is weaker than ideal (`'unsafe-inline'`); this is recorded, not hidden. Every new feature must keep working under this policy (no inline event handlers, no remote fonts/images/frames).

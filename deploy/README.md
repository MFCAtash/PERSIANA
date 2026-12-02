# deploy/ — host templates (Phase 0 decision, ADR-0009)
- `cloudflare-pages/_headers`, `_redirects` — also valid for Netlify. Copy into the exported site root.
- `nginx/persiana.conf` — VPS fallback. Not used until a host is confirmed. `nginx/security-headers.conf` goes to `/etc/nginx/snippets/persiana-security-headers.conf` (it is included in the server block and in every location, because nginx drops inherited `add_header` in a location that sets its own).
- Header values come from `scripts/lib/headers.mjs`; `npm run headers:audit` checks both files (ADR-0017).
These are templates, not tested against a live site (no site exists before Phase 3). They are versioned now so the host decision stays reversible.

# ADR-0009: Static host for v1.0.0 — Cloudflare Pages (primary), VPS + Nginx (ready fallback)
Status: **proposed** — owner confirmation needed (blocking items: domain, account, reachability test) · Date: 2026-11-03
## Context
Roadmap Phase 0 requires a decision on the static host for the front-end-only v1.0.0 (Vercel / Netlify / Cloudflare Pages / VPS with Nginx). The site is fully static (Next.js static export + prebuilt JSON search index, ADR-0001/0006): no server code, no database in v1. Requirements: free or cheap, preview per pull request, custom domain + HTTPS, good global CDN, custom headers (CSP, cache), redirects `/` → `/fa/`, and — the roadmap's recurring concern — **reachability and account eligibility for the owner and for Persian-speaking visitors**.
## Decision
1. The build output is **host-agnostic static files** (`output: 'export'`, no ISR, no Image Optimization service, no middleware). Image processing is done at build time with sharp (Phase 6). This keeps the host choice reversible at any time.
2. **Primary: Cloudflare Pages** (free static hosting with Git integration, previews per branch/PR, custom domains, unmetered static requests, `_headers` and `_redirects` files). Limits to respect on the free plan (check the current docs before Phase 3): 20,000 files per deployment, 25 MiB per file, 500 builds per month. Our budget: about 74 pilot images × ≈ 6 sizes × 2–3 formats ≈ 1,300 files, so the file limit is not a risk.
3. **Fallback (prepared, tested in Phase 3 CI as a Docker image): a VPS with Nginx** — `deploy/nginx/persiana.conf` already holds locale redirects, cache headers, CSP Report-Only and gzip/brotli settings. Use it if the owner cannot use Cloudflare, or if visitors in Iran cannot reach it reliably.
4. Preview deploys for pull requests: Cloudflare Pages previews (or GitHub Pages artifact as the zero-account option).
5. Domain/DNS: register the domain with a registrar that accepts the owner's payment method; DNS can stay at the registrar. **The domain is not chosen yet.**
## Alternatives considered
| Option | For | Against |
|---|---|---|
| Vercel (Hobby) | best Next.js support, previews | free tier is for non-commercial use; we need none of its server features for a static export; its docs and templates offer blocking of OFAC-sanctioned regions, and community reports describe access problems from Iranian IPs — verify before relying on it |
| Netlify | simple, previews, forms | similar sanctions/reachability caveats; no technical advantage for pure static |
| GitHub Pages | free, trivial, very common among developers in Iran | no custom headers (no CSP/cache control), no preview per PR without workflow glue, site size/bandwidth soft limits; fine as an emergency mirror, weak as the main host |
| VPS + Nginx | full control of headers, caching, locations; works wherever the VPS is | monthly cost, you operate it (patches, TLS, backups); needs a CDN in front for global speed |
| Cloudflare Pages | see Decision | Account/eligibility and in-Iran reachability must be confirmed by a real test; Pages is converging with Workers static assets (Cloudflare's own direction) — the static output does not depend on either |
## Consequences
+ Zero lock-in: switching host = changing the deploy step; `_headers`/`_redirects` (Cloudflare/Netlify style) and `nginx.conf` are both maintained in `deploy/`.
+ No cost in v1.0.0 apart from the domain.
− Reachability from Iran and the owner's account eligibility are **not verifiable from this repository**; `npm run env:check` measures it from the owner's machine, and the final choice must be made on that report.
## Verification
Run `npm run env:check` on the owner's machine/network and from one network inside the target audience; attach the report (`docs/phase-0/env-report.md`). Deploy the Phase 3 slice to the chosen host; open it on mobile data and Wi-Fi; check headers with `curl -I`; record the decision in `docs/DEVOPS.md` (replace "proposed" by "accepted").

<p align="center">
  <img src="docs/media/covers/cover.png" alt="PERSIANA — Persian Heritage, Atlas of Iran" width="100%">
</p>

# PERSIANA

**Persian Heritage · Atlas of Iran**  
*A Persian-first, bilingual, museum-grade atlas of Iran's world heritage, its kings and its empires.*

**English** · [فارسی](#فارسی) · [Contents](#contents) · [Features](#features) · [Architecture](#full-stack-architecture) · [Quick start](#quick-start) · [Cover gallery](#cover-gallery)

## Contents

- [Overview](#overview)
- [At a glance](#at-a-glance)
- [Languages, frameworks & tools](#languages-frameworks--tools)
- [Features](#features)
- [Full-stack architecture](#full-stack-architecture)
- [Project structure](#project-structure)
- [Quick start](#quick-start)
- [Commands & quality gates](#commands--quality-gates)
- [Bilingual content status & honesty](#bilingual-content-status--honesty)
- [Cover gallery](#cover-gallery)
- [Fonts, licences & author](#fonts-licences--author)
- [فارسی](#فارسی)

## Overview

**PERSIANA** is a Persian-first, fully bilingual digital atlas of Iranian cultural heritage. It brings together the UNESCO World Heritage works of Iran, a royal archive of its kings and empires, a map of the plateau, a gallery, stories and a journal inside one quiet, editorial experience that is as careful about typography as it is about engineering.

The product is designed to be read slowly: a museum-grade interface in Persian (RTL) with a complete English (LTR) second edition, self-hosted classical fonts, fully static pages that load fast anywhere, and an optional read-only API backed by PostgreSQL + PostGIS. Every claim, image and licence can be traced back to its source status — and the interface is honest when a text is still a draft.

The code is MIT-licensed and the repository is complete enough to run from a clean clone: a prerequisite check, environment templates, one-command verification, the Next.js 16 frontend, the FastAPI backend, the design system and tokens, the fonts, the search engine, the content pipeline, 10 CI/deployment workflows, audit scripts, Docker Compose stacks and the documentation. Code, fonts, heritage texts and photographs are licensed and verified separately — see [Fonts, licences & author](#fonts-licences--author).

## At a glance

| Area | What is inside |
|---|---|
| **Languages** | Persian (default, RTL) and English (LTR) — every interface string, route and content body |
| **Content** | 10 UNESCO World Heritage works, 22 kings, 9 empires/governments, 1 verified bilingual journal article, stories and galleries |
| **Frontend** | Next.js 16 App Router, React 19, TypeScript, next-intl, fully static export |
| **Design** | Design tokens, `@persiana/ui` component library, Storybook, twelve theme families, two themes |
| **Backend** | FastAPI, PostgreSQL + PostGIS (verified on PostgreSQL 18.7 + PostGIS 3.7.0), SQLAlchemy, Alembic (15 tables), OpenAPI 3.1 contract |
| **Search** | Persian-first normalisation and ranking in TypeScript and Python, verified against one parity fixture |
| **Testing** | 627 unit/integration tests, 326 Playwright E2E tests passed (36 skipped), 504 axe checks, Vitest, React Testing Library, Lighthouse CI, pytest, Schemathesis |
| **Operations** | Docker, Nginx, Cloudflare Pages deploy templates, backups + restore drill, rollback, uptime checks, Trivy, SBOM |
| **Onboarding** | `npm run doctor`, `npm run first-run`, `.env.example` templates, complete run guide and optional Docker Compose quickstart |
| **Licence** | Code: MIT (`LICENSE`). Fonts: SIL OFL 1.1. Heritage texts and photographs: separate, unverified (see `NOTICE.md`) |

## Languages, frameworks & tools

| Layer | Languages, frameworks & libraries | Tools |
|---|---|---|
| **Web** | TypeScript, React 19, Next.js 16 (App Router, static export), next-intl, MDX + YAML + Zod, CSS Modules + design tokens | ESLint, Prettier, Vitest, Testing Library, Playwright, Storybook 9, sharp |
| **API** | Python 3.12+, FastAPI, Pydantic, uvicorn, psycopg, SQLAlchemy, Alembic, OpenAPI 3.1 | pytest/unittest, Schemathesis, Ruff |
| **Data** | PostgreSQL + PostGIS (local verification on 18.7 + 3.7.0; Compose image `postgis/postgis:16-3.4`), SQL, JSON/YAML content files | Alembic migrations, seed + parity CLI, file repository fallback |
| **Search** | TypeScript + Python ranking engines sharing one fixture (no external search dependency) | `npm run search:eval`, parity tests |
| **Design & fonts** | `@persiana/design-tokens`, `@persiana/ui`, Persian (Amiri, Lateef, Gulzar) and English (Cormorant Garamond, EB Garamond) fonts | Storybook, token/contrast/SVG build scripts |
| **DevOps** | Docker, Docker Compose, Nginx, GitHub Actions, Cloudflare Pages templates, systemd units | Trivy, SBOM script, backup/restore/rollback CLIs, uptime monitor |
| **Audits** | Node.js and Python audit scripts wired into npm scripts and CI | static, links, smoke, design-system, headers, CSP, security.txt, accessibility, performance budgets |

## Features

1. **Persian-first bilingual experience** — Persian is the primary voice (RTL, Persian digits, ZWNJ-aware text) and English is a complete second edition (LTR) with localised routes, metadata, fonts, dates and UI. Both locales share one design system and one content model.
2. **Heritage Atlas** — Ten UNESCO World Heritage works, each with its own gallery, map position, image credits, structured fact file, timeline, sources block, poetic epigraph and a clear draft/unverified badge while fact-checking is open.
3. **Royal Archive** — Twenty-two kings and nine empires/dynasties, each with a portrait cover, its own image gallery, reign and dynasty data, summary, full bilingual biography, related kings and side-by-side comparison. Portraits are never reused across kings.
4. **Bilingual content bodies** — Every heritage work has Persian and English draft bodies, every king and empire has Persian and English bodies (31/31), and the journal's first long-form article is verified and published in both languages.
5. **Explore map** — An accessible map of Iran with keyboard-focusable pins, a parallel ordered list, category and period facets, a lazy-loaded map island with reserved layout space, caravan routes and links into each work.
6. **Gallery & lightbox** — Art-directed, responsive image galleries with a keyboard-accessible lightbox, captions, credits and filterable works; no image appears in another work's gallery without being listed there.
7. **Journal & stories** — Long-form editorial pages with reading-time estimates, numbered sources, table of contents, scroll-spy, reading comfort controls, print view, share/copy link and article-level Open Graph cards.
8. **Search** — Site-wide search over heritage works, kings, empires, stories and articles with Persian normalisation (ی/ي, ک/ك, ZWNJ, digits), alias matching, typo tolerance and shared ranking parity between TypeScript and Python.
9. **Reading room tools** — Reading progress, table of contents, reading comfort (text size, spacing), print layout, copy-link actions, previous/next navigation and poetic epigraph margins.
10. **Accessible by default** — Skip links, semantic landmarks, visible focus rings, keyboard paths for menus, tabs, lightbox, search and map, reduced-motion support, AA contrast gates and axe audits across pages and viewports.
11. **Design system & art directions** — Token-driven Dark Luxury and Editorial themes plus twelve Iranian art-and-architecture theme families with cinematic and editorial modes, generated ornament and brand assets, and Storybook documentation for the components.
12. **Media without third-party embeds** — Self-hosted responsive images, audio and video facades with captions and credits, lazy islands that reserve their final geometry so the page never shifts.
13. **Static-first, progressively enhanced** — The production build is a fully static export of pre-rendered HTML pages; interactive islands hydrate only when needed. The site works without JavaScript and degrades gracefully when the API is unavailable.
14. **Optional live API** — A read-only FastAPI + PostGIS service can power search, the map and work facts at build/run time; if it is unreachable, the frontend falls back to the static index and shows an offline notice.
15. **Quality gates as code** — Type-check, lint, unit tests, E2E, accessibility audit, Lighthouse budgets, link audit, CSP/headers/security.txt tests, content validation and release readiness are all runnable with one command and wired into CI.
16. **Operations-ready** — Content and database backups with restore drills, rollback script, deploy preflight checks, uptime monitor, container scan and SBOM generation are included and tested offline.

## Full-stack architecture

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                             Browser (fa / en)                               │
│   Static HTML + CSS design tokens + progressive hydrated islands            │
└───────────────▲───────────────────────────────┬─────────────────────────────┘
                │ static assets                 │ optional fetch (live mode)
┌───────────────┴───────────────────────────────▼─────────────────────────────┐
│                         apps/web — Next.js 16 static export                 │
│  App Router · next-intl · MDX/YAML content loader · search index · lib      │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ packages/ui · packages/design-tokens · packages/fonts · shared-utils  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  Build-time generators: OG cards · responsive images · search docs · sitemap │
└───────────────▲───────────────────────────────────────────────┬─────────────┘
                │ repository interface                        │ contract
┌───────────────┴───────────────────────────────────────────────▼─────────────┐
│                    apps/api — FastAPI read-only service                     │
│  OpenAPI 3.1 · ranking parity · rate limit · request IDs · access logs      │
│  Repository: FileRepository (content files) │ PostgresRepository (PostGIS)  │
│  PostgreSQL + PostGIS · Alembic (15 tables) · opt-in report sinks           │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Frontend architecture

- **Fully static export:** every route is pre-rendered for both locales, so pages can be hosted on any static host or CDN. There are no invalid streaming/loading shells in the static export; heavy islands are hydrated on demand.
- **Content layer:** MDX and YAML files under `content/` are validated with Zod schemas (draft-tolerant, publish-strict) at build time. The same loader feeds pages, search, maps, OG images and the API seed.
- **Progressive islands:** search, map, gallery lightbox, reading tools, favorites, audio/video facades and showcase sections load only when visible or requested, with placeholders that mirror the final geometry to protect CLS.
- **i18n:** `next-intl` message catalogues have identical keys in `fa` and `en` (796 keys each), with localised metadata, canonical URLs, hreflang alternates and RTL/LTR direction switching.
- **Images and media:** responsive `srcset` generation, modern formats, explicit dimensions and local media; no external image or font CDN.

### Backend & data layer

- **FastAPI** exposes 16 routes: health/readiness, heritage lists and detail, components, provinces, periods, styles, elements, architecture, articles, map sites, nearby (PostGIS), search and an opt-in vitals endpoint.
- **Repository pattern:** `FileRepository` reads the derived index from `content/` and always works; `PostgresRepository` uses PostGIS for distance queries, GIN/trigram indexes and search vectors. If the database is down, the service logs a warning and falls back to files.
- **Database:** PostgreSQL + PostGIS with 15 tables (14 content tables + `monitoring_reports`), Alembic migrations verified upgrade → downgrade → upgrade, idempotent seed, parity tests against the file index. The seed, migrations and PostGIS repository were verified natively on PostgreSQL 18.7 + PostGIS 3.7.0; `compose.prod.yml` pins the `postgis/postgis:16-3.4` image.
- **Contract & ranking:** `api/openapi.yaml` is served verbatim; Schemathesis fuzz runs report zero failures; the Python and TypeScript rankers share one fixture so search results are identical in static and live modes.
- **Operational hardening:** fixed-window rate limiting, `X-Request-ID`, structured access logs, ETag/304 responses, CORS allow-list and fail-closed monitoring endpoints.

### UI/UX & design system

- **Tokens first:** colour, typography, spacing, radius, shadow, motion and contrast rules live in one JSON source compiled to CSS and Tailwind presets. The dark theme pairs Persian black and charcoal with antique gold, champagne and deep lapis; the editorial theme uses ivory, linen and gold ink.
- **Maqam theme families:** twelve Iranian art-and-architecture palettes give pages their own colour mood and ornament while sharing the same component contracts.
- **Accessible primitives:** buttons, forms, navigation, dialogs, tabs, lightbox, timeline, audio/video facades and cards are keyboard-complete, screen-reader labelled and documented in Storybook.
- **Persian typography:** Amiri for reverent display and reading, Lateef for compact UI, Gulzar for Nastaliq accents; English uses Cormorant Garamond and EB Garamond. Fonts are self-hosted subsets with preload only where the budget allows.
- **Motion with restraint:** subtle reveal and reading transitions respect `prefers-reduced-motion`; no autoplay media, no intrusive overlays.

### DevOps & delivery

- **CI:** `ci.yml` runs type-check, lint, unit tests, content validation and builds; `api.yml` runs the Python suite and contract checks; `security.yml`, `container-scan.yml`, `phase0-checks.yml` and `uptime.yml` cover security, dependencies, prerequisites and uptime.
- **Deployment templates:** `deploy-preview.yml`, `deploy-staging.yml` and `deploy-production.yml` build, run release gates, audit the export and publish to Cloudflare Pages when the required variables and secrets exist; `deploy-storybook.yml` publishes the component catalogue.
- **Containers:** multi-stage Dockerfiles and `compose.staging.yml` / `compose.prod.yml` with Nginx, PostgreSQL + PostGIS and health checks; configuration validated offline.
- **Backup, restore, rollback:** content/database backup with SHA-256 manifest and retention, a real backup/restore drill, server systemd timer assets, rollback script and a read-only 18-check deploy preflight.

### Monitoring & observability

- **Web Vitals (opt-in):** PerformanceObserver-based TTFB, FCP, LCP, CLS (session windows) and INP collection with sampling, Do-Not-Track respect, endpoint validation and beacon delivery on page hide.
- **Report sinks:** `POST /api/v1/vitals` writes to JSONL (size-rotated) or PostgreSQL (`monitoring_reports`) only when explicitly configured; roll-up and prune CLI included. No read API — telemetry is operational data, not content.
- **Error tracking:** client error boundary and global error hooks can report failures without blocking rendering.
- **Uptime:** scheduled workflow pings `/health/ready` with retry and timeout, and can call an alert webhook.
- **Build-time telemetry:** performance budgets, Lighthouse runs, link and accessibility audits are produced as reports in CI artifacts.

### Testing & quality gates

- **Unit & integration:** 627 tests across web, UI, API client, shared utilities and search; the web app is at 99.8% line coverage (enforced thresholds: 70% lines/statements/functions, 60% branches).
- **End-to-end:** 326 Playwright tests passed (36 skipped) covering navigation, language switch, search, filters in URL, gallery/lightbox, map, kings/empires, journal, reading tools, forms, errors and monitoring fail-closed behaviour; visual baselines are skipped without Docker.
- **Accessibility:** 504 axe checks (168 pages × 3 viewports) with zero violations.
- **Performance:** the byte-budget gate passes on every audited route (JS ≤ 176 KB, CSS ≤ 51 KB, HTML ≤ 60 KB, fonts ≤ 175 KB). In local throttled lab runs, desktop LCP is 0.16–0.52 s with CLS 0.000–0.001; English mobile LCP is ~1.8 s. Persian mobile pages measure 2.45–2.65 s — at or slightly above the 2.5 s target — because the 132 KB Nastaliq face (Gulzar) finishes loading after first paint on Slow-4G and reflows the Persian text (homepage CLS ≈ 0.039). These are the measured numbers, reported as they are.
- **Static export & links:** 169 HTML pages, 287 static checks, 209 design-system checks, link audit and smoke crawl of 64 pages / 392 references with zero broken references.
- **API contract:** 162 tests (152 pass, 10 database-gated skipped without a server), Schemathesis property-based fuzzing with zero failures, ranking parity fixture, migration up/down/up verification.
- **Security checks:** CSP tests (8/8), header audit, `security.txt` tests, dependency/container scanning and SBOM generation.

### Security, privacy & accessibility

- **Strict headers:** enforced CSP with `frame-src 'none'` and `script-src-attr 'none'`, `X-Content-Type-Options`, referrer policy, permissions policy and HTTPS-first templates.
- **No tracking by default:** no analytics script, no third-party embeds, no CDN, no external fonts; telemetry is opt-in and local.
- **Privacy-respecting content:** draft content is marked `noindex` until the release gate passes; the sitemap and `robots.txt` stay closed until published content and verified licences exist.
- **Accessibility target:** WCAG 2.2 AA contrast and interaction requirements, RTL-aware keyboard navigation, focus restoration in dialogs and menus, reduced-motion support and accessible alternatives for the map.

## Project structure

```text
PERSIANA/
├─ apps/
│  ├─ web/                 Next.js 16 app (App Router, static export, tests, e2e, scripts)
│  └─ api/                 FastAPI service, Alembic migrations, SQL schema, tests
├─ packages/
│  ├─ design-tokens/       single token source, contrast checks, theme families
│  ├─ ui/                  @persiana/ui components, maqam theme families, SVG library
│  ├─ fonts/               self-hosted fonts, licences, subset build pipeline
│  ├─ shared-utils/        locale, digits, Persian normalisation helpers
│  ├─ search/              ranking engine + shared parity fixtures
│  └─ api-client/          typed API client for live mode
├─ content/
│  ├─ heritage/            10 works: meta, media, facts, fa draft + en draft
│  ├─ kings/               22 kings: meta, fa.md, en.md, galleries
│  ├─ empires/             9 empires: meta, fa.md, en.md, galleries
│  └─ journal/             verified bilingual long-form article
├─ design/                 brand, moodboard, components, pages, review gates
├─ docs/                   PRD, architecture, ADRs, phase reports, covers, status
├─ scripts/                audits, release readiness, backups, art generators
├─ deploy/                 Nginx/systemd/Compose templates
├─ api/openapi.yaml        OpenAPI 3.1 contract
├─ .env.example            root template for Docker Compose and shared settings
├─ LICENSE                 MIT licence for the code and documentation
└─ .github/workflows/      10 CI, deploy, security and uptime workflows
```

## Quick start

### Prerequisites

| Tool | Version / requirement | Used for |
|---|---|---|
| Node.js | ≥ 20.9; 22 LTS recommended (`.nvmrc`) | web app, packages, build, audit scripts |
| npm | ≥ 10 (ships with Node) | workspace install and scripts |
| Python | ≥ 3.12 (API package accepts ≥ 3.11) | content validation, API, fixtures, tooling |
| Python packages | `pip install -r requirements.txt` | Pillow, PyYAML, fontTools (`brotli` optional) |
| Git | recent version | clone, commits, deploy preflight |
| Playwright Chromium | `npx playwright install chromium` | E2E tests and poster screenshots |
| Docker (optional) | Docker Engine/Desktop + Compose v2 | PostGIS integration tests, Compose stacks, visual baselines |

Run the prerequisite check first; it prints the exact fix for anything missing:

```bash
npm run doctor          # Node, npm, Python, Pillow/PyYAML/fontTools, git, optional Docker, disk, npm registry
npm run env:check       # optional: network reachability of package registries, GitHub and hosting candidates
```

### 1. Web app

```bash
git clone https://github.com/MFCAtash/PERSIANA.git
cd PERSIANA

npm install
pip install -r requirements.txt

npm run dev             # http://localhost:3000 (Persian default; English at /en/)
```

Build, verify and run the tests:

```bash
npm run content:validate:zod   # Zod content validation
npm run typecheck              # TypeScript across all workspaces
npm run lint                   # ESLint, zero-warning policy
npm run build                  # static export in apps/web/out (169 HTML pages)
npm run smoke                  # crawl the export
npm run test                   # unit/integration tests (Vitest)
npx playwright install chromium
npm run e2e                    # Playwright end-to-end on port 8099
```

To preview the production export locally: `npm run start -w @persiana/web` (serves `apps/web/out`).

`npm run first-run` runs the whole install → generated assets → lint → typecheck → test → build → smoke → perf chain and writes `docs/phase-3/first-run-report.md`; `npm run first-run:b` adds Storybook, Playwright browser install, E2E and the coverage baseline.

### 2. Backend & database (optional)

The API is optional for browsing and building the static site. It is read-only and serves only published + verified works; by default it reads `content/` with no database.

```bash
cd apps/api
pip install -e ".[dev]"
python -m pytest                                  # 152 passed, 10 database-gated skipped
uvicorn persiana_api.app:app --reload             # http://127.0.0.1:8000/docs
python -m persiana_api.seed --dry-run             # parity check without a database
```

With PostgreSQL + PostGIS (verified on PostgreSQL 18.7 + PostGIS 3.7.0):

```bash
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:5432/persiana
alembic upgrade head
python -m persiana_api.seed --database-url postgresql://postgres@127.0.0.1:5432/persiana
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://postgres@127.0.0.1:5432/persiana \
  uvicorn persiana_api.app:app --port 8000
```

On PowerShell use `$env:PERSIANA_DATABASE_URL='…'` instead of `export`. To back the web build with the live API:

```bash
# API with CORS for the static site origin
PERSIANA_CORS_ORIGINS=http://127.0.0.1:4173,http://localhost:4173 \
  uvicorn persiana_api.app:app --host 127.0.0.1 --port 8000

# Build the web app with the API source enabled
NEXT_PUBLIC_USE_API=true NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run build
```

If the API is unreachable, the build keeps its server-rendered static index and shows the offline notice. Without `NEXT_PUBLIC_USE_API=true` the API client is never requested or bundled.

### 3. Docker Compose quickstart (optional)

Copy the root template, set at least `PERSIANA_CORS_ORIGINS` (and `PERSIANA_DB_PASSWORD` for production), then start a stack:

```bash
cp .env.example .env
# edit .env: set PERSIANA_CORS_ORIGINS (and PERSIANA_DB_PASSWORD for production)

# Staging API: file-derived index, loopback-only on 127.0.0.1:8000
docker compose -f compose.staging.yml up -d --build
curl http://127.0.0.1:8000/health

# Production stack: PostgreSQL/PostGIS + API + Nginx API proxy on PERSIANA_HTTP_PORT (template: 8080)
docker compose -f compose.prod.yml up -d --build
curl http://localhost:8080/healthz
```

The static site is deployed separately (Cloudflare Pages, Netlify or `deploy/nginx/persiana.conf`); Compose runs the API in staging, and the API + database + API proxy in production. Validate the files without starting containers with `docker compose -f compose.staging.yml config` (`npm run compose:test` runs 9 offline contract checks).

> **Docker note:** Compose files, Dockerfiles and the production stack contract are validated offline, and the API, Alembic migrations, seed and PostgreSQL repository were verified against PostgreSQL 18.7 + PostGIS 3.7.0 natively. The Docker daemon was not available in the owner's build environment, so the images and Compose stacks themselves have not been built or launched there. See [Bilingual content status & honesty](#bilingual-content-status--honesty).

### Environment files

| Template | Copy to | Used by | What it configures |
|---|---|---|---|
| `.env.example` (root) | `.env` | `docker compose` | `PERSIANA_CORS_ORIGINS` and (production) `PERSIANA_DB_PASSWORD` are required; DB name/user, host port, migrations flag, rate limit, access log, report sink, optional API image tag |
| `apps/web/.env.example` | `apps/web/.env.local` | `npm run dev` / `npm run build` | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ALLOW_INDEXING=false` until the release gate passes, `NEXT_PUBLIC_USE_API=false`, `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_MOCKING`, `NEXT_PUBLIC_CONTACT_EMAIL` (empty until the mailbox exists) |
| `apps/api/.env.example` | `apps/api/.env` (load in your shell) | uvicorn, Alembic, seed, tests | `PERSIANA_REPOSITORY` (`file` or `postgres`), `PERSIANA_CORS_ORIGINS`, cache/rate-limit/log settings, optional `PERSIANA_DATABASE_URL`, report sink, DB test URL |

The API reads plain environment variables (it has no automatic `.env` loader); the header of `apps/api/.env.example` includes copy-paste loaders for PowerShell and POSIX shells. Real `.env*` files are git-ignored; only `*.env.example` templates are committed.

### Troubleshooting

- **Wrong Node version:** run `nvm use` (or `fnm use`) in the repository root; `.nvmrc` selects Node 22.
- **`npm run doctor` reports missing Python packages:** run `pip install -r requirements.txt` with the same Python that `doctor` finds.
- **`python3` not found on Windows:** use the Python launcher/path available on your machine, or the equivalent `python` command; `npm run doctor` checks both `python` and `python3`.
- **Playwright browser missing:** run `npx playwright install chromium` once before `npm run e2e` or `npm run readme:posters`.
- **Live API calls fail in the browser:** check that the API is on `NEXT_PUBLIC_API_BASE_URL`, that `/health/ready` responds, and that `PERSIANA_CORS_ORIGINS` contains the exact site origin (no trailing slash).
- **Port already in use:** dev uses `3000`, E2E uses `8099`, the local API uses `8000`, and the root template sets the production Compose proxy to `8080` (Compose's own default is `80`).
- **Poster generation:** `npm run readme:posters` screenshots `apps/web/out`, so run `npm run build` first; `npm run readme:art` regenerates the hero cover and section posters.
- **Docker not running:** everything except the containers, DB-gated API/SQL tests and visual baselines works without Docker; `npm run doctor` marks Docker as optional.

## Commands & quality gates

| Command | What it checks |
|---|---|
| `npm run doctor` | Prerequisite check (Node, npm, Python, packages, git, optional Docker, disk, registry) |
| `npm run env:check` | Local tools + network reachability report |
| `npm run first-run` | Full local verification chain; `first-run:b` adds Storybook, E2E and coverage baseline |
| `npm run typecheck` | TypeScript across every workspace |
| `npm run lint` | ESLint with zero-warning policy |
| `npm run test` | 627 unit/integration tests across 5 workspaces |
| `npm run e2e` | Playwright end-to-end suite (326 passed, 36 skipped without Docker) |
| `npm run build` | Static export (169 HTML pages) + content validation |
| `npm run a11y:audit` | 504 axe checks over 168 pages × 3 viewports |
| `npm run static:check` | Export integrity, routes, metadata, hreflang |
| `npm run ds:audit` | Design-system usage audit |
| `npm run links:audit` | Internal links and sitemap audit |
| `npm run smoke` | Crawl of 64 pages / 392 references |
| `npm run perf` / `npm run perf:lcp` | Byte-budget gate; lab LCP/CLS diagnostic (target ≤ 2.5 s, reports measured values) |
| `npm run api:test` | FastAPI test suite (162 tests, 10 DB-gated skipped without a server) |
| `npm run api:seed:dry` | API seed parity check without a database |
| `npm run compose:test` | Offline Compose/Docker contract checks |
| `npm run csp:test` / `headers:audit` / `security-txt:test` | Security header, CSP and disclosure checks |
| `npm run content:queue` / `npm run release:readiness` | Content readiness and release blockers |
| `npm run readme:art` | Rebuilds the hero cover and 12 section posters in `docs/media/covers/` |
| `npm run readme:posters` | Rebuilds the 20 page-pattern and 12 theme-family posters |

## Bilingual content status & honesty

PERSIANA separates **written** content from **verified** content, and the repository reports both honestly:

- **Heritage works (10/10 bilingual, 0/10 published):** every work has `fa.draft.md` and `en.draft.md`, but all remain `status: draft`, `verified: false`, `confidence: unverified`, with `sources: []`. The English drafts are translations of the supplied Persian drafts and are not independently fact-checked. The UI labels them as drafts and keeps them out of search indexing and the sitemap.
- **Royal archive (31/31 bilingual):** all 22 kings and 9 empires have Persian and English bodies. The English bodies are translations of the owner's Persian texts and, like the rest of the archival content, await source verification.
- **Journal (1/1 verified):** `ten-iranian-world-heritage-works` is published and verified in both languages with numbered sources.
- **Open owner items:** 0/10 works promoted to `published`, 0/109 image licences verified, 73/84 claims still open, coordinates in `content/heritage/_geo.yaml` unverified, and fixed pages (About/Privacy/Contact), contact email and final domain are owner decisions.
- **Deployment:** the full verification chain, API, migrations, seed and backup/restore drill have been run locally. Hosted staging/production deployment, Cloudflare credentials and the Docker daemon were not available in the build environment, so workflows, container builds and visual baselines have not run here; the repository marks those items as blocked rather than claiming they are done.

## Cover gallery

One hero cover, 12 section posters, 20 page-pattern posters built from real static-export screenshots, and 12 theme-family posters — 45 original pieces generated locally from PERSIANA's own palette, ornaments and bundled fonts. No external image, font or network request is used. The full collection with captions lives in [`docs/media/covers/`](docs/media/covers/README.md); open [`review.html`](docs/media/covers/review.html) locally in a browser to browse it, and regenerate with `npm run readme:art` and `npm run readme:posters`.

### Section posters

Twelve posters for the atlas, its reading room, design system, stack, accessibility, performance and operations.

| | | |
|:--:|:--:|:--:|
| [![01 — Heritage of Iran — میراث جهانی ایران](docs/media/covers/poster-01.png)](docs/media/covers/poster-01.png)<br>**01 · Heritage of Iran**<br>میراث جهانی ایران | [![02 — Persepolis — تخت جمشید](docs/media/covers/poster-02.png)](docs/media/covers/poster-02.png)<br>**02 · Persepolis**<br>تخت جمشید | [![03 — Kings of Iran — پادشاهان ایران](docs/media/covers/poster-03.png)](docs/media/covers/poster-03.png)<br>**03 · Kings of Iran**<br>پادشاهان ایران |
| [![04 — Empires & Governments — حکومت‌های ایران](docs/media/covers/poster-04.png)](docs/media/covers/poster-04.png)<br>**04 · Empires & Governments**<br>حکومت‌های ایران | [![05 — Bilingual by Design — دوزبانه، از بنیاد](docs/media/covers/poster-05.png)](docs/media/covers/poster-05.png)<br>**05 · Bilingual by Design**<br>دوزبانه، از بنیاد | [![06 — The Reading Room — اتاق خواندن](docs/media/covers/poster-06.png)](docs/media/covers/poster-06.png)<br>**06 · The Reading Room**<br>اتاق خواندن |
| [![07 — One Token Source — سیستم طراحی](docs/media/covers/poster-07.png)](docs/media/covers/poster-07.png)<br>**07 · One Token Source**<br>سیستم طراحی | [![08 — Static, Fast, Precise — فرانت‌اند](docs/media/covers/poster-08.png)](docs/media/covers/poster-08.png)<br>**08 · Static, Fast, Precise**<br>فرانت‌اند | [![09 — FastAPI & PostGIS — بک‌اند و API](docs/media/covers/poster-09.png)](docs/media/covers/poster-09.png)<br>**09 · FastAPI & PostGIS**<br>بک‌اند و API |
| [![10 — Accessible by Default — دسترسی‌پذیری](docs/media/covers/poster-10.png)](docs/media/covers/poster-10.png)<br>**10 · Accessible by Default**<br>دسترسی‌پذیری | [![11 — Budgets That Hold — کارایی](docs/media/covers/poster-11.png)](docs/media/covers/poster-11.png)<br>**11 · Budgets That Hold**<br>کارایی | [![12 — Built to Stay Up — دِو‌اوپس و پایش](docs/media/covers/poster-12.png)](docs/media/covers/poster-12.png)<br>**12 · Built to Stay Up**<br>دِو‌اوپس و پایش |

### Page-pattern posters

Real screenshots of the Persian static export (`apps/web/out`); the English edition mirrors every route. Pages 19 and 20 are three-page plates so that every route in the atlas is represented.

| | | |
|:--:|:--:|:--:|
| [![01 — Home — The Front Door — خانه — در ورودی](docs/media/covers/pages/page-01.png)](docs/media/covers/pages/page-01.png)<br>**01 · Home — The Front Door**<br>خانه — در ورودی<br>`/fa/` | [![02 — Works — Heritage Atlas — آثار — اطلس میراث](docs/media/covers/pages/page-02.png)](docs/media/covers/pages/page-02.png)<br>**02 · Works — Heritage Atlas**<br>آثار — اطلس میراث<br>`/fa/works/` | [![03 — Works — Persepolis — اثر — تخت جمشید](docs/media/covers/pages/page-03.png)](docs/media/covers/pages/page-03.png)<br>**03 · Works — Persepolis**<br>اثر — تخت جمشید<br>`/fa/works/persepolis/` |
| [![04 — Kings — Kings of Iran — پادشاهان — پادشاهان ایران](docs/media/covers/pages/page-04.png)](docs/media/covers/pages/page-04.png)<br>**04 · Kings — Kings of Iran**<br>پادشاهان — پادشاهان ایران<br>`/fa/kings/` | [![05 — King — Cyrus the Great — پادشاه — کوروش بزرگ](docs/media/covers/pages/page-05.png)](docs/media/covers/pages/page-05.png)<br>**05 · King — Cyrus the Great**<br>پادشاه — کوروش بزرگ<br>`/fa/kings/cyrus-the-great/` | [![06 — Empires — Empires & Governments — حکومت‌ها](docs/media/covers/pages/page-06.png)](docs/media/covers/pages/page-06.png)<br>**06 · Empires — Empires & Governments**<br>حکومت‌ها<br>`/fa/empires/` |
| [![07 — Empire — The Achaemenids — حکومت — هخامنشیان](docs/media/covers/pages/page-07.png)](docs/media/covers/pages/page-07.png)<br>**07 · Empire — The Achaemenids**<br>حکومت — هخامنشیان<br>`/fa/empires/achaemenid/` | [![08 — Explore — Explore the Plateau — نقشه — کاوش فلات ایران](docs/media/covers/pages/page-08.png)](docs/media/covers/pages/page-08.png)<br>**08 · Explore — Explore the Plateau**<br>نقشه — کاوش فلات ایران<br>`/fa/explore/` | [![09 — Gallery — The Image Gallery — گالری تصاویر](docs/media/covers/pages/page-09.png)](docs/media/covers/pages/page-09.png)<br>**09 · Gallery — The Image Gallery**<br>گالری تصاویر<br>`/fa/gallery/` |
| [![10 — Timeline — A Timeline of Iran — خط زمانی ایران](docs/media/covers/pages/page-10.png)](docs/media/covers/pages/page-10.png)<br>**10 · Timeline — A Timeline of Iran**<br>خط زمانی ایران<br>`/fa/timeline/` | [![11 — Dynasties — Dynasties at a Glance — دودمان‌ها در یک نگاه](docs/media/covers/pages/page-11.png)](docs/media/covers/pages/page-11.png)<br>**11 · Dynasties — Dynasties at a Glance**<br>دودمان‌ها در یک نگاه<br>`/fa/dynasties/` | [![12 — Compare — Compare the Reigns — مقایسهٔ پادشاهان](docs/media/covers/pages/page-12.png)](docs/media/covers/pages/page-12.png)<br>**12 · Compare — Compare the Reigns**<br>مقایسهٔ پادشاهان<br>`/fa/compare/` |
| [![13 — Stories — Stories from the Atlas — داستان‌های اطلس](docs/media/covers/pages/page-13.png)](docs/media/covers/pages/page-13.png)<br>**13 · Stories — Stories from the Atlas**<br>داستان‌های اطلس<br>`/fa/stories/` | [![14 — Story — The Lamassu — داستان — لاماسو](docs/media/covers/pages/page-14.png)](docs/media/covers/pages/page-14.png)<br>**14 · Story — The Lamassu**<br>داستان — لاماسو<br>`/fa/stories/persepolis-lamassu/` | [![15 — Journal — The Journal — نشریه](docs/media/covers/pages/page-15.png)](docs/media/covers/pages/page-15.png)<br>**15 · Journal — The Journal**<br>نشریه<br>`/fa/journal/` |
| [![16 — Article — Ten World Heritage Works — مقاله — ده اثر میراث جهانی](docs/media/covers/pages/page-16.png)](docs/media/covers/pages/page-16.png)<br>**16 · Article — Ten World Heritage Works**<br>مقاله — ده اثر میراث جهانی<br>`/fa/journal/ten-iranian-world-heritage-works/` | [![17 — Video — Moving Images — تصاویر متحرک](docs/media/covers/pages/page-17.png)](docs/media/covers/pages/page-17.png)<br>**17 · Video — Moving Images**<br>تصاویر متحرک<br>`/fa/video/` | [![18 — Favorites — Your Collection — مجموعهٔ شما](docs/media/covers/pages/page-18.png)](docs/media/covers/pages/page-18.png)<br>**18 · Favorites — Your Collection**<br>مجموعهٔ شما<br>`/fa/favorites/` |
| [![19 — Editorial — About & Editorial — صفحه‌های ثابت — درباره، تماس، حریم خصوصی](docs/media/covers/pages/page-19.png)](docs/media/covers/pages/page-19.png)<br>**19 · Editorial — About & Editorial**<br>صفحه‌های ثابت — درباره، تماس، حریم خصوصی<br>`/fa/about/` · `/fa/contact/` · `/fa/privacy/` | [![20 — Design — The Design System — سیستم طراحی — طراحی، ایده‌ها، آزمایشگاه](docs/media/covers/pages/page-20.png)](docs/media/covers/pages/page-20.png)<br>**20 · Design — The Design System**<br>سیستم طراحی — طراحی، ایده‌ها، آزمایشگاه<br>`/fa/design/` · `/fa/design/ideas/` · `/fa/design/lab/` |  |

### Theme-family posters

One cinematic palette, one line ornament and one four-colour strip for each of the twelve Iranian art-and-architecture theme families.

| | | |
|:--:|:--:|:--:|
| [![01 — Stone and Gold — سنگ و زر](docs/media/covers/themes/theme-01.png)](docs/media/covers/themes/theme-01.png)<br>**01 · Stone and Gold**<br>سنگ و زر<br>*Persepolis column with winged disc* | [![02 — Turquoise and Tile — فیروزه و کاشی](docs/media/covers/themes/theme-02.png)](docs/media/covers/themes/theme-02.png)<br>**02 · Turquoise and Tile**<br>فیروزه و کاشی<br>*Eight-pointed tile rosette* | [![03 — Adobe and Sun — گل و آفتاب](docs/media/covers/themes/theme-03.png)](docs/media/covers/themes/theme-03.png)<br>**03 · Adobe and Sun**<br>گل و آفتاب<br>*Chogha Zanbil ziggurat and sun* |
| [![04 — Green Calm and Stone — آرامش سبز و سنگ](docs/media/covers/themes/theme-04.png)](docs/media/covers/themes/theme-04.png)<br>**04 · Green Calm and Stone**<br>آرامش سبز و سنگ<br>*Pasargadae cypress avenue and portico* | [![05 — Relief and Cloud — سنگ‌نگاره و ابر](docs/media/covers/themes/theme-05.png)](docs/media/covers/themes/theme-05.png)<br>**05 · Relief and Cloud**<br>سنگ‌نگاره و ابر<br>*Bisotun cliff, relief panel and cloud* | [![06 — Fire and Mirror — آتش و آیینه](docs/media/covers/themes/theme-06.png)](docs/media/covers/themes/theme-06.png)<br>**06 · Fire and Mirror**<br>آتش و آیینه<br>*Takht-e Soleyman fire altar and halo* |
| [![07 — Basalt and Brick — سنگ سیاه و سرخ آجری](docs/media/covers/themes/theme-07.png)](docs/media/covers/themes/theme-07.png)<br>**07 · Basalt and Brick**<br>سنگ سیاه و سرخ آجری<br>*Armenian conical dome and pointed arches* | [![08 — Water and Mill — آب و آسیاب](docs/media/covers/themes/theme-08.png)](docs/media/covers/themes/theme-08.png)<br>**08 · Water and Mill**<br>آب و آسیاب<br>*Shushtar water wheel, arches and waves* | [![09 — Chahar Bagh — چهارباغ](docs/media/covers/themes/theme-09.png)](docs/media/covers/themes/theme-09.png)<br>**09 · Chahar Bagh**<br>چهارباغ<br>*Chahar Bagh garden plan* |
| [![10 — Mist and Green — مه و سبز](docs/media/covers/themes/theme-10.png)](docs/media/covers/themes/theme-10.png)<br>**10 · Mist and Green**<br>مه و سبز<br>*Hyrcanian forest and mist bands* | [![11 — Safavid Isfahani — اصفهانی](docs/media/covers/themes/theme-11.png)](docs/media/covers/themes/theme-11.png)<br>**11 · Safavid Isfahani**<br>اصفهانی<br>*Safavid dome, minarets and meidan arch* | [![12 — Silver and Pearl — نقره و مروارید](docs/media/covers/themes/theme-12.png)](docs/media/covers/themes/theme-12.png)<br>**12 · Silver and Pearl**<br>نقره و مروارید<br>*Sasanian pearl roundel and winged crown* |

## Fonts, licences & author

- **Fonts:** Amiri, Lateef, Gulzar, EB Garamond and Cormorant Garamond — all under the SIL Open Font License 1.1; see `packages/fonts/LICENSES.md`.
- **Code licence:** MIT — see [`LICENSE`](LICENSE). Copyright (c) 2026 MFC Atash. The MIT licence covers the source code and documentation in this repository.
- **Content and images:** heritage texts are drafts awaiting verification; image licences are tracked in `docs/phase-0/image-license-status.md` and are not yet verified. The MIT licence does not relicense photographs or third-party text and does not turn a draft into verified fact. See [`NOTICE.md`](NOTICE.md).
- **Documentation:** status in [`docs/STATUS.md`](docs/STATUS.md), architecture in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), design in [`docs/DESIGN.md`](docs/DESIGN.md), release readiness in [`docs/release/READINESS.md`](docs/release/READINESS.md), deploy preflight in [`docs/phase-9/PREFLIGHT.md`](docs/phase-9/PREFLIGHT.md).

**Author & maintainer:** [MFC Atash](https://github.com/MFCAtash) · GitHub: [MFCAtash/PERSIANA](https://github.com/MFCAtash/PERSIANA)

---

# فارسی

<p align="center">
  <img src="docs/media/covers/cover.png" alt="پرشینا — میراث پارسی، اطلس ایران" width="100%">
</p>

**میراث پارسی · اطلس ایران**  
*اطلس دوزبانه و موزه‌ای میراث جهانی ایران، پادشاهان و حکومت‌های آن.*

[English](#persiana) · [فارسی](#فارسی) · [فهرست](#فهرست) · [ویژگی‌ها](#ویژگی‌ها) · [معماری](#معماری-تمام‌پشته) · [شروع سریع](#شروع-سریع) · [مجموعهٔ جلدها](#مجموعهٔ-جلدها)

## فهرست

- [پرشینا](#پرشینا)
- [در یک نگاه](#در-یک-نگاه)
- [زبان‌ها، چارچوب‌ها و ابزارها](#زبان‌ها-چارچوب‌ها-و-ابزارها)
- [ویژگی‌ها](#ویژگی‌ها)
- [معماری تمام‌پشته](#معماری-تمام‌پشته)
- [ساختار پروژه](#ساختار-پروژه)
- [شروع سریع](#شروع-سریع)
- [فرمان‌ها و دروازه‌های کیفیت](#فرمان‌ها-و-دروازه‌های-کیفیت)
- [وضعیت محتوای دوزبانه و صداقت گزارش](#وضعیت-محتوای-دوزبانه-و-صداقت-گزارش)
- [مجموعهٔ جلدها](#مجموعهٔ-جلدها)
- [فونت‌ها، مجوزها و نویسنده](#فونت‌ها-مجوزها-و-نویسنده)
- [English](#persiana)

## پرشینا

**پرشینا (PERSIANA)** اطلسی دیجیتال و **فارسی‌محور** از میراث فرهنگی ایران است که کاملاً دوزبانه عرضه می‌شود. این پروژه آثار ثبت‌شدهٔ ایران در فهرست میراث جهانی یونسکو، آرشیو شاهان و حکومت‌های ایران، نقشهٔ فلات ایران، گالری، داستان‌ها و نشریه را در یک تجربهٔ خواندنی آرام و موزه‌ای گرد هم می‌آورد؛ تجربه‌ای که به اندازهٔ مهندسی‌اش به تایپوگرافی اهمیت می‌دهد.

محصول برای خواندن آهسته طراحی شده است: رابط فارسی (راست‌به‌چپ) به‌عنوان زبان اصلی و نسخهٔ کامل انگلیسی (چپ‌به‌راست) به‌عنوان زبان دوم، فونت‌های کلاسیک میزبانی‌شده روی خود سایت، صفحات کاملاً ایستا با بارگذاری سریع در هر جای جهان، و یک API اختیاری و فقط‌خواندنی بر پایهٔ PostgreSQL + PostGIS. هر ادعا، تصویر و مجوز به وضعیت منبع خود قابل ردیابی است و رابط کاربری صادقانه مشخص می‌کند که یک متن هنوز پیش‌نویس است.

کد این پروژه با پروانهٔ MIT منتشر شده و مخزن برای اجرا از یک کلون تمیز کامل است: بررسی پیش‌نیازها، قالب‌های محیط، راستی‌آزمایی یک‌فرمانی، فرانت‌اند Next.js 16، بک‌اند FastAPI، سیستم طراحی و توکن‌ها، فونت‌ها، موتور جست‌وجو، خط تولید محتوا، ۱۰ گردش‌کار CI و استقرار، اسکریپت‌های ممیزی، پشته‌های Docker Compose و مستندات. کد، فونت‌ها، متن‌های میراث و عکس‌ها هر یک مجوز و وضعیت تأیید جداگانه دارند — بخش [فونت‌ها، مجوزها و نویسنده](#فونت‌ها-مجوزها-و-نویسنده) را ببینید.

## در یک نگاه

| حوزه | آنچه درون پروژه است |
|---|---|
| **زبان‌ها** | فارسی (پیش‌فرض، راست‌به‌چپ) و انگلیسی (چپ‌به‌راست) — همهٔ رشته‌های رابط، مسیرها و متن‌های محتوا |
| **محتوا** | ۱۰ اثر میراث جهانی یونسکو، ۲۲ پادشاه، ۹ حکومت، ۱ مقالهٔ نشریهٔ تأییدشده و دوزبانه، داستان‌ها و گالری‌ها |
| **فرانت‌اند** | Next.js 16 با App Router، React 19، TypeScript، next-intl و خروجی کاملاً ایستا |
| **طراحی** | توکن‌های طراحی، کتابخانهٔ اجزای `@persiana/ui`، Storybook، دوازده خانوادهٔ تم و دو تم |
| **بک‌اند** | FastAPI، PostgreSQL + PostGIS (آزموده‌شده روی PostgreSQL 18.7 + PostGIS 3.7.0)، SQLAlchemy، Alembic (۱۵ جدول) و قرارداد OpenAPI 3.1 |
| **جست‌وجو** | نرمال‌سازی و رتبه‌بندی مشترک فارسی‌محور در TypeScript و Python با یک فیکسچر تطابق واحد |
| **آزمون‌ها** | ۶۲۷ آزمون واحد/یکپارچه، ۳۲۶ آزمون E2E موفق با Playwright (۳۶ نادیده)، ۵۰۴ بررسی axe، Vitest، React Testing Library، Lighthouse CI، pytest و Schemathesis |
| **عملیات** | Docker، Nginx، قالب‌های استقرار Cloudflare Pages، پشتیبان‌گیری و تمرین بازیابی، بازگردانی، پایش uptime، Trivy و SBOM |
| **شروع کار** | `npm run doctor`، `npm run first-run`، قالب‌های `.env.example`، راهنمای کامل اجرا و شروع سریع اختیاری با Docker Compose |
| **مجوز** | کد: MIT (`LICENSE`). فونت‌ها: SIL OFL 1.1. متن‌های میراث و عکس‌ها: جداگانه و تأییدنشده (`NOTICE.md`) |

## زبان‌ها، چارچوب‌ها و ابزارها

| لایه | زبان‌ها، چارچوب‌ها و کتابخانه‌ها | ابزارها |
|---|---|---|
| **وب** | TypeScript، React 19، Next.js 16 (App Router و خروجی ایستا)، next-intl، MDX + YAML + Zod، CSS Modules و توکن‌های طراحی | ESLint، Prettier، Vitest، Testing Library، Playwright، Storybook 9، sharp |
| **API** | Python 3.12+، FastAPI، Pydantic، uvicorn، psycopg، SQLAlchemy، Alembic، OpenAPI 3.1 | pytest/unittest، Schemathesis، Ruff |
| **داده** | PostgreSQL + PostGIS (آزمایش محلی روی ۱۸٫۷ + ۳٫۷٫۰؛ ایمیج Compose برابر `postgis/postgis:16-3.4`)، SQL، فایل‌های محتوای JSON/YAML | مهاجرت‌های Alembic، خط فرمان seed و تطابق، مخزن فایل به‌عنوان جایگزین |
| **جست‌وجو** | موتورهای رتبه‌بندی TypeScript و Python با یک فیکسچر مشترک (بدون وابستگی جست‌وجوی بیرونی) | `npm run search:eval`، آزمون‌های تطابق |
| **طراحی و فونت** | `@persiana/design-tokens`، `@persiana/ui`، فونت‌های فارسی (Amiri، Lateef، Gulzar) و انگلیسی (Cormorant Garamond، EB Garamond) | Storybook، اسکریپت‌های ساخت توکن/کنتراست/SVG |
| **دِو‌اوپس** | Docker، Docker Compose، Nginx، GitHub Actions، قالب‌های Cloudflare Pages، واحدهای systemd | Trivy، اسکریپت SBOM، ابزارهای پشتیبان‌گیری/بازیابی/بازگردانی، پایش uptime |
| **ممیزی‌ها** | اسکریپت‌های Node.js و Python متصل به فرمان‌های npm و CI | ممیزی ایستا، پیوند، دود، سیستم طراحی، هدرها، CSP، security.txt، دسترسی‌پذیری و بودجهٔ کارایی |

## ویژگی‌ها

1. **تجربهٔ دوزبانهٔ فارسی‌محور** — فارسی زبان اصلی است (راست‌به‌چپ، ارقام فارسی، متن سازگار با نیم‌فاصله) و انگلیسی نسخهٔ دوم کامل (چپ‌به‌راست) با مسیرها، فراداده، فونت‌ها، تاریخ‌ها و رابط محلی‌شده است. هر دو زبان یک سیستم طراحی و یک مدل محتوا دارند.
2. **اطلس میراث** — ده اثر میراث جهانی یونسکو، هر کدام با گالری اختصاصی، موقعیت روی نقشه، اعتبار تصاویر، برگهٔ واقعیت‌های ساختاریافته، خط زمانی، منابع، شعری در حاشیه و برچسب شفاف پیش‌نویس/تأییدنشده تا زمان راستی‌آزمایی.
3. **آرشیو شاهان** — بیست‌ودو پادشاه و نه حکومت/سلسله، هر کدام با تصویر جلد، گالری اختصاصی، اطلاعات دورهٔ حکومت و دودمان، خلاصه و زندگی‌نامهٔ کامل دوزبانه، شاهان مرتبط و مقایسهٔ کنار هم. تصویر هیچ شاهی با شاه دیگری جایگزین نمی‌شود.
4. **متن‌های دوزبانه** — هر اثر میراث متن پیش‌نویس فارسی و انگلیسی دارد، هر پادشاه و حکومت متن فارسی و انگلیسی دارد (۳۱ از ۳۱)، و نخستین مقالهٔ بلند نشریه به‌صورت تأییدشده و دوزبانه منتشر شده است.
5. **نقشهٔ اکتشاف** — نقشهٔ دسترس‌پذیر ایران با نشانه‌های قابل تمرکز با صفحه‌کلید، فهرست موازی مرتب، صافی‌های نوع و دوره، جزیرهٔ نقشه با بارگذاری تنبل و فضای رزروشده، مسیرهای کاروانی و پیوند به هر اثر.
6. **گالری و جعبهٔ نور** — گالری‌های تصویری واکنش‌گرا با چیدمان هنری، جعبهٔ نور دسترس‌پذیر با صفحه‌کلید، توضیح و اعتبار، و فیلتر بر اساس اثر؛ هیچ تصویری بی‌دلیل در گالری اثر دیگری ظاهر نمی‌شود.
7. **نشریه و داستان‌ها** — صفحه‌های تحریریهٔ بلند با تخمین زمان مطالعه، منابع شماره‌دار، فهرست مطالب، پیمایش هوشمند، کنترل‌های آسایش خواندن، نمای چاپ، اشتراک‌گذاری/کپی پیوند و کارت‌های Open Graph اختصاصی هر مقاله.
8. **جست‌وجو** — جست‌وجوی سراسری در آثار میراث، شاهان، حکومت‌ها، داستان‌ها و مقالات با نرمال‌سازی فارسی (ی/ي، ک/ك، نیم‌فاصله، ارقام)، تطبیق نام‌های دیگر، تحمل غلط تایپی و رتبه‌بندی هم‌ارز میان TypeScript و Python.
9. **ابزارهای اتاق خواندن** — پیشرفت مطالعه، فهرست مطالب، آسایش خواندن (اندازه و فاصلهٔ متن)، چیدمان چاپ، کپی پیوند، ناوبری قبلی/بعدی و حاشیهٔ شعر.
10. **دسترس‌پذیر به‌صورت پیش‌فرض** — پیوند پرش، نشانه‌های معنایی، حلقهٔ تمرکز دیدنی، مسیرهای صفحه‌کلید برای منو، زبانه‌ها، جعبهٔ نور، جست‌وجو و نقشه، احترام به کاهش حرکت، دروازه‌های کنتراست AA و ممیزی axe در صفحه‌ها و اندازه‌های نمایش.
11. **سیستم طراحی و سبک‌های هنری** — تم‌های مبتنی بر توکن (تیرهٔ لوکس و تحریریه) به‌همراه دوازده خانوادهٔ تم هنری-معماری ایرانی با حالت‌های سینمایی و تحریریه، دارایی‌های برند و آرایه‌های تولیدشده و مستندات Storybook برای اجزا.
12. **رسانه بدون جاسازی شخص سوم** — تصاویر واکنش‌گرای محلی، نماهای صوتی و ویدئویی با زیرنویس و اعتبار، و جزیره‌های تنبل که هندسهٔ نهایی خود را رزرو می‌کنند تا صفحه جابه‌جا نشود.
13. **ایستا‌محور با بهبود تدریجی** — خروجی تولید، مجموعه‌ای کاملاً ایستا از HTMLهای پیش‌ساخته است؛ جزیره‌های تعاملی فقط در صورت نیاز هیدراته می‌شوند. سایت بدون جاوااسکریپت کار می‌کند و در نبود API به‌نرمی افت می‌کند.
14. **API زندهٔ اختیاری** — سرویس فقط‌خواندنی FastAPI + PostGIS می‌تواند جست‌وجو، نقشه و واقعیت‌های اثر را در زمان ساخت/اجرا تأمین کند؛ در صورت قطعی، فرانت‌اند به شاخص ایستا برمی‌گردد و اعلان آفلاین نشان می‌دهد.
15. **دروازه‌های کیفیت به‌صورت کد** — بررسی نوع، لینت، آزمون واحد، E2E، ممیزی دسترسی‌پذیری، بودجه‌های Lighthouse، ممیزی پیوند، آزمون‌های CSP/هدر/security.txt، اعتبارسنجی محتوا و آمادگی انتشار همگی با فرمان‌های قابل اجرا و متصل به CI هستند.
16. **آماده برای عملیات** — پشتیبان‌گیری محتوا و پایگاه داده با تمرین بازیابی، اسکریپت بازگردانی، بررسی‌های پیش‌ازاستقرار، پایش uptime، اسکن کانتینر و تولید SBOM همراه پروژه است و به‌صورت آفلاین آزموده شده‌اند.

## معماری تمام‌پشته

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                            مرورگر (fa / en)                                  │
│   HTML ایستا + توکن‌های CSS + جزیره‌های هیدراته‌شدهٔ تدریجی                    │
└───────────────▲───────────────────────────────┬─────────────────────────────┘
                │ دارایی‌های ایستا              │ واکشی اختیاری (حالت زنده)
┌───────────────┴───────────────────────────────▼─────────────────────────────┐
│                    apps/web — خروجی ایستای Next.js 16                        │
│  App Router · next-intl · بارگذار MDX/YAML · شاخص جست‌وجو · کتابخانه‌ها       │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ packages/ui · design-tokens · fonts · shared-utils · search · client  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  تولیدکننده‌های زمان ساخت: کارت OG · تصاویر واکنش‌گرا · سند جست‌وجو · نقشهٔ سایت│
└───────────────▲───────────────────────────────────────────────┬─────────────┘
                │ رابط مخزن (Repository)                        │ قرارداد
┌───────────────┴───────────────────────────────────────────────▼─────────────┐
│                    apps/api — سرویس فقط‌خواندنی FastAPI                      │
│  OpenAPI 3.1 · تطابق رتبه‌بندی · محدودیت نرخ · شناسهٔ درخواست · گزارش دسترسی  │
│  مخزن: FileRepository (فایل‌های محتوا) │ PostgresRepository (PostGIS)        │
│  PostgreSQL + PostGIS · Alembic (۱۵ جدول) · مقصدهای گزارش اختیاری            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### معماری فرانت‌اند

- **خروجی کاملاً ایستا:** همهٔ مسیرها برای هر دو زبان پیش‌ساخته می‌شوند تا روی هر میزبان ایستا یا CDN قابل انتشار باشند. در خروجی ایستا هیچ پوستهٔ جریانی/بارگذاری نامعتبری وجود ندارد و جزیره‌های سنگین در صورت نیاز هیدراته می‌شوند.
- **لایهٔ محتوا:** فایل‌های MDX و YAML زیر `content/` در زمان ساخت با اسکیمای Zod اعتبارسنجی می‌شوند (تحمل پیش‌نویس، سخت‌گیری انتشار). همین بارگذار، صفحه‌ها، جست‌وجو، نقشه، تصاویر OG و داده‌های اولیهٔ API را تغذیه می‌کند.
- **جزیره‌های تدریجی:** جست‌وجو، نقشه، جعبهٔ نور، ابزارهای خواندن، علاقه‌مندی‌ها، نماهای صوتی/ویدئویی و بخش‌های ویترین فقط هنگام دیده‌شدن یا درخواست بارگذاری می‌شوند؛ جانگهدارها هندسهٔ نهایی را تقلید می‌کنند تا CLS محافظت شود.
- **چندزبانی:** کاتالوگ پیام‌های `next-intl` در `fa` و `en` کلیدهای یکسان دارند (۷۹۶ کلید برای هر زبان) با فراداده، نشانی‌های استاندارد، جانشین‌های hreflang و تغییر جهت راست‌به‌چپ/چپ‌به‌راست.
- **تصویر و رسانه:** تولید `srcset` واکنش‌گرا، قالب‌های مدرن، ابعاد صریح و رسانهٔ محلی؛ بدون CDN تصویر یا فونت خارجی.

### لایهٔ بک‌اند و داده

- **FastAPI** شانزده مسیر دارد: سلامت/آمادگی، فهرست و جزئیات میراث، اجزا، استان‌ها، دوره‌ها، سبک‌ها، عناصر، معماری، مقالات، نقشه، نزدیک‌ترین‌ها (PostGIS)، جست‌وجو و مسیر اختیاری vitals.
- **الگوی مخزن:** `FileRepository` شاخص مشتق از `content/` را می‌خواند و همیشه کار می‌کند؛ `PostgresRepository` از PostGIS برای فاصله، شاخص‌های GIN/trigram و بردار جست‌وجو استفاده می‌کند. در صورت قطعی پایگاه داده، سرویس هشدار ثبت می‌کند و به فایل‌ها برمی‌گردد.
- **پایگاه داده:** PostgreSQL + PostGIS با ۱۵ جدول (۱۴ جدول محتوا + `monitoring_reports`)؛ مهاجرت‌های Alembic در چرخهٔ ارتقا → تنزل → ارتقا آزموده شده‌اند؛ داده‌ریزی تکرارپذیر و آزمون‌های تطابق با شاخص فایل. داده‌ریزی، مهاجرت‌ها و مخزن PostGIS به‌صورت بومی روی PostgreSQL 18.7 + PostGIS 3.7.0 آزموده شده‌اند و `compose.prod.yml` ایمیج `postgis/postgis:16-3.4` را تثبیت می‌کند.
- **قرارداد و رتبه‌بندی:** فایل `api/openapi.yaml` عیناً سرو می‌شود؛ فازینگ Schemathesis بدون خطا است؛ رتبه‌بندهای Python و TypeScript یک فیکسچر مشترک دارند تا نتایج جست‌وجو در حالت ایستا و زنده یکسان باشد.
- **سخت‌سازی عملیاتی:** محدودیت نرخ پنجرهٔ ثابت، `X-Request-ID`، گزارش دسترسی ساختاریافته، پاسخ‌های ETag/304، فهرست مجاز CORS و مسیرهای پایش با رویکرد بسته در خطا.

### رابط و تجربهٔ کاربری و سیستم طراحی

- **اول توکن‌ها:** رنگ، تایپوگرافی، فاصله، گردی، سایه، حرکت و قواعد کنتراست از یک منبع JSON به CSS و پریست‌های Tailwind کامپایل می‌شوند. تم تیره مشکی پارسی و ذغالی را با طلای عتیقه، شامپاین و لاجورد عمیق می‌آمیزد؛ تم تحریریه از عاج، کتان و مرکب طلایی استفاده می‌کند.
- **خانواده‌های تم مقام:** دوازده پالت هنری-معماری ایرانی به هر صفحه حال‌وهوای رنگ و آرایهٔ ویژهٔ خود می‌دهد و در همان حال قراردادهای یکسان اجزا حفظ می‌شود.
- **اجزای دسترس‌پذیر:** دکمه‌ها، فرم‌ها، ناوبری، دیالوگ‌ها، زبانه‌ها، جعبهٔ نور، خط زمانی، نماهای صوتی/ویدئویی و کارت‌ها کاملاً با صفحه‌کلید کار می‌کنند، برای صفحه‌خوان برچسب دارند و در Storybook مستند شده‌اند.
- **تایپوگرافی فارسی:** Amiri برای نمایش و خواندن باشکوه، Lateef برای رابط فشرده و Gulzar برای جلوه‌های نستعلیق؛ انگلیسی با Cormorant Garamond و EB Garamond. فونت‌ها محلی، زیرمجموعه‌سازی‌شده و با پیش‌بارگذاری محدود به بودجه هستند.
- **حرکت با خویشتن‌داری:** انتقال‌های ملایم نمایش و خواندن به `prefers-reduced-motion` احترام می‌گذارند؛ بدون پخش خودکار رسانه و بدون پوشش‌های مزاحم.

### دِو‌اوپس و تحویل

- **CI:** گردش‌کار `ci.yml` بررسی نوع، لینت، آزمون واحد، اعتبارسنجی محتوا و ساخت را اجرا می‌کند؛ `api.yml` مجموعهٔ Python و قرارداد را می‌آزماید؛ `security.yml`، `container-scan.yml`، `phase0-checks.yml` و `uptime.yml` امنیت، وابستگی‌ها، پیش‌نیازها و دسترس‌پذیری را پوشش می‌دهند.
- **قالب‌های استقرار:** گردش‌کارهای `deploy-preview.yml`، `deploy-staging.yml` و `deploy-production.yml` در صورت وجود متغیرها و رازهای لازم، ساخت، دروازه‌های انتشار، ممیزی خروجی و انتشار روی Cloudflare Pages را انجام می‌دهند؛ `deploy-storybook.yml` کاتالوگ اجزا را منتشر می‌کند.
- **کانتینرها:** Dockerfileهای چندمرحله‌ای و `compose.staging.yml` / `compose.prod.yml` با Nginx، PostgreSQL + PostGIS و بررسی سلامت؛ پیکربندی به‌صورت آفلاین اعتبارسنجی شده است.
- **پشتیبان‌گیری، بازیابی و بازگردانی:** پشتیبان محتوا/پایگاه داده با فهرست SHA-256 و سیاست نگهداری، تمرین واقعی پشتیبان/بازیابی، فایل‌های تایمر systemd سرور، اسکریپت بازگردانی و پیش‌بررسی فقط‌خواندنی استقرار با ۱۸ بررسی.

### پایش و مشاهده‌پذیری

- **Web Vitals (اختیاری):** جمع‌آوری TTFB، FCP، LCP، CLS (پنجره‌های نشست) و INP با PerformanceObserver، نمونه‌برداری، احترام به Do-Not-Track، اعتبارسنجی نقطهٔ پایانی و ارسال با beacon هنگام پنهان‌شدن صفحه.
- **مقصدهای گزارش:** `POST /api/v1/vitals` فقط در صورت پیکربندی صریح، گزارش را در JSONL (چرخشی بر اساس حجم) یا PostgreSQL (`monitoring_reports`) می‌نویسد؛ ابزار خط فرمان برای تجمیع و پاک‌سازی موجود است. هیچ API خواندنی وجود ندارد — تله‌متری دادهٔ عملیاتی است، نه محتوا.
- **ردیابی خطا:** مرز خطای کلاینت و قلاب‌های خطای سراسری می‌توانند شکست‌ها را بدون توقف نمایش گزارش کنند.
- **Uptime:** گردش‌کار زمان‌بندی‌شده با تلاش مجدد و مهلت، `/health/ready` را بررسی می‌کند و می‌تواند webhook هشدار را صدا بزند.
- **تله‌متری زمان ساخت:** بودجه‌های کارایی، اجرای Lighthouse و ممیزی‌های پیوند و دسترسی‌پذیری به‌صورت گزارش در خروجی CI تولید می‌شوند.

### آزمون‌ها و دروازه‌های کیفیت

- **واحد و یکپارچه:** ۶۲۷ آزمون در وب، رابط کاربری، کلاینت API، ابزارهای مشترک و جست‌وجو؛ پوشش خطوط وب ۹۹٫۸٪ است (آستانه‌های اجباری: ۷۰٪ خطوط/دستورها/توابع و ۶۰٪ شاخه‌ها).
- **انتها‌به‌انتها:** ۳۲۶ آزمون Playwright با موفقیت اجرا شد (۳۶ آزمون نادیده) و ناوبری، تغییر زبان، جست‌وجو، فیلتر در نشانی، گالری/جعبهٔ نور، نقشه، شاهان/حکومت‌ها، نشریه، ابزارهای خواندن، فرم‌ها، خطاها و رفتار بستهٔ پایش را پوشش می‌دهد؛ مبناهای بصری بدون Docker نادیده گرفته می‌شوند.
- **دسترسی‌پذیری:** ۵۰۴ بررسی axe (۱۶۸ صفحه × ۳ اندازهٔ نمایش) با صفر تخلف.
- **کارایی:** دروازهٔ بودجهٔ بایت در همهٔ مسیرهای ممیزی‌شده پاس می‌شود (JS ≤ ۱۷۶ کیلوبایت، CSS ≤ ۵۱ کیلوبایت، HTML ≤ ۶۰ کیلوبایت، فونت‌ها ≤ ۱۷۵ کیلوبایت). در اجراهای آزمایشگاهی محلی با محدودسازی شبکه، LCP دسکتاپ ۰٫۱۶ تا ۰٫۵۲ ثانیه با CLS ۰٫۰۰۰ تا ۰٫۰۰۱ است و LCP موبایل انگلیسی حدود ۱٫۸ ثانیه. صفحه‌های موبایل فارسی ۲٫۴۵ تا ۲٫۶۵ ثانیه اندازه‌گیری می‌شوند — روی هدف ۲٫۵ ثانیه یا کمی بالاتر از آن — چون فونت نستعلیق (Gulzar) با ۱۳۲ کیلوبایت در Slow-4G پس از نخستین رنگ‌آمیزی می‌رسد و متن فارسی را بازچیدمان می‌کند (CLS صفحهٔ اصلی حدود ۰٫۰۳۹). این‌ها اعداد واقعی اندازه‌گیری‌شده‌اند و همان‌گونه گزارش شده‌اند.
- **خروجی ایستا و پیوندها:** ۱۶۹ صفحهٔ HTML، ۲۸۷ بررسی ایستا، ۲۰۹ بررسی سیستم طراحی، ممیزی پیوند و خزش دود ۶۴ صفحه با صفر ارجاع شکسته.
- **قرارداد API:** ۱۶۲ آزمون (۱۵۲ موفق و ۱۰ آزمون وابسته به پایگاه داده بدون سرور نادیده گرفته می‌شوند)، فازینگ ویژگی‌محور Schemathesis بدون خطا، فیکسچر تطابق رتبه‌بندی و آزمون ارتقا/تنزل/ارتقای مهاجرت‌ها.
- **بررسی‌های امنیتی:** آزمون‌های CSP (۸ از ۸)، ممیزی هدر، آزمون‌های `security.txt`، اسکن وابستگی/کانتینر و تولید SBOM.

### امنیت، حریم خصوصی و دسترسی‌پذیری

- **هدرهای سخت‌گیرانه:** CSP اجباری با `frame-src 'none'` و `script-src-attr 'none'`، `X-Content-Type-Options`، سیاست ارجاع، سیاست مجوزها و قالب‌های HTTPS-first.
- **بدون ردیابی به‌صورت پیش‌فرض:** بدون اسکریپت تحلیلی، بدون جاسازی شخص سوم، بدون CDN و بدون فونت خارجی؛ تله‌متری اختیاری و محلی است.
- **محتوای حامی حریم خصوصی:** محتوای پیش‌نویس تا عبور از دروازهٔ انتشار `noindex` است؛ نقشهٔ سایت و `robots.txt` تا انتشار محتوای تأییدشده و مجوزهای راستی‌آزمایی‌شده بسته می‌مانند.
- **هدف دسترسی‌پذیری:** الزامات کنتراست و تعامل WCAG 2.2 AA، ناوبری صفحه‌کلید سازگار با راست‌به‌چپ، بازگرداندن تمرکز در دیالوگ‌ها و منوها، پشتیبانی از کاهش حرکت و جایگزین‌های دسترس‌پذیر برای نقشه.

## ساختار پروژه

```text
PERSIANA/
├─ apps/
│  ├─ web/                 برنامهٔ Next.js 16 (App Router، خروجی ایستا، آزمون‌ها، e2e، اسکریپت‌ها)
│  └─ api/                 سرویس FastAPI، مهاجرت‌های Alembic، اسکیمای SQL، آزمون‌ها
├─ packages/
│  ├─ design-tokens/       منبع واحد توکن‌ها، بررسی کنتراست، خانواده‌های تم
│  ├─ ui/                  اجزای @persiana/ui، خانواده‌های تم مقام، کتابخانهٔ SVG
│  ├─ fonts/               فونت‌های محلی، مجوزها، خط تولید زیرمجموعه‌سازی
│  ├─ shared-utils/        کمک‌کننده‌های زبان، ارقام و نرمال‌سازی فارسی
│  ├─ search/              موتور رتبه‌بندی + فیکسچرهای تطابق مشترک
│  └─ api-client/          کلاینت تایپ‌دار API برای حالت زنده
├─ content/
│  ├─ heritage/            ۱۰ اثر: فراداده، رسانه، facts، پیش‌نویس fa و پیش‌نویس en
│  ├─ kings/               ۲۲ پادشاه: فراداده، fa.md، en.md و گالری‌ها
│  ├─ empires/             ۹ حکومت: فراداده، fa.md، en.md و گالری‌ها
│  └─ journal/             مقالهٔ بلند تأییدشده و دوزبانه
├─ design/                 برند، مودبورد، اجزا، صفحه‌ها، دروازه‌های بازبینی
├─ docs/                   PRD، معماری، ADRها، گزارش فازها، جلدها، وضعیت
├─ scripts/                ممیزی‌ها، آمادگی انتشار، پشتیبان‌گیری، تولید جلدها و پوسترها
├─ deploy/                 قالب‌های Nginx/systemd/Compose
├─ api/openapi.yaml        قرارداد OpenAPI 3.1
├─ .env.example            قالب ریشه برای Docker Compose و تنظیمات مشترک
├─ LICENSE                 پروانهٔ MIT برای کد و مستندات
└─ .github/workflows/      ۱۰ گردش‌کار CI، استقرار، امنیت و uptime
```

## شروع سریع

### پیش‌نیازها

| ابزار | نسخه / نیازمندی | برای چه کاری |
|---|---|---|
| Node.js | ۲۰٫۹ به بالا؛ پیشنهاد ۲۲ LTS (`.nvmrc`) | برنامهٔ وب، بسته‌ها، ساخت و اسکریپت‌های ممیزی |
| npm | ۱۰ به بالا (همراه Node) | نصب ورک‌اسپیس و اجرای فرمان‌ها |
| Python | ۳٫۱۲ به بالا (بستهٔ API از ۳٫۱۱ به بالا) | اعتبارسنجی محتوا، API، فیکسچرها و ابزارها |
| بسته‌های Python | `pip install -r requirements.txt` | Pillow، PyYAML، fontTools (`brotli` اختیاری) |
| Git | نسخهٔ جدید | کلون، کامیت و پیش‌بررسی استقرار |
| Chromium برای Playwright | `npx playwright install chromium` | آزمون‌های E2E و اسکرین‌شات پوسترها |
| Docker (اختیاری) | Docker Engine/Desktop + Compose v2 | آزمون‌های یکپارچهٔ PostGIS، پشته‌های Compose و مبناهای بصری |

ابتدا بررسی پیش‌نیازها را اجرا کنید؛ برای هر مورد کمبود، راه‌حل دقیق را چاپ می‌کند:

```bash
npm run doctor          # Node، npm، Python، Pillow/PyYAML/fontTools، git، Docker اختیاری، دیسک و رجیستری npm
npm run env:check       # اختیاری: دسترسی شبکه به رجیستری‌ها، GitHub و میزبان‌های نامزد
```

### ۱. برنامهٔ وب

```bash
git clone https://github.com/MFCAtash/PERSIANA.git
cd PERSIANA

npm install
pip install -r requirements.txt

npm run dev             # http://localhost:3000 — فارسی پیش‌فرض؛ انگلیسی در /en/
```

ساخت، بررسی و اجرای آزمون‌ها:

```bash
npm run content:validate:zod   # اعتبارسنجی محتوا با Zod
npm run typecheck              # TypeScript در همهٔ ورک‌اسپیس‌ها
npm run lint                   # ESLint با سیاست صفر هشدار
npm run build                  # خروجی ایستا در apps/web/out (۱۶۹ صفحهٔ HTML)
npm run smoke                  # خزش خروجی ایستا
npm run test                   # آزمون‌های واحد/یکپارچه (Vitest)
npx playwright install chromium
npm run e2e                    # آزمون انتها‌به‌انتهای Playwright روی پورت 8099
```

برای دیدن پیش‌نمایش خروجی تولید به‌صورت محلی: `npm run start -w @persiana/web` (سرو `apps/web/out`).

`npm run first-run` کل زنجیرهٔ نصب → دارایی‌های تولیدشده → لینت → بررسی نوع → آزمون → ساخت → دود → کارایی را اجرا می‌کند و `docs/phase-3/first-run-report.md` را می‌نویسد؛ `npm run first-run:b` استوری‌بوک، نصب مرورگر Playwright، E2E و مبنای پوشش را هم اضافه می‌کند.

### ۲. بک‌اند و پایگاه داده (اختیاری)

API برای مرور و ساخت سایت ایستا اختیاری است. فقط‌خواندنی است و تنها آثار منتشرشده و تأییدشده را سرو می‌کند؛ به‌صورت پیش‌فرض از `content/` می‌خواند و به پایگاه داده نیازی ندارد.

```bash
cd apps/api
pip install -e ".[dev]"
python -m pytest                                  # ۱۵۲ موفق، ۱۰ آزمون وابسته به پایگاه داده نادیده
uvicorn persiana_api.app:app --reload             # http://127.0.0.1:8000/docs
python -m persiana_api.seed --dry-run             # بررسی تطابق بدون پایگاه داده
```

با PostgreSQL + PostGIS (آزموده‌شده روی PostgreSQL 18.7 + PostGIS 3.7.0):

```bash
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:5432/persiana
alembic upgrade head
python -m persiana_api.seed --database-url postgresql://postgres@127.0.0.1:5432/persiana
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://postgres@127.0.0.1:5432/persiana \
  uvicorn persiana_api.app:app --port 8000
```

در PowerShell به‌جای `export` از `$env:PERSIANA_DATABASE_URL='…'` استفاده کنید. برای اینکه ساخت وب از API زنده تغذیه کند:

```bash
# API با CORS برای مبدأ سایت ایستا
PERSIANA_CORS_ORIGINS=http://127.0.0.1:4173,http://localhost:4173 \
  uvicorn persiana_api.app:app --host 127.0.0.1 --port 8000

# ساخت وب با فعال‌سازی منبع API
NEXT_PUBLIC_USE_API=true NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run build
```

اگر API در دسترس نباشد، برنامه شاخص ایستای سمت سرور را نگه می‌دارد و اعلان آفلاین نشان می‌دهد. بدون `NEXT_PUBLIC_USE_API=true` کلاینت API هرگز درخواست یا بسته‌بندی نمی‌شود.

### ۳. شروع سریع با Docker Compose (اختیاری)

قالب ریشه را کپی کنید، دست‌کم `PERSIANA_CORS_ORIGINS` (و برای تولید `PERSIANA_DB_PASSWORD`) را تنظیم کنید و سپس پشته را بالا بیاورید:

```bash
cp .env.example .env
# ویرایش .env: PERSIANA_CORS_ORIGINS (و برای تولید PERSIANA_DB_PASSWORD) را تنظیم کنید

# API مرحلهٔ staging: شاخص مشتق از فایل، فقط روی loopback در 127.0.0.1:8000
docker compose -f compose.staging.yml up -d --build
curl http://127.0.0.1:8000/health

# پشتهٔ تولید: PostgreSQL/PostGIS + API + پروکسی Nginx برای API روی PERSIANA_HTTP_PORT (قالب: 8080)
docker compose -f compose.prod.yml up -d --build
curl http://localhost:8080/healthz
```

سایت ایستا جداگانه مستقر می‌شود (Cloudflare Pages، Netlify یا `deploy/nginx/persiana.conf`)؛ Compose در staging فقط API و در تولید API، پایگاه داده و پروکسی API را اجرا می‌کند. اعتبارسنجی فایل‌ها بدون اجرای کانتینر: `docker compose -f compose.staging.yml config` (فرمان `npm run compose:test` ۹ بررسی آفلاین قرارداد را اجرا می‌کند).

> **یادداشت Docker:** فایل‌های Compose، Dockerfileها و قرارداد پشتهٔ تولید به‌صورت آفلاین اعتبارسنجی شده‌اند و API، مهاجرت‌های Alembic، داده‌ریزی و مخزن Postgres روی PostgreSQL 18.7 + PostGIS 3.7.0 به‌صورت بومی آزموده شده‌اند. دیمن Docker در محیط ساخت مالک در دسترس نبود، بنابراین خودِ ایمیج‌ها و پشته‌های Compose در آن محیط ساخته یا اجرا نشده‌اند. بخش [وضعیت محتوای دوزبانه و صداقت گزارش](#وضعیت-محتوای-دوزبانه-و-صداقت-گزارش) را ببینید.

### فایل‌های محیط

| قالب | کپی به | مصرف‌کننده | چه چیزی را تنظیم می‌کند |
|---|---|---|---|
| `.env.example` (ریشه) | `.env` | `docker compose` | `PERSIANA_CORS_ORIGINS` و (در تولید) `PERSIANA_DB_PASSWORD` اجباری‌اند؛ نام/کاربر پایگاه داده، پورت میزبان، پرچم مهاجرت، محدودیت نرخ، گزارش دسترسی، مقصد گزارش و برچسب اختیاری ایمیج API |
| `apps/web/.env.example` | `apps/web/.env.local` | `npm run dev` / `npm run build` | `NEXT_PUBLIC_SITE_URL`، `NEXT_PUBLIC_ALLOW_INDEXING=false` تا عبور از دروازهٔ انتشار، `NEXT_PUBLIC_USE_API=false`، `NEXT_PUBLIC_API_BASE_URL`، `NEXT_PUBLIC_API_MOCKING` و `NEXT_PUBLIC_CONTACT_EMAIL` (تا وجود صندوق پست خالی) |
| `apps/api/.env.example` | `apps/api/.env` (در شل بارگذاری کنید) | uvicorn، Alembic، seed و آزمون‌ها | `PERSIANA_REPOSITORY` (`file` یا `postgres`)، `PERSIANA_CORS_ORIGINS`، تنظیمات کش/نرخ/گزارش، `PERSIANA_DATABASE_URL` اختیاری، مقصد گزارش و نشانی پایگاه دادهٔ آزمون |

API متغیرهای محیطی ساده می‌خواند (بارگذار خودکار `.env` ندارد)؛ سرآیند `apps/api/.env.example` دستورهای آمادهٔ بارگذاری برای PowerShell و شل‌های POSIX دارد. فایل‌های واقعی `.env*` در گیت نادیده گرفته می‌شوند و فقط قالب‌های `*.env.example` کامیت می‌شوند.

### رفع اشکال

- **نسخهٔ اشتباه Node:** در ریشهٔ مخزن `nvm use` (یا `fnm use`) را اجرا کنید؛ `.nvmrc` نسخهٔ ۲۲ را انتخاب می‌کند.
- **کمبود بسته‌های Python در `npm run doctor`:** با همان Pythonی که `doctor` پیدا می‌کند `pip install -r requirements.txt` را اجرا کنید.
- **پیدا نشدن `python3` در ویندوز:** از مفسر/مسیر Python موجود روی سیستم یا فرمان معادل `python` استفاده کنید؛ `npm run doctor` هر دو `python` و `python3` را بررسی می‌کند.
- **نبود مرورگر Playwright:** پیش از `npm run e2e` یا `npm run readme:posters` یک‌بار `npx playwright install chromium` را اجرا کنید.
- **خطای فراخوانی API زنده در مرورگر:** مطمئن شوید API روی `NEXT_PUBLIC_API_BASE_URL` است، `/health/ready` پاسخ می‌دهد و `PERSIANA_CORS_ORIGINS` دقیقاً مبدأ سایت را دارد (بدون اسلش انتهایی).
- **اشغال بودن پورت:** توسعه `3000`، E2E روی `8099`، API محلی `8000` است و قالب ریشه پورت پروکسی تولید Compose را `8080` می‌گذارد (پیش‌فرض خود Compose برابر `80` است).
- **تولید پوسترها:** `npm run readme:posters` از `apps/web/out` اسکرین‌شات می‌گیرد؛ ابتدا `npm run build` را اجرا کنید. `npm run readme:art` کاور اصلی و پوسترهای بخش‌ها را بازمی‌سازد.
- **اجرا نبودن Docker:** همه‌چیز به‌جز کانتینرها، آزمون‌های پایگاه‌داده‌ای و مبناهای بصری بدون Docker کار می‌کند؛ `npm run doctor` Docker را اختیاری علامت می‌زند.

## فرمان‌ها و دروازه‌های کیفیت

| فرمان | چه چیزی را بررسی می‌کند |
|---|---|
| `npm run doctor` | بررسی پیش‌نیازها (Node، npm، Python، بسته‌ها، git، Docker اختیاری، دیسک، رجیستری) |
| `npm run env:check` | گزارش ابزارهای محلی و دسترسی شبکه |
| `npm run first-run` | زنجیرهٔ کامل راستی‌آزمایی محلی؛ `first-run:b` استوری‌بوک، E2E و مبنای پوشش را اضافه می‌کند |
| `npm run typecheck` | TypeScript در همهٔ ورک‌اسپیس‌ها |
| `npm run lint` | ESLint با سیاست صفر هشدار |
| `npm run test` | ۶۲۷ آزمون واحد/یکپارچه در ۵ ورک‌اسپیس |
| `npm run e2e` | مجموعهٔ انتها‌به‌انتهای Playwright (۳۲۶ موفق، ۳۶ نادیده بدون Docker) |
| `npm run build` | خروجی ایستا (۱۶۹ صفحهٔ HTML) + اعتبارسنجی محتوا |
| `npm run a11y:audit` | ۵۰۴ بررسی axe روی ۱۶۸ صفحه × ۳ اندازهٔ نمایش |
| `npm run static:check` | یکپارچگی خروجی، مسیرها، فراداده و hreflang |
| `npm run ds:audit` | ممیزی استفاده از سیستم طراحی |
| `npm run links:audit` | ممیزی پیوندهای داخلی و نقشهٔ سایت |
| `npm run smoke` | خزش ۶۴ صفحه / ۳۹۲ ارجاع |
| `npm run perf` / `npm run perf:lcp` | دروازهٔ بودجهٔ بایت؛ سنجش تشخیصی LCP/CLS آزمایشگاهی (هدف ≤ ۲٫۵ ثانیه، گزارش مقدار اندازه‌گیری‌شده) |
| `npm run api:test` | مجموعهٔ آزمون FastAPI (۱۶۲ آزمون، ۱۰ آزمون وابسته به پایگاه داده بدون سرور نادیده) |
| `npm run api:seed:dry` | بررسی تطابق داده‌ریزی API بدون پایگاه داده |
| `npm run compose:test` | بررسی‌های آفلاین قرارداد Compose/Docker |
| `npm run csp:test` / `headers:audit` / `security-txt:test` | بررسی هدرهای امنیتی، CSP و افشای مسئولانه |
| `npm run content:queue` / `npm run release:readiness` | آمادگی محتوا و موانع انتشار |
| `npm run readme:art` | بازسازی کاور اصلی و ۱۲ پوستر بخش‌ها در `docs/media/covers/` |
| `npm run readme:posters` | بازسازی ۲۰ پوستر الگوی صفحه و ۱۲ پوستر خانوادهٔ تم |

## وضعیت محتوای دوزبانه و صداقت گزارش

پرشینا محتوای **نوشته‌شده** را از محتوای **تأییدشده** جدا می‌کند و هر دو را صادقانه گزارش می‌دهد:

- **آثار میراث (۱۰ از ۱۰ دوزبانه، ۰ از ۱۰ منتشرشده):** هر اثر `fa.draft.md` و `en.draft.md` دارد، اما همه هنوز `status: draft`، `verified: false`، `confidence: unverified` و `sources: []` هستند. پیش‌نویس‌های انگلیسی ترجمهٔ پیش‌نویس‌های فارسی دریافتی‌اند و مستقلاً راستی‌آزمایی نشده‌اند. رابط کاربری آن‌ها را پیش‌نویس برچسب می‌زند و از ایندکس جست‌وجو و نقشهٔ سایت بیرون نگه می‌دارد.
- **آرشیو شاهان (۳۱ از ۳۱ دوزبانه):** هر ۲۲ پادشاه و ۹ حکومت متن فارسی و انگلیسی دارند. متن‌های انگلیسی ترجمهٔ متن‌های فارسی مالک‌اند و مانند بقیهٔ محتوای آرشیوی در انتظار راستی‌آزمایی منابع‌اند.
- **نشریه (۱ از ۱ تأییدشده):** مقالهٔ `ten-iranian-world-heritage-works` به‌صورت تأییدشده و دوزبانه با منابع شماره‌دار منتشر شده است.
- **موارد باز متعلق به مالک:** ۰ از ۱۰ اثر به `published` ارتقا یافته، ۰ از ۱۰۹ مجوز تصویر تأیید شده، ۷۳ از ۸۴ ادعا باز است، مختصات در `content/heritage/_geo.yaml` تأییدنشده است و صفحه‌های ثابت (دربارهٔ ما/حریم خصوصی/تماس)، ایمیل تماس و دامنهٔ نهایی تصمیم مالک‌اند.
- **استقرار:** زنجیرهٔ کامل تأیید، API، مهاجرت‌ها، داده‌ریزی و تمرین پشتیبان/بازیابی به‌صورت محلی اجرا شده‌اند. استقرار میزبانی‌شدهٔ staging/production، اعتبارنامه‌های Cloudflare و دیمن Docker در محیط ساخت در دسترس نبودند؛ بنابراین گردش‌کارها، ساخت کانتینرها و مبناهای بصری این‌جا اجرا نشده‌اند و مخزن این موارد را «مسدود» علامت می‌زند، نه «انجام‌شده».

## مجموعهٔ جلدها

یک کاور اصلی، ۱۲ پوستر بخش‌ها، ۲۰ پوستر الگوی صفحه از اسکرین‌شات واقعی خروجی ایستا، و ۱۲ پوستر خانوادهٔ تم — ۴۵ اثر اصلی که به‌صورت محلی از پالت، آرایه‌ها و فونت‌های خود پرشینا ساخته شده‌اند. هیچ تصویر، فونت یا درخواست شبکهٔ خارجی استفاده نشده است. مجموعهٔ کامل با توضیح هر اثر در [`docs/media/covers/`](docs/media/covers/README.md) قرار دارد؛ برای مرور آفلاین، فایل [`review.html`](docs/media/covers/review.html) را در مرورگر باز کنید و با `npm run readme:art` و `npm run readme:posters` بازسازی کنید.

### پوسترهای بخش‌ها

دوازده پوستر برای اطلس، اتاق خواندن، سیستم طراحی، پشتهٔ فنی، دسترسی‌پذیری، کارایی و عملیات.

| | | |
|:--:|:--:|:--:|
| [![۰۱ — میراث جهانی ایران — Heritage of Iran](docs/media/covers/poster-01.png)](docs/media/covers/poster-01.png)<br>**۰۱ · میراث جهانی ایران**<br>Heritage of Iran | [![۰۲ — تخت جمشید — Persepolis](docs/media/covers/poster-02.png)](docs/media/covers/poster-02.png)<br>**۰۲ · تخت جمشید**<br>Persepolis | [![۰۳ — پادشاهان ایران — Kings of Iran](docs/media/covers/poster-03.png)](docs/media/covers/poster-03.png)<br>**۰۳ · پادشاهان ایران**<br>Kings of Iran |
| [![۰۴ — حکومت‌های ایران — Empires & Governments](docs/media/covers/poster-04.png)](docs/media/covers/poster-04.png)<br>**۰۴ · حکومت‌های ایران**<br>Empires & Governments | [![۰۵ — دوزبانه، از بنیاد — Bilingual by Design](docs/media/covers/poster-05.png)](docs/media/covers/poster-05.png)<br>**۰۵ · دوزبانه، از بنیاد**<br>Bilingual by Design | [![۰۶ — اتاق خواندن — The Reading Room](docs/media/covers/poster-06.png)](docs/media/covers/poster-06.png)<br>**۰۶ · اتاق خواندن**<br>The Reading Room |
| [![۰۷ — سیستم طراحی — One Token Source](docs/media/covers/poster-07.png)](docs/media/covers/poster-07.png)<br>**۰۷ · سیستم طراحی**<br>One Token Source | [![۰۸ — فرانت‌اند — Static, Fast, Precise](docs/media/covers/poster-08.png)](docs/media/covers/poster-08.png)<br>**۰۸ · فرانت‌اند**<br>Static, Fast, Precise | [![۰۹ — بک‌اند و API — FastAPI & PostGIS](docs/media/covers/poster-09.png)](docs/media/covers/poster-09.png)<br>**۰۹ · بک‌اند و API**<br>FastAPI & PostGIS |
| [![۱۰ — دسترسی‌پذیری — Accessible by Default](docs/media/covers/poster-10.png)](docs/media/covers/poster-10.png)<br>**۱۰ · دسترسی‌پذیری**<br>Accessible by Default | [![۱۱ — کارایی — Budgets That Hold](docs/media/covers/poster-11.png)](docs/media/covers/poster-11.png)<br>**۱۱ · کارایی**<br>Budgets That Hold | [![۱۲ — دِو‌اوپس و پایش — Built to Stay Up](docs/media/covers/poster-12.png)](docs/media/covers/poster-12.png)<br>**۱۲ · دِو‌اوپس و پایش**<br>Built to Stay Up |

### پوسترهای الگوی صفحه

تصویر واقعی صفحه‌های فارسی از خروجی ایستا (`apps/web/out`)؛ نسخهٔ انگلیسی همهٔ مسیرها را آینه می‌کند. صفحه‌های ۱۹ و ۲۰ سه‌صفحه‌ای هستند تا همهٔ مسیرهای سایت پوشش داده شوند.

| | | |
|:--:|:--:|:--:|
| [![۰۱ — خانه — در ورودی — Home — The Front Door](docs/media/covers/pages/page-01.png)](docs/media/covers/pages/page-01.png)<br>**۰۱ · خانه — در ورودی**<br>Home — The Front Door<br>`/fa/` | [![۰۲ — آثار — اطلس میراث — Works — Heritage Atlas](docs/media/covers/pages/page-02.png)](docs/media/covers/pages/page-02.png)<br>**۰۲ · آثار — اطلس میراث**<br>Works — Heritage Atlas<br>`/fa/works/` | [![۰۳ — اثر — تخت جمشید — Works — Persepolis](docs/media/covers/pages/page-03.png)](docs/media/covers/pages/page-03.png)<br>**۰۳ · اثر — تخت جمشید**<br>Works — Persepolis<br>`/fa/works/persepolis/` |
| [![۰۴ — پادشاهان — پادشاهان ایران — Kings — Kings of Iran](docs/media/covers/pages/page-04.png)](docs/media/covers/pages/page-04.png)<br>**۰۴ · پادشاهان — پادشاهان ایران**<br>Kings — Kings of Iran<br>`/fa/kings/` | [![۰۵ — پادشاه — کوروش بزرگ — King — Cyrus the Great](docs/media/covers/pages/page-05.png)](docs/media/covers/pages/page-05.png)<br>**۰۵ · پادشاه — کوروش بزرگ**<br>King — Cyrus the Great<br>`/fa/kings/cyrus-the-great/` | [![۰۶ — حکومت‌ها — Empires — Empires & Governments](docs/media/covers/pages/page-06.png)](docs/media/covers/pages/page-06.png)<br>**۰۶ · حکومت‌ها**<br>Empires — Empires & Governments<br>`/fa/empires/` |
| [![۰۷ — حکومت — هخامنشیان — Empire — The Achaemenids](docs/media/covers/pages/page-07.png)](docs/media/covers/pages/page-07.png)<br>**۰۷ · حکومت — هخامنشیان**<br>Empire — The Achaemenids<br>`/fa/empires/achaemenid/` | [![۰۸ — نقشه — کاوش فلات ایران — Explore — Explore the Plateau](docs/media/covers/pages/page-08.png)](docs/media/covers/pages/page-08.png)<br>**۰۸ · نقشه — کاوش فلات ایران**<br>Explore — Explore the Plateau<br>`/fa/explore/` | [![۰۹ — گالری تصاویر — Gallery — The Image Gallery](docs/media/covers/pages/page-09.png)](docs/media/covers/pages/page-09.png)<br>**۰۹ · گالری تصاویر**<br>Gallery — The Image Gallery<br>`/fa/gallery/` |
| [![۱۰ — خط زمانی ایران — Timeline — A Timeline of Iran](docs/media/covers/pages/page-10.png)](docs/media/covers/pages/page-10.png)<br>**۱۰ · خط زمانی ایران**<br>Timeline — A Timeline of Iran<br>`/fa/timeline/` | [![۱۱ — دودمان‌ها در یک نگاه — Dynasties — Dynasties at a Glance](docs/media/covers/pages/page-11.png)](docs/media/covers/pages/page-11.png)<br>**۱۱ · دودمان‌ها در یک نگاه**<br>Dynasties — Dynasties at a Glance<br>`/fa/dynasties/` | [![۱۲ — مقایسهٔ پادشاهان — Compare — Compare the Reigns](docs/media/covers/pages/page-12.png)](docs/media/covers/pages/page-12.png)<br>**۱۲ · مقایسهٔ پادشاهان**<br>Compare — Compare the Reigns<br>`/fa/compare/` |
| [![۱۳ — داستان‌های اطلس — Stories — Stories from the Atlas](docs/media/covers/pages/page-13.png)](docs/media/covers/pages/page-13.png)<br>**۱۳ · داستان‌های اطلس**<br>Stories — Stories from the Atlas<br>`/fa/stories/` | [![۱۴ — داستان — لاماسو — Story — The Lamassu](docs/media/covers/pages/page-14.png)](docs/media/covers/pages/page-14.png)<br>**۱۴ · داستان — لاماسو**<br>Story — The Lamassu<br>`/fa/stories/persepolis-lamassu/` | [![۱۵ — نشریه — Journal — The Journal](docs/media/covers/pages/page-15.png)](docs/media/covers/pages/page-15.png)<br>**۱۵ · نشریه**<br>Journal — The Journal<br>`/fa/journal/` |
| [![۱۶ — مقاله — ده اثر میراث جهانی — Article — Ten World Heritage Works](docs/media/covers/pages/page-16.png)](docs/media/covers/pages/page-16.png)<br>**۱۶ · مقاله — ده اثر میراث جهانی**<br>Article — Ten World Heritage Works<br>`/fa/journal/ten-iranian-world-heritage-works/` | [![۱۷ — تصاویر متحرک — Video — Moving Images](docs/media/covers/pages/page-17.png)](docs/media/covers/pages/page-17.png)<br>**۱۷ · تصاویر متحرک**<br>Video — Moving Images<br>`/fa/video/` | [![۱۸ — مجموعهٔ شما — Favorites — Your Collection](docs/media/covers/pages/page-18.png)](docs/media/covers/pages/page-18.png)<br>**۱۸ · مجموعهٔ شما**<br>Favorites — Your Collection<br>`/fa/favorites/` |
| [![۱۹ — صفحه‌های ثابت — درباره، تماس، حریم خصوصی — Editorial — About & Editorial](docs/media/covers/pages/page-19.png)](docs/media/covers/pages/page-19.png)<br>**۱۹ · صفحه‌های ثابت — درباره، تماس، حریم خصوصی**<br>Editorial — About & Editorial<br>`/fa/about/` · `/fa/contact/` · `/fa/privacy/` | [![۲۰ — سیستم طراحی — طراحی، ایده‌ها، آزمایشگاه — Design — The Design System](docs/media/covers/pages/page-20.png)](docs/media/covers/pages/page-20.png)<br>**۲۰ · سیستم طراحی — طراحی، ایده‌ها، آزمایشگاه**<br>Design — The Design System<br>`/fa/design/` · `/fa/design/ideas/` · `/fa/design/lab/` |  |

### پوسترهای خانوادهٔ تم

برای هر یک از دوازده خانوادهٔ هنری‑معماری ایرانی، یک پالت سینمایی، یک نقش‌مایهٔ خطی و یک نوار چهاررنگ.

| | | |
|:--:|:--:|:--:|
| [![۰۱ — سنگ و زر — Stone and Gold](docs/media/covers/themes/theme-01.png)](docs/media/covers/themes/theme-01.png)<br>**۰۱ · سنگ و زر**<br>Stone and Gold<br>*ستون تخت جمشید با قرص بال‌دار* | [![۰۲ — فیروزه و کاشی — Turquoise and Tile](docs/media/covers/themes/theme-02.png)](docs/media/covers/themes/theme-02.png)<br>**۰۲ · فیروزه و کاشی**<br>Turquoise and Tile<br>*گل‌آرایهٔ هشت‌پر کاشی* | [![۰۳ — گل و آفتاب — Adobe and Sun](docs/media/covers/themes/theme-03.png)](docs/media/covers/themes/theme-03.png)<br>**۰۳ · گل و آفتاب**<br>Adobe and Sun<br>*زیگورات چغازنبیل و خورشید* |
| [![۰۴ — آرامش سبز و سنگ — Green Calm and Stone](docs/media/covers/themes/theme-04.png)](docs/media/covers/themes/theme-04.png)<br>**۰۴ · آرامش سبز و سنگ**<br>Green Calm and Stone<br>*سروستان پاسارگاد و ایوان* | [![۰۵ — سنگ‌نگاره و ابر — Relief and Cloud](docs/media/covers/themes/theme-05.png)](docs/media/covers/themes/theme-05.png)<br>**۰۵ · سنگ‌نگاره و ابر**<br>Relief and Cloud<br>*صخرهٔ بیستون، سنگ‌نگاره و ابر* | [![۰۶ — آتش و آیینه — Fire and Mirror](docs/media/covers/themes/theme-06.png)](docs/media/covers/themes/theme-06.png)<br>**۰۶ · آتش و آیینه**<br>Fire and Mirror<br>*آتشدان تخت سلیمان و هاله* |
| [![۰۷ — سنگ سیاه و سرخ آجری — Basalt and Brick](docs/media/covers/themes/theme-07.png)](docs/media/covers/themes/theme-07.png)<br>**۰۷ · سنگ سیاه و سرخ آجری**<br>Basalt and Brick<br>*گنبد مخروطی ارمنی و طاق‌های جناغی* | [![۰۸ — آب و آسیاب — Water and Mill](docs/media/covers/themes/theme-08.png)](docs/media/covers/themes/theme-08.png)<br>**۰۸ · آب و آسیاب**<br>Water and Mill<br>*چرخ آب شوشتر، طاق‌ها و موج‌ها* | [![۰۹ — چهارباغ — Chahar Bagh](docs/media/covers/themes/theme-09.png)](docs/media/covers/themes/theme-09.png)<br>**۰۹ · چهارباغ**<br>Chahar Bagh<br>*نقشهٔ باغ چهارباغ* |
| [![۱۰ — مه و سبز — Mist and Green](docs/media/covers/themes/theme-10.png)](docs/media/covers/themes/theme-10.png)<br>**۱۰ · مه و سبز**<br>Mist and Green<br>*جنگل هیرکانی و نوارهای مه* | [![۱۱ — اصفهانی — Safavid Isfahani](docs/media/covers/themes/theme-11.png)](docs/media/covers/themes/theme-11.png)<br>**۱۱ · اصفهانی**<br>Safavid Isfahani<br>*گنبد، مناره‌ها و طاق میدان صفوی* | [![۱۲ — نقره و مروارید — Silver and Pearl](docs/media/covers/themes/theme-12.png)](docs/media/covers/themes/theme-12.png)<br>**۱۲ · نقره و مروارید**<br>Silver and Pearl<br>*مدال مروارید ساسانی و تاج بال‌دار* |

## فونت‌ها، مجوزها و نویسنده

- **فونت‌ها:** Amiri، Lateef، Gulzar، EB Garamond و Cormorant Garamond — همگی زیر پروانهٔ SIL Open Font License 1.1؛ جزئیات در `packages/fonts/LICENSES.md`.
- **مجوز کد:** MIT — فایل [`LICENSE`](LICENSE). حق نشر (c) 2026 MFC Atash. پروانهٔ MIT کد و مستندات این مخزن را پوشش می‌دهد.
- **محتوا و تصاویر:** متن‌های میراث پیش‌نویس و در انتظار راستی‌آزمایی‌اند؛ مجوز تصاویر در `docs/phase-0/image-license-status.md` پیگیری می‌شود و هنوز تأیید نشده است. پروانهٔ MIT عکس‌ها یا متن اشخاص ثالث را بازمجوز نمی‌کند و پیش‌نویس را به واقعیت تأییدشده تبدیل نمی‌کند. [`NOTICE.md`](NOTICE.md) را ببینید.
- **مستندات:** وضعیت در [`docs/STATUS.md`](docs/STATUS.md)، معماری در [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)، طراحی در [`docs/DESIGN.md`](docs/DESIGN.md)، آمادگی انتشار در [`docs/release/READINESS.md`](docs/release/READINESS.md) و پیش‌بررسی استقرار در [`docs/phase-9/PREFLIGHT.md`](docs/phase-9/PREFLIGHT.md).

**نویسنده و نگه‌دارنده:** [MFC Atash](https://github.com/MFCAtash) · گیت‌هاب: [MFCAtash/PERSIANA](https://github.com/MFCAtash/PERSIANA)

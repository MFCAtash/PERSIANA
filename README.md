<p align="center">
  <img src="docs/media/covers/cover.png" alt="PERSIANA — Persian Heritage, Atlas of Iran" width="100%">
</p>

# PERSIANA

**Persian Heritage · Atlas of Iran**  
*A bilingual, museum-grade atlas of Iran's world heritage, its kings and its empires.*

[English](#persiana) · [فارسی](#فارسی) · [Features](#features) · [Architecture](#full-stack-architecture) · [Quick start](#quick-start) · [Cover collection](#cover-collection)

---

## PERSIANA

**PERSIANA** is a Persian-first, fully bilingual digital atlas of Iranian cultural heritage. It brings together the UNESCO World Heritage works of Iran, a royal archive of its kings and empires, a map of the plateau, a gallery, stories and a journal inside one quiet, editorial experience that is as careful about typography as it is about engineering.

The product is designed to be read slowly: a museum-grade interface in Persian (RTL) with a complete English (LTR) second edition, self-hosted classical fonts, fully static pages that load fast anywhere, and an optional read-only API backed by PostgreSQL + PostGIS. Every claim, image and licence can be traced back to its source status — and the interface is honest when a text is still a draft.

This repository contains the entire product: the Next.js 16 frontend, the FastAPI backend, the design system and tokens, the fonts, the search engine, the content pipeline, the 10 CI/deployment workflows, the audit scripts and all project documentation.

## At a glance

| Area | What is inside |
|---|---|
| **Languages** | Persian (default, RTL) and English (LTR) — every interface string, route and content body |
| **Content** | 10 UNESCO World Heritage works, 22 kings, 9 empires, 1 verified bilingual journal article, stories and galleries |
| **Frontend** | Next.js 16 App Router, React 19, TypeScript, next-intl, fully static export |
| **Design** | Design tokens, `@persiana/ui` component library, Storybook, twelve theme families, two themes |
| **Backend** | FastAPI, PostgreSQL 18 + PostGIS 3.7, SQLAlchemy, Alembic (15 tables), OpenAPI contract |
| **Search** | Shared Persian-first normalisation and ranking in TypeScript and Python, verified against one parity fixture |
| **Testing** | Vitest, React Testing Library, Playwright, axe-core, Lighthouse CI, pytest, Schemathesis |
| **Operations** | Docker, Nginx, Cloudflare Pages deploy templates, backups + restore drill, rollback, uptime checks, Trivy, SBOM |

## Tech stack

- **Frontend:** Next.js 16 (App Router, static export), React 19, TypeScript, `next-intl` with `fa`/`en` routing, CSS Modules + design tokens, progressive hydrated islands, MDX + YAML content loader.
- **Design system:** `@persiana/design-tokens` (single source of colour, type, space, motion, contrast rules), `@persiana/ui` (accessible primitives, maqam theme families, Storybook stories), `@persiana/fonts` (self-hosted subset fonts).
- **Fonts:** Persian — **Amiri** (display and reading), **Lateef** (UI), **Gulzar** (Nastaliq accent); English — **Cormorant Garamond** (display, classic and poetic) and **EB Garamond** (reading). All variable/static files are bundled locally and licensed under the SIL Open Font License 1.1.
- **Shared packages:** `@persiana/shared-utils` (locale helpers, Persian digit and text normalisation), `@persiana/search` (ranking engine used by the static build and parity-tested with the API), `@persiana/api-client` (typed client).
- **Backend:** Python 3 + FastAPI, Pydantic, psycopg, PostgreSQL 18 + PostGIS 3.7, Alembic migrations, read-only API with one opt-in telemetry POST, OpenAPI 3.1 contract.
- **Quality:** Vitest, React Testing Library, Playwright (Chromium), axe-core, Lighthouse CI, Schemathesis, pytest/unittest, custom audit scripts for static export, design system, links, headers, CSP, accessibility and performance budgets.
- **Operations:** GitHub Actions (10 workflows), Docker + Compose (staging/production), Nginx host templates, Cloudflare Pages publishing, backup/restore/rollback tooling, uptime monitor, Trivy scan, SBOM generation.

## Features

1. **Persian-first bilingual experience** — Persian is the primary voice (RTL, Persian digits, ZWNJ-aware text) and English is a complete second edition (LTR) with localised routes, metadata, fonts, dates and UI. Both locales share one design system and one content model.
2. **Heritage Atlas** — Ten UNESCO World Heritage works, each with its own gallery, map position, image credits, structured fact file, timeline, sources block, poetic epigraph and a clear draft/unverified badge while fact-checking is open.
3. **Royal Archive** — Twenty-two kings and nine empires/dynasties, each with a portrait cover, its own image gallery, reign and dynasty data, summary, full bilingual biography, related kings and side-by-side comparison. Portraits are never reused across kings.
4. **Bilingual content bodies** — Every heritage work has Persian and English bodies, every king and empire has Persian and English bodies, and the journal's first long-form article is verified and published in both languages.
5. **Explore map** — An accessible map of Iran with keyboard-focusable pins, a parallel ordered list, lazy-loaded map island with reserved layout space, caravan routes and links into each work.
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
┌───────────────┴───────────────────────────────▼─────────────────────────────┐
│                    apps/api — FastAPI read-only service                     │
│  OpenAPI 3.1 · ranking parity · rate limit · request IDs · access logs      │
│  Repository: FileRepository (content files) │ PostgresRepository (PostGIS)  │
│  PostgreSQL 18 + PostGIS 3.7 · Alembic (15 tables) · opt-in report sinks    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Frontend architecture

- **Fully static export:** every route is pre-rendered for both locales, so pages can be hosted on any static host or CDN. There are no invalid streaming/loading shells in the static export; heavy islands are hydrated on demand.
- **Content layer:** MDX and YAML files under `content/` are validated with Zod schemas (draft-tolerant, publish-strict) at build time. The same loader feeds pages, search, maps, OG images and the API seed.
- **Progressive islands:** search, map, gallery lightbox, reading tools, favorites, audio/video facades and showcase sections load only when visible or requested, with placeholders that mirror the final geometry to protect CLS.
- **i18n:** `next-intl` message catalogues have identical keys in `fa` and `en` (781 keys each), with localised metadata, canonical URLs, hreflang alternates and RTL/LTR direction switching.
- **Images and media:** responsive `srcset` generation, modern formats, explicit dimensions and local media; no external image or font CDN.

### Backend & data layer

- **FastAPI** exposes 16 routes: health/readiness, heritage lists and detail, components, provinces, periods, styles, elements, architecture, articles, map sites, nearby (PostGIS), search and an opt-in vitals endpoint.
- **Repository pattern:** `FileRepository` reads the derived index from `content/` and always works; `PostgresRepository` uses PostGIS for distance queries, GIN/trigram indexes and search vectors. If the database is down, the service logs a warning and falls back to files.
- **Database:** PostgreSQL 18.7 + PostGIS 3.7.0 with 15 tables, Alembic migrations verified upgrade → downgrade → upgrade, idempotent seed, parity tests against the file index.
- **Contract & ranking:** `api/openapi.yaml` is served verbatim; Schemathesis fuzz runs report zero failures; the Python and TypeScript rankers share one fixture so search results are identical in static and live modes.
- **Operational hardening:** fixed-window rate limiting, `X-Request-ID`, structured access logs, ETag/304 responses, CORS allow-list and fail-closed monitoring endpoints.

### UI/UX & design system

- **Tokens first:** colour, typography, spacing, radius, shadow, motion and contrast rules live in one JSON source compiled to CSS and Tailwind presets. The dark theme pairs Persian black and charcoal with antique gold, champagne and deep lapis; the editorial theme uses ivory, linen and gold ink.
- **Maqam theme families:** twelve Iranian art-and-architecture palettes give pages their own colour mood and ornament while sharing the same component contracts.
- **Accessible primitives:** buttons, forms, navigation, dialogs, tabs, lightbox, timeline, audio/video facades and cards are keyboard-complete, screen-reader labelled and documented in Storybook.
- **Persian typography:** Amiri for reverent display and reading, Lateef for compact UI, Gulzar for Nastaliq accents; English uses Cormorant Garamond and EB Garamond. Fonts are self-hosted subsets with preload only where the budget allows.
- **Motion with restraint:** subtle reveal and reading transitions respect `prefers-reduced-motion`; no autoplay media, no intrusive overlays.

### DevOps & delivery

- **CI:** `ci.yml` runs type-check, lint, unit tests, content validation and builds; `api.yml` runs the Python suite and contract checks; `security.yml`, `container-scan.yml`, `phase0-checks.yml` cover security and prerequisites.
- **Deployment templates:** `deploy-preview.yml`, `deploy-staging.yml`, `deploy-production.yml` build, run release gates, audit the export and publish to Cloudflare Pages when the required variables and secrets exist; `deploy-storybook.yml` publishes the component catalogue.
- **Containers:** multi-stage Dockerfiles and `compose.staging.yml` / `compose.prod.yml` with Nginx, PostgreSQL + PostGIS and health checks; configuration validated offline.
- **Backup, restore, rollback:** content/database backup with SHA-256 manifest and retention, a real backup/restore drill, server systemd timer assets, rollback script and a read-only 18-check deploy preflight.

### Monitoring & observability

- **Web Vitals (opt-in):** PerformanceObserver-based TTFB, FCP, LCP, CLS (session windows) and INP collection with sampling, Do-Not-Track respect, endpoint validation and beacon delivery on page hide.
- **Report sinks:** `POST /api/v1/vitals` writes to JSONL (size-rotated) or PostgreSQL (`monitoring_reports`) only when explicitly configured; roll-up and prune CLI included. No read API — telemetry is operational data, not content.
- **Error tracking:** client error boundary and global error hooks can report failures without blocking rendering.
- **Uptime:** scheduled workflow pings `/health/ready` with retry and timeout, and can call an alert webhook.
- **Build-time telemetry:** performance budgets, Lighthouse runs, link and accessibility audits are produced as reports in CI artifacts.

### Testing & quality gates

- **Unit & integration:** 627 tests across web, UI, API client, shared utilities and search; the web app is at 99.74% line coverage (enforced thresholds: 70% lines/statements/functions, 60% branches).
- **End-to-end:** 326 Playwright tests covering navigation, language switch, search, filters in URL, gallery/lightbox, map, kings/empires, journal, reading tools, forms, errors and monitoring fail-closed behaviour; visual baselines are skipped only where Docker is unavailable.
- **Accessibility:** 504 axe checks (168 pages × 3 viewports) with zero violations.
- **Performance:** the byte-budget gate passes on every audited route (JS ≤ 176 KB, CSS ≤ 51 KB, HTML ≤ 60 KB, fonts ≤ 175 KB). In local throttled lab runs, desktop LCP is 0.16–0.52 s with CLS 0.000–0.001; English mobile LCP is ~1.8 s. Persian mobile pages measure 2.45–2.65 s — at or slightly above the 2.5 s target — because the 132 KB Nastaliq face (Gulzar) finishes loading after first paint on Slow-4G and reflows the Persian text (homepage CLS ≈ 0.039). These are the measured numbers, reported as they are.
- **Static export & links:** 169 HTML pages, 287 static checks, 209 design-system checks, link audit and smoke crawl of 64 pages with zero broken references.
- **API contract:** 162 tests (10 DB-gated skipped without a server), Schemathesis property-based fuzzing with zero failures, ranking parity fixture, migration up/down/up verification.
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
├─ scripts/                audits, release readiness, backups, art generator
├─ deploy/                 Nginx/systemd/Compose templates
├─ api/openapi.yaml        OpenAPI 3.1 contract
└─ .github/workflows/      10 CI, deploy, security and uptime workflows
```

## Quick start

**Prerequisites:** Node.js 22 (`.nvmrc`), Python 3.10+, npm. Docker is optional (PostGIS integration tests, container stack, visual baselines).

```bash
# 1. Install JavaScript dependencies
npm install

# 2. Run the web app in development
npm run dev                     # http://localhost:3000

# 3. Type-check code and content, then build the static export
npm run typecheck
npm run content:validate:zod
npm run build                   # output in apps/web/out

# 4. Run the test suites
npm run test                    # unit tests (Vitest)
npm run e2e                     # Playwright end-to-end on port 8099
```

**Backend (optional live mode):**

```bash
cd apps/api
pip install -e ".[dev]"
python -m pytest                                  # 152 passed / 10 DB-gated skipped
uvicorn persiana_api.app:app --reload             # http://127.0.0.1:8000/docs
python -m persiana_api.seed --dry-run             # parity check without a database

# With PostgreSQL + PostGIS (verified on 18.7 + 3.7.0)
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:5432/persiana
alembic upgrade head
python -m persiana_api.seed --database-url postgresql://postgres@127.0.0.1:5432/persiana
```

To enable the live API in the web build, set `NEXT_PUBLIC_USE_API=true` and `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000` before `npm run build`.

## Commands & quality gates

| Command | What it checks |
|---|---|
| `npm run typecheck` | TypeScript across every workspace |
| `npm run lint` | ESLint with zero-warning policy |
| `npm run test` | 627 unit tests across 5 workspaces |
| `npm run e2e` | 326 Playwright end-to-end tests |
| `npm run build` | Static export (169 HTML pages) + content validation |
| `npm run a11y:audit` | 504 axe checks over 168 pages × 3 viewports |
| `npm run static:check` | Export integrity, routes, metadata, hreflang |
| `npm run ds:audit` | Design-system usage audit |
| `npm run links:audit` | Internal links and sitemap audit |
| `npm run smoke` | Crawl of 64 pages / 392 references |
| `npm run perf` / `npm run perf:lcp` | Byte-budget gate; lab LCP/CLS diagnostic (target ≤ 2.5 s, reports measured values) |
| `npm run api:test` | FastAPI/pytest suite with DB-gated tests |
| `npm run csp:test` / `headers:audit` / `security-txt:test` | Security header, CSP and disclosure checks |
| `npm run content:queue` / `npm run release:readiness` | Content readiness and release blockers |
| `npm run readme:art` | Rebuilds the cover and 12 posters in `docs/media/covers/` |

## Bilingual content status & honesty

PERSIANA separates **written** content from **verified** content, and the repository reports both honestly:

- **Heritage works (10/10 bilingual, 0/10 published):** every work has `fa.draft.md` and `en.draft.md`, but all remain `status: draft`, `verified: false`, `confidence: unverified`, with `sources: []`. The English drafts are translations of the supplied Persian drafts and are not independently fact-checked. The UI labels them as drafts and keeps them out of search indexing and the sitemap.
- **Royal archive (31/31 bilingual):** all 22 kings and 9 empires have Persian and English bodies. As with the Persian originals, these are editorial texts awaiting source verification; draft/unverified markers stay visible.
- **Journal (1/1 verified):** `ten-iranian-world-heritage-works` is published and verified in both languages with numbered sources.
- **Open owner items:** 0/10 works promoted to `published`, 0/109 image licences verified, 73/84 claims still open, coordinates in `content/heritage/_geo.yaml` unverified, and fixed pages (About/Privacy/Contact), contact email and final domain are owner decisions.
- **Deployment:** the full verification chain, API, migrations, seed and backup/restore drill have been run locally. Hosted staging/production deployment, Cloudflare credentials and the Docker daemon were not available in the build environment, so workflows and visual baselines have not run here; the repository marks those items as blocked rather than claiming they are done.

## Cover collection

Thirteen original pieces — one cover and twelve section posters — drawn locally from PERSIANA's own palette, ornaments and fonts. The full collection with captions lives in [`docs/media/covers/`](docs/media/covers/README.md); regenerate everything with `npm run readme:art`.

| | | |
|:--:|:--:|:--:|
| [![01 — Heritage of Iran](docs/media/covers/poster-01.png)](docs/media/covers/poster-01.png) **01 · Heritage of Iran** | [![02 — Persepolis](docs/media/covers/poster-02.png)](docs/media/covers/poster-02.png) **02 · Persepolis** | [![03 — Kings of Iran](docs/media/covers/poster-03.png)](docs/media/covers/poster-03.png) **03 · Kings of Iran** |
| [![04 — Empires & Governments](docs/media/covers/poster-04.png)](docs/media/covers/poster-04.png) **04 · Empires & Governments** | [![05 — Bilingual by Design](docs/media/covers/poster-05.png)](docs/media/covers/poster-05.png) **05 · Bilingual by Design** | [![06 — The Reading Room](docs/media/covers/poster-06.png)](docs/media/covers/poster-06.png) **06 · The Reading Room** |
| [![07 — One Token Source](docs/media/covers/poster-07.png)](docs/media/covers/poster-07.png) **07 · One Token Source** | [![08 — Static, Fast, Precise](docs/media/covers/poster-08.png)](docs/media/covers/poster-08.png) **08 · Static, Fast, Precise** | [![09 — FastAPI & PostGIS](docs/media/covers/poster-09.png)](docs/media/covers/poster-09.png) **09 · FastAPI & PostGIS** |
| [![10 — Accessible by Default](docs/media/covers/poster-10.png)](docs/media/covers/poster-10.png) **10 · Accessible by Default** | [![11 — Budgets That Hold](docs/media/covers/poster-11.png)](docs/media/covers/poster-11.png) **11 · Budgets That Hold** | [![12 — Built to Stay Up](docs/media/covers/poster-12.png)](docs/media/covers/poster-12.png) **12 · Built to Stay Up** |

## Fonts, licences & author

- **Fonts:** Amiri, Lateef, Gulzar, EB Garamond and Cormorant Garamond — all under the SIL Open Font License 1.1; see `packages/fonts/LICENSES.md`.
- **Code licence:** not chosen yet (owner decision); until then all rights are reserved. See `NOTICE.md`.
- **Content and images:** texts are drafts awaiting verification; image licences are tracked in `docs/phase-0/image-license-status.md` and are not yet verified. Nothing here should be republished as verified fact.
- **Documentation:** status in [`docs/STATUS.md`](docs/STATUS.md), architecture in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), design in [`docs/DESIGN.md`](docs/DESIGN.md), release readiness in [`docs/release/READINESS.md`](docs/release/READINESS.md), deploy preflight in [`docs/phase-9/PREFLIGHT.md`](docs/phase-9/PREFLIGHT.md).

**Author & maintainer:** [MFC Atash](https://github.com/MFCAtash) · GitHub: [MFCAtash/PERSIANA](https://github.com/MFCAtash/PERSIANA)

---

# فارسی

<p align="center">
  <img src="docs/media/covers/cover.png" alt="پرشینا — میراث پارسی، اطلس ایران" width="100%">
</p>

**میراث پارسی · اطلس ایران**  
*اطلس دوزبانه و موزه‌ای میراث جهانی ایران، پادشاهان و حکومت‌های آن.*

[English](#persiana) · [فارسی](#فارسی) · [ویژگی‌ها](#ویژگی‌ها) · [معماری](#معماری-تمام‌پشته) · [شروع سریع](#شروع-سریع) · [مجموعهٔ جلدها](#مجموعهٔ-جلدها)

## پرشینا

**پرشینا (PERSIANA)** اطلسی دیجیتال و **فارسی‌محور** از میراث فرهنگی ایران است که کاملاً دوزبانه عرضه می‌شود. این پروژه آثار ثبت‌شدهٔ ایران در فهرست میراث جهانی یونسکو، آرشیو شاهان و حکومت‌های ایران، نقشهٔ فلات ایران، گالری، داستان‌ها و نشریه را در یک تجربهٔ خواندنی آرام و موزه‌ای گرد هم می‌آورد؛ تجربه‌ای که به اندازهٔ مهندسی‌اش به تایپوگرافی اهمیت می‌دهد.

محصول برای خواندن آهسته طراحی شده است: رابط فارسی (راست‌به‌چپ) به‌عنوان زبان اصلی و نسخهٔ کامل انگلیسی (چپ‌به‌راست) به‌عنوان زبان دوم، فونت‌های کلاسیک میزبانی‌شده روی خود سایت، صفحات کاملاً ایستا با بارگذاری سریع در هر جای جهان، و یک API اختیاری و فقط‌خواندنی بر پایهٔ PostgreSQL + PostGIS. هر ادعا، تصویر و مجوز به وضعیت منبع خود قابل ردیابی است و رابط کاربری صادقانه مشخص می‌کند که یک متن هنوز پیش‌نویس است.

این مخزن تمام محصول را در خود دارد: فرانت‌اند Next.js 16، بک‌اند FastAPI، سیستم طراحی و توکن‌ها، فونت‌ها، موتور جست‌وجو، خط تولید محتوا، ۱۰ گردش‌کار CI و استقرار، اسکریپت‌های ممیزی و تمام مستندات پروژه.

## در یک نگاه

| حوزه | آنچه درون پروژه است |
|---|---|
| **زبان‌ها** | فارسی (پیش‌فرض، راست‌به‌چپ) و انگلیسی (چپ‌به‌راست) — همهٔ رشته‌های رابط، مسیرها و متن‌های محتوا |
| **محتوا** | ۱۰ اثر میراث جهانی یونسکو، ۲۲ پادشاه، ۹ حکومت، ۱ مقالهٔ نشریهٔ تأییدشده و دوزبانه، داستان‌ها و گالری‌ها |
| **فرانت‌اند** | Next.js 16 با App Router، React 19، TypeScript، next-intl و خروجی کاملاً ایستا |
| **طراحی** | توکن‌های طراحی، کتابخانهٔ اجزای `@persiana/ui`، Storybook، دوازده خانوادهٔ تم و دو تم |
| **بک‌اند** | FastAPI، PostgreSQL 18 + PostGIS 3.7، SQLAlchemy، Alembic (۱۵ جدول) و قرارداد OpenAPI |
| **جست‌وجو** | نرمال‌سازی و رتبه‌بندی مشترک فارسی‌محور در TypeScript و Python با یک فیکسچر تطابق واحد |
| **آزمون‌ها** | Vitest، React Testing Library، Playwright، axe-core، Lighthouse CI، pytest و Schemathesis |
| **عملیات** | Docker، Nginx، قالب‌های استقرار Cloudflare Pages، پشتیبان‌گیری و تمرین بازیابی، بازگردانی، پایش دسترس‌پذیری، Trivy و SBOM |

## پشتهٔ فناوری

- **فرانت‌اند:** Next.js 16 (App Router و خروجی ایستا)، React 19، TypeScript، `next-intl` با مسیرهای `fa`/`en`، CSS Modules و توکن‌های طراحی، جزیره‌های تعاملی تدریجی، بارگذار محتوای MDX و YAML.
- **سیستم طراحی:** `@persiana/design-tokens` (منبع واحد رنگ، تایپوگرافی، فاصله، حرکت و قواعد کنتراست)، `@persiana/ui` (اجزای دسترس‌پذیر، خانواده‌های تم مقام و داستان‌های Storybook) و `@persiana/fonts` (فونت‌های محلی با زیرمجموعه‌سازی).
- **فونت‌ها:** فارسی — **Amiri** (نمایشی و خواندنی)، **Lateef** (رابط کاربری) و **Gulzar** (تزئینی نستعلیق)؛ انگلیسی — **Cormorant Garamond** (نمایشی کلاسیک و شاعرانه) و **EB Garamond** (متن خواندنی). همهٔ فایل‌ها به‌صورت محلی بسته‌بندی شده‌اند و زیر پروانهٔ SIL Open Font License 1.1 هستند.
- **بسته‌های مشترک:** `@persiana/shared-utils` (کمک‌کننده‌های زبان، ارقام فارسی و نرمال‌سازی متن)، `@persiana/search` (موتور رتبه‌بندی مشترک با API) و `@persiana/api-client` (کلاینت تایپ‌دار).
- **بک‌اند:** Python 3 + FastAPI، Pydantic، psycopg، PostgreSQL 18 + PostGIS 3.7، مهاجرت‌های Alembic، API فقط‌خواندنی با یک POST اختیاری برای تله‌متری و قرارداد OpenAPI 3.1.
- **کیفیت:** Vitest، React Testing Library، Playwright (Chromium)، axe-core، Lighthouse CI، Schemathesis، pytest/unittest و اسکریپت‌های ممیزی خروجی ایستا، سیستم طراحی، پیوندها، هدرها، CSP، دسترسی‌پذیری و بودجهٔ کارایی.
- **عملیات:** GitHub Actions (۱۰ گردش‌کار)، Docker و Compose (staging/production)، قالب‌های میزبان Nginx، انتشار Cloudflare Pages، ابزار پشتیبان‌گیری/بازیابی/بازگردانی، پایش uptime، اسکن Trivy و تولید SBOM.

## ویژگی‌ها

1. **تجربهٔ دوزبانهٔ فارسی‌محور** — فارسی زبان اصلی است (راست‌به‌چپ، ارقام فارسی، متن سازگار با نیم‌فاصله) و انگلیسی نسخهٔ دوم کامل (چپ‌به‌راست) با مسیرها، فراداده، فونت‌ها، تاریخ‌ها و رابط محلی‌شده است. هر دو زبان یک سیستم طراحی و یک مدل محتوا دارند.
2. **اطلس میراث** — ده اثر میراث جهانی یونسکو، هر کدام با گالری اختصاصی، موقعیت روی نقشه، اعتبار تصاویر، برگهٔ واقعیت‌های ساختاریافته، خط زمانی، منابع، شعری در حاشیه و برچسب شفاف پیش‌نویس/تأییدنشده تا زمان راستی‌آزمایی.
3. **آرشیو شاهان** — بیست‌ودو پادشاه و نه حکومت/سلسله، هر کدام با تصویر جلد، گالری اختصاصی، اطلاعات دورهٔ حکومت و دودمان، خلاصه و زندگی‌نامهٔ کامل دوزبانه، شاهان مرتبط و مقایسهٔ کنار هم. تصویر هیچ شاهی با شاه دیگری جایگزین نمی‌شود.
4. **متن‌های دوزبانه** — هر اثر میراث متن فارسی و انگلیسی دارد، هر پادشاه و حکومت متن فارسی و انگلیسی دارد، و نخستین مقالهٔ بلند نشریه به‌صورت تأییدشده و دوزبانه منتشر شده است.
5. **نقشهٔ اکتشاف** — نقشهٔ دسترس‌پذیر ایران با نشانه‌های قابل تمرکز با صفحه‌کلید، فهرست موازی مرتب، جزیرهٔ نقشه با بارگذاری تنبل و فضای رزروشده، مسیرهای کاروانی و پیوند به هر اثر.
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
┌───────────────┴───────────────────────────────▼─────────────────────────────┐
│                    apps/api — سرویس فقط‌خواندنی FastAPI                      │
│  OpenAPI 3.1 · تطابق رتبه‌بندی · محدودیت نرخ · شناسهٔ درخواست · گزارش دسترسی  │
│  مخزن: FileRepository (فایل‌های محتوا) │ PostgresRepository (PostGIS)        │
│  PostgreSQL 18 + PostGIS 3.7 · Alembic (۱۵ جدول) · مقصدهای گزارش اختیاری     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### معماری فرانت‌اند

- **خروجی کاملاً ایستا:** همهٔ مسیرها برای هر دو زبان پیش‌ساخته می‌شوند تا روی هر میزبان ایستا یا CDN قابل انتشار باشند. در خروجی ایستا هیچ پوستهٔ جریانی/بارگذاری نامعتبری وجود ندارد و جزیره‌های سنگین در صورت نیاز هیدراته می‌شوند.
- **لایهٔ محتوا:** فایل‌های MDX و YAML زیر `content/` در زمان ساخت با اسکیمای Zod اعتبارسنجی می‌شوند (تحمل پیش‌نویس، سخت‌گیری انتشار). همین بارگذار، صفحه‌ها، جست‌وجو، نقشه، تصاویر OG و داده‌های اولیهٔ API را تغذیه می‌کند.
- **جزیره‌های تدریجی:** جست‌وجو، نقشه، جعبهٔ نور، ابزارهای خواندن، علاقه‌مندی‌ها، نماهای صوتی/ویدئویی و بخش‌های ویترین فقط هنگام دیده‌شدن یا درخواست بارگذاری می‌شوند؛ جانگهدارها هندسهٔ نهایی را تقلید می‌کنند تا CLS محافظت شود.
- **چندزبانی:** کاتالوگ پیام‌های `next-intl` در `fa` و `en` کلیدهای یکسان دارند (۷۸۱ کلید برای هر زبان) با فراداده، نشانی‌های استاندارد، جانشین‌های hreflang و تغییر جهت راست‌به‌چپ/چپ‌به‌راست.
- **تصویر و رسانه:** تولید `srcset` واکنش‌گرا، قالب‌های مدرن، ابعاد صریح و رسانهٔ محلی؛ بدون CDN تصویر یا فونت خارجی.

### لایهٔ بک‌اند و داده

- **FastAPI** شانزده مسیر دارد: سلامت/آمادگی، فهرست و جزئیات میراث، اجزا، استان‌ها، دوره‌ها، سبک‌ها، عناصر، معماری، مقالات، نقشه، نزدیک‌ترین‌ها (PostGIS)، جست‌وجو و مسیر اختیاری vitals.
- **الگوی مخزن:** `FileRepository` شاخص مشتق از `content/` را می‌خواند و همیشه کار می‌کند؛ `PostgresRepository` از PostGIS برای فاصله، شاخص‌های GIN/trigram و بردار جست‌وجو استفاده می‌کند. در صورت قطعی پایگاه داده، سرویس هشدار ثبت می‌کند و به فایل‌ها برمی‌گردد.
- **پایگاه داده:** PostgreSQL 18.7 + PostGIS 3.7.0 با ۱۵ جدول؛ مهاجرت‌های Alembic در چرخهٔ ارتقا → تنزل → ارتقا آزموده شده‌اند؛ داده‌ریزی تکرارپذیر و آزمون‌های تطابق با شاخص فایل.
- **قرارداد و رتبه‌بندی:** فایل `api/openapi.yaml` عیناً سرو می‌شود؛ فازینگ Schemathesis بدون خطا است؛ رتبه‌بندهای Python و TypeScript یک فیکسچر مشترک دارند تا نتایج جست‌وجو در حالت ایستا و زنده یکسان باشد.
- **سخت‌سازی عملیاتی:** محدودیت نرخ پنجرهٔ ثابت، `X-Request-ID`، گزارش دسترسی ساختاریافته، پاسخ‌های ETag/304، فهرست مجاز CORS و مسیرهای پایش با رویکرد بسته در خطا.

### رابط و تجربهٔ کاربری و سیستم طراحی

- **اول توکن‌ها:** رنگ، تایپوگرافی، فاصله، گردی، سایه، حرکت و قواعد کنتراست از یک منبع JSON به CSS و پریست‌های Tailwind کامپایل می‌شوند. تم تیره مشکی پارسی و ذغالی را با طلای عتیقه، شامپاین و لاجورد عمیق می‌آمیزد؛ تم تحریریه از عاج، کتان و مرکب طلایی استفاده می‌کند.
- **خانواده‌های تم مقام:** دوازده پالت هنری-معماری ایرانی به هر صفحه حال‌وهوای رنگ و آرایهٔ ویژهٔ خود می‌دهد و در همان حال قراردادهای یکسان اجزا حفظ می‌شود.
- **اجزای دسترس‌پذیر:** دکمه‌ها، فرم‌ها، ناوبری، دیالوگ‌ها، زبانه‌ها، جعبهٔ نور، خط زمانی، نماهای صوتی/ویدئویی و کارت‌ها کاملاً با صفحه‌کلید کار می‌کنند، برای صفحه‌خوان برچسب دارند و در Storybook مستند شده‌اند.
- **تایپوگرافی فارسی:** Amiri برای نمایش و خواندن باشکوه، Lateef برای رابط فشرده و Gulzar برای جلوه‌های نستعلیق؛ انگلیسی با Cormorant Garamond و EB Garamond. فونت‌ها محلی، زیرمجموعه‌سازی‌شده و با پیش‌بارگذاری محدود به بودجه هستند.
- **حرکت با خویشتن‌داری:** انتقال‌های ملایم نمایش و خواندن به `prefers-reduced-motion` احترام می‌گذارند؛ بدون پخش خودکار رسانه و بدون پوشش‌های مزاحم.

### دِو‌اوپس و تحویل

- **CI:** گردش‌کار `ci.yml` بررسی نوع، لینت، آزمون واحد، اعتبارسنجی محتوا و ساخت را اجرا می‌کند؛ `api.yml` مجموعهٔ Python و قرارداد را می‌آزماید؛ `security.yml`، `container-scan.yml` و `phase0-checks.yml` امنیت و پیش‌نیازها را پوشش می‌دهند.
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

- **واحد و یکپارچه:** ۶۲۷ آزمون در وب، رابط کاربری، کلاینت API، ابزارهای مشترک و جست‌وجو؛ پوشش خطوط وب ۹۹٫۷۴٪ است (آستانه‌های اجباری: ۷۰٪ خطوط/دستورها/توابع و ۶۰٪ شاخه‌ها).
- **انتها‌به‌انتها:** ۳۲۶ آزمون Playwright برای ناوبری، تغییر زبان، جست‌وجو، فیلتر در نشانی، گالری/جعبهٔ نور، نقشه، شاهان/حکومت‌ها، نشریه، ابزارهای خواندن، فرم‌ها، خطاها و رفتار بستهٔ پایش؛ مبناهای بصری فقط در نبود Docker نادیده گرفته می‌شوند.
- **دسترسی‌پذیری:** ۵۰۴ بررسی axe (۱۶۸ صفحه × ۳ اندازهٔ نمایش) با صفر تخلف.
- **کارایی:** دروازهٔ بودجهٔ بایت در همهٔ مسیرهای ممیزی‌شده پاس می‌شود (JS ≤ ۱۷۶ کیلوبایت، CSS ≤ ۵۱ کیلوبایت، HTML ≤ ۶۰ کیلوبایت، فونت‌ها ≤ ۱۷۵ کیلوبایت). در اجراهای آزمایشگاهی محلی با محدودسازی شبکه، LCP دسکتاپ ۰٫۱۶ تا ۰٫۵۲ ثانیه با CLS ۰٫۰۰۰ تا ۰٫۰۰۱ است و LCP موبایل انگلیسی حدود ۱٫۸ ثانیه. صفحه‌های موبایل فارسی ۲٫۴۵ تا ۲٫۶۵ ثانیه اندازه‌گیری می‌شوند — روی هدف ۲٫۵ ثانیه یا کمی بالاتر از آن — چون فونت نستعلیق (Gulzar) با ۱۳۲ کیلوبایت در Slow-4G پس از نخستین رنگ‌آمیزی می‌رسد و متن فارسی را بازچیدمان می‌کند (CLS صفحهٔ اصلی حدود ۰٫۰۳۹). این‌ها اعداد واقعی اندازه‌گیری‌شده‌اند و همان‌گونه گزارش شده‌اند.
- **خروجی ایستا و پیوندها:** ۱۶۹ صفحهٔ HTML، ۲۸۷ بررسی ایستا، ۲۰۹ بررسی سیستم طراحی، ممیزی پیوند و خزش دود ۶۴ صفحه با صفر ارجاع شکسته.
- **قرارداد API:** ۱۶۲ آزمون (۱۰ آزمون وابسته به پایگاه داده بدون سرور نادیده گرفته می‌شوند)، فازینگ ویژگی‌محور Schemathesis بدون خطا، فیکسچر تطابق رتبه‌بندی و آزمون ارتقا/تنزل/ارتقای مهاجرت‌ها.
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
├─ scripts/                ممیزی‌ها، آمادگی انتشار، پشتیبان‌گیری، تولید جلدها
├─ deploy/                 قالب‌های Nginx/systemd/Compose
├─ api/openapi.yaml        قرارداد OpenAPI 3.1
└─ .github/workflows/      ۱۰ گردش‌کار CI، استقرار، امنیت و uptime
```

## شروع سریع

**پیش‌نیازها:** Node.js 22 (`.nvmrc`)، Python 3.10+ و npm. Docker اختیاری است (آزمون‌های یکپارچهٔ PostGIS، پشتهٔ کانتینری و مبناهای بصری).

```bash
# ۱. نصب وابستگی‌های جاوااسکریپت
npm install

# ۲. اجرای برنامهٔ وب در حالت توسعه
npm run dev                     # http://localhost:3000

# ۳. بررسی نوع کد و محتوا و ساخت خروجی ایستا
npm run typecheck
npm run content:validate:zod
npm run build                   # خروجی در apps/web/out

# ۴. اجرای مجموعه آزمون‌ها
npm run test                    # آزمون واحد (Vitest)
npm run e2e                     # آزمون انتها‌به‌انتهای Playwright روی پورت 8099
```

**بک‌اند (حالت زندهٔ اختیاری):**

```bash
cd apps/api
pip install -e ".[dev]"
python -m pytest                                  # ۱۵۲ موفق / ۱۰ آزمون وابسته به DB نادیده
uvicorn persiana_api.app:app --reload             # http://127.0.0.1:8000/docs
python -m persiana_api.seed --dry-run             # بررسی تطابق بدون پایگاه داده

# با PostgreSQL + PostGIS (آزموده‌شده روی 18.7 + 3.7.0)
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:5432/persiana
alembic upgrade head
python -m persiana_api.seed --database-url postgresql://postgres@127.0.0.1:5432/persiana
```

برای فعال‌سازی API زنده در ساخت وب، پیش از `npm run build` مقدارهای `NEXT_PUBLIC_USE_API=true` و `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000` را تنظیم کنید.

## فرمان‌ها و دروازه‌های کیفیت

| فرمان | چه چیزی را بررسی می‌کند |
|---|---|
| `npm run typecheck` | TypeScript در همهٔ ورک‌اسپیس‌ها |
| `npm run lint` | ESLint با سیاست صفر هشدار |
| `npm run test` | ۶۲۷ آزمون واحد در ۵ ورک‌اسپیس |
| `npm run e2e` | ۳۲۶ آزمون انتها‌به‌انتهای Playwright |
| `npm run build` | خروجی ایستا (۱۶۹ صفحهٔ HTML) + اعتبارسنجی محتوا |
| `npm run a11y:audit` | ۵۰۴ بررسی axe روی ۱۶۸ صفحه × ۳ اندازهٔ نمایش |
| `npm run static:check` | یکپارچگی خروجی، مسیرها، فراداده و hreflang |
| `npm run ds:audit` | ممیزی استفاده از سیستم طراحی |
| `npm run links:audit` | ممیزی پیوندهای داخلی و نقشهٔ سایت |
| `npm run smoke` | خزش ۶۴ صفحه / ۳۹۲ ارجاع |
| `npm run perf` / `npm run perf:lcp` | دروازهٔ بودجهٔ بایت؛ سنجش تشخیصی LCP/CLS آزمایشگاهی (هدف ≤ ۲٫۵ ثانیه، گزارش مقدار اندازه‌گیری‌شده) |
| `npm run api:test` | مجموعهٔ FastAPI/pytest با آزمون‌های وابسته به پایگاه داده |
| `npm run csp:test` / `headers:audit` / `security-txt:test` | بررسی هدرهای امنیتی، CSP و افشای مسئولانه |
| `npm run content:queue` / `npm run release:readiness` | آمادگی محتوا و موانع انتشار |
| `npm run readme:art` | بازسازی کاور و ۱۲ پوستر در `docs/media/covers/` |

## وضعیت محتوای دوزبانه و صداقت گزارش

پرشینا محتوای **نوشته‌شده** را از محتوای **تأییدشده** جدا می‌کند و هر دو را صادقانه گزارش می‌دهد:

- **آثار میراث (۱۰ از ۱۰ دوزبانه، ۰ از ۱۰ منتشرشده):** هر اثر `fa.draft.md` و `en.draft.md` دارد، اما همه هنوز `status: draft`، `verified: false`، `confidence: unverified` و `sources: []` هستند. پیش‌نویس‌های انگلیسی ترجمهٔ پیش‌نویس‌های فارسی دریافتی‌اند و مستقلاً راستی‌آزمایی نشده‌اند. رابط کاربری آن‌ها را پیش‌نویس برچسب می‌زند و از ایندکس جست‌وجو و نقشهٔ سایت بیرون نگه می‌دارد.
- **آرشیو شاهان (۳۱ از ۳۱ دوزبانه):** هر ۲۲ پادشاه و ۹ حکومت متن فارسی و انگلیسی دارند. مانند اصل فارسی، این متن‌ها متون تحریریه‌ای در انتظار راستی‌آزمایی منابع‌اند و نشانگرهای پیش‌نویس/تأییدنشده نمایان می‌مانند.
- **نشریه (۱ از ۱ تأییدشده):** مقالهٔ `ten-iranian-world-heritage-works` به‌صورت تأییدشده و دوزبانه با منابع شماره‌دار منتشر شده است.
- **موارد باز متعلق به مالک:** ۰ از ۱۰ اثر به `published` ارتقا یافته، ۰ از ۱۰۹ مجوز تصویر تأیید شده، ۷۳ از ۸۴ ادعا باز است، مختصات در `content/heritage/_geo.yaml` تأییدنشده است و صفحه‌های ثابت (دربارهٔ ما/حریم خصوصی/تماس)، ایمیل تماس و دامنهٔ نهایی تصمیم مالک‌اند.
- **استقرار:** زنجیرهٔ کامل تأیید، API، مهاجرت‌ها، داده‌ریزی و تمرین پشتیبان/بازیابی به‌صورت محلی اجرا شده‌اند. استقرار میزبانی‌شدهٔ staging/production، اعتبارنامه‌های Cloudflare و دیمن Docker در محیط ساخت در دسترس نبودند؛ بنابراین گردش‌کارها و مبناهای بصری این‌جا اجرا نشده‌اند و مخزن این موارد را «مسدود» علامت می‌زند، نه «انجام‌شده».

## مجموعهٔ جلدها

سیزده اثر اصلی — یک کاور و دوازده پوستر بخش‌ها — که به‌صورت محلی از پالت، آرایه‌ها و فونت‌های خود پرشینا ترسیم شده‌اند. مجموعهٔ کامل با توضیح هر اثر در [`docs/media/covers/`](docs/media/covers/README.md) قرار دارد و با `npm run readme:art` بازسازی می‌شود. برای دیدن تصاویر، بخش [Cover collection](#cover-collection) در بالای همین صفحه را ببینید.

## فونت‌ها، مجوزها و نویسنده

- **فونت‌ها:** Amiri، Lateef، Gulzar، EB Garamond و Cormorant Garamond — همگی زیر پروانهٔ SIL Open Font License 1.1؛ جزئیات در `packages/fonts/LICENSES.md`.
- **مجوز کد:** هنوز انتخاب نشده است (تصمیم مالک)؛ تا آن زمان تمام حقوق محفوظ است. `NOTICE.md` را ببینید.
- **محتوا و تصاویر:** متن‌ها پیش‌نویس و در انتظار راستی‌آزمایی‌اند؛ مجوز تصاویر در `docs/phase-0/image-license-status.md` پیگیری می‌شود و هنوز تأیید نشده است. هیچ‌یک از این موارد نباید به‌عنوان واقعیت تأییدشده بازنشر شود.
- **مستندات:** وضعیت در [`docs/STATUS.md`](docs/STATUS.md)، معماری در [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)، طراحی در [`docs/DESIGN.md`](docs/DESIGN.md)، آمادگی انتشار در [`docs/release/READINESS.md`](docs/release/READINESS.md) و پیش‌بررسی استقرار در [`docs/phase-9/PREFLIGHT.md`](docs/phase-9/PREFLIGHT.md).

**نویسنده و نگه‌دارنده:** [MFC Atash](https://github.com/MFCAtash) · گیت‌هاب: [MFCAtash/PERSIANA](https://github.com/MFCAtash/PERSIANA)

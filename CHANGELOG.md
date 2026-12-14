# Changelog

## Unreleased - Build verified; A1 responsive images, A2/A2b JS diet, A3 front-end cleanup, A4 security hardening, A7 tests + A7b coverage, works-listing island, monitoring report storage, D backend (PostgresRepository), docs truth pass (verified on the owner machine, 2026-12-15)
- **The build is verified, not just written.** On `release/p0-hygiene`: `typecheck` 0, web tests **347/347** (web unit coverage **99.8% lines**), ui tests 134/134, `a11y:audit` 166 pages / 0 axe violations (every impact), `links:audit` 167/0, `smoke` 62/402/0, `static:check` 253/0, `ds:audit` 188/0, `headers:audit` 2/0, `csp:test` 8/8, `build` OK (167 static fa/en pages), `perf:budget` PASS against the tightened **180 KB** JS ratchet (`/fa/` 172.9). The "(unverified build; nothing installed/built/browser-run)" caveats on older entries below describe the authoring machine, not the current tree.
- **A1 - responsive image pipeline, site-wide.** One `<Picture>` primitive (AVIF -> WebP -> JPEG, intrinsic size, blur placeholder) now serves the royal archive + heroes, the header mega-menu, the footer map, the homepage gallery/video banner and the explore/heritage map stage. Ladder `[240,480,960,1600]` (maps `[480,720,960]`). The Qajar gallery image dropped 353.8 -> 50.4 KB and the `perf:budget` hero 24.9 -> 7.3 KB.
- **A2 - JS diet.** `perf-budget.mjs` now measures first-render transfer weight: the `<script nomodule>` core-js fallback (~38.7 KB gz) is excluded and reported separately (no supported browser requests it), and the JS ratchet is tightened 240 -> 200 KB. `@persiana/ui` exposes per-component subpaths (`@persiana/ui/components/*`, `signature/*`, `lib/*`) and all 55 app import sites (67 symbols) use them, so unused UI no longer ships on every page (Combobox etc. gone from `/fa/`); ~8.6 KB real reduction on list pages. Lazy-loading the overlays was measured to make `/fa/` **worse** (barrel duplication) and was reverted - see `docs/STATUS.md` update (h).
- **A2b - JS diet, continued (`next/dynamic`).** Once the barrel split landed, the remaining weight was *app-shared* code that most pages never use on first render, so it now loads on demand as a separate chunk (`ssr: false` client boundaries, height-reserving placeholders so CLS stays 0.000):
  - the **monitoring client** (`src/lib/monitoring/client.ts`) is no longer imported eagerly by `instrumentation-client.ts` - the shim only pulls it in when `NEXT_PUBLIC_VITALS_ENDPOINT` is set at build time, and both error boundaries import the reporter on demand, so on the default build the module is a chunk the browser never requests (~4 KB gz off every page, and no new request - the fail-closed e2e still sees zero vitals traffic);
  - the **search dialog** (`@persiana/ui` `SearchDialog`) is mounted only after the search button opens it;
  - the **lightbox** (`@persiana/ui` `Lightbox`) is mounted only after a thumbnail click (home gallery + `GalleryGrid`);
  - the home page **showcase** and **antique map** islands (`HomeShowcaseLazy`, `LazyHeritageMap`) and the work-detail map are loaded after hydration.
  Net effect: `/fa/` **184.2 -> 172.8 KB**, the shared floor **173.4 -> 171.7 KB**, the worst measured page (`/fa/works/`) **184.2 -> 177.0 KB**. The JS ratchet is tightened **200 -> 185 KB**. The framework floor (React DOM + the app-router client runtime) is ~137 KB of the total; the remaining path to the 170 KB target is the works-browser listing island (SSR a static grid, hydrate the filters on demand).
- **A2b+ - the works-listing island (`/fa/works/`, `/en/works/`, ADR-0021).** The last app-side first-render weight was the works listing (search, four filters, sort, saved searches, pagination) as one eager client component. The page is now a **server-rendered catalogue** (`WorksStaticCatalogue` renders the toolbar in its default state and every card through the shared `WorksListing`) wrapped by a client shell (`WorksIsland`) that loads the interactive `WorksBrowser` with a **bare runtime `import()`** on the first toolbar interaction (or at once when the URL already carries a query). The island chunk is **absent from the page HTML** (no `<script src>`, no preload), so a plain browse downloads none of it; the pre-hydration buffer (narrowed to the controls the island owns) replays an early interaction, and `next/dynamic`/idle-loading/a bespoke imperative grid were considered and rejected. Measured: `/fa/works/` **177.0 -> 172.6 KB** (now at/below the site floor); the JS ratchet is tightened **185 -> 180 KB**. Tests: `tests/works-boot.test.ts` (5) + `works-hydration.test.ts` (+1); full Playwright suite 324 passed / 36 skipped / 0 failed.
- **Docs truth pass.** `README.md`, the `package.json` description, the `docs/STATUS.md` header, `docs/FRONTEND-ROADMAP.md`, `docs/PROJECT-AUDIT.fa.md` and `docs/progress-model.json` updated to the verified state; `docs/PROGRESS.md` regenerated. Stale "nothing built/run" claims removed.
- **A4 - security hardening.** The enforced CSP gained `frame-src 'none'` (we embed no third-party frames; videos are native `<video>`) and `script-src-attr 'none'` (nothing emits inline `on*=` handlers); scripts keep `'self' 'unsafe-inline'` until per-page hashes fit (ADR-0015). The API now sends frame/referrer/type headers and a strict JSON CSP (`apps/api/persiana_api/security.py` + a middleware; ADR-0020) and is proven **read-only** by an HTTP test that expects 405 for POST/PUT/PATCH/DELETE on every content route, with `POST /api/v1/vitals` the single accepted write. Added the coordinated-disclosure policy `SECURITY.md`, the RFC 9116 template `deploy/well-known/security.txt` with a guard test (`npm run security-txt:test`), tightened `.gitignore` to ignore `.env`/`.env.*` (keeping `.env.example`), and added CodeQL + `pip-audit` to `.github/workflows/security.yml`. Owner-blocked: the real disclosure email/domain.
- **A3 - front-end cleanup.** Deleted three components that nothing imported any more (`CinematicIntro`, `IranMap`, `IranMapInteractive` - the old SVG maps, superseded by `HeritageImageMap`), and drove ESLint from **19 warnings to 0** without loosening a rule: fixed the real issues (a stub `postcss.config` anonymous default export, `import()` type annotations in the e2e specs, an unused `locale` parameter in `narrationFor`) and replaced the rest with scoped, reasoned disables (the deliberate static `<head>` / font `<link>`s, decorative `<img>`s, a mount-only URL-sync effect). `Picture` and `HeroTriptych` now pass `alt` explicitly and the stale `no-img-element` disables inside their `<picture>` were removed. Gates: lint 0/0, typecheck 0, web tests 201/201, build 167 pages, smoke 62/402/0, links 167/0, a11y 166/0, `static:check` 222/0, `ds:audit` 186/0, `perf:budget` PASS (JS unchanged).
- **A7 - tests for the sensitive paths.** 70 new unit tests (web 201 -> **271**, 29 -> 43 files) cover the logic that was previously unmeasured: gallery/lightbox items, the restoration before/after pair, work epigraphs, SEO metadata/robots/alternates, narration selection + presentation, work -> listing rows, royal facts/monograms/paths, the slideshow timing engine, the FLIP helper, story-variant storage (browser + SSR), the responsive-manifest resolvers, caravan-route data integrity and heading ids. Two e2e specs were added for gaps the suite did not touch: the royal archive (kings/empires/compare/dynasties) and the monitoring base proven **fail-closed** on the default build (no vitals request ever leaves the page). A shared `tests/factories.ts` builds typed fixtures. Web unit coverage rose **83.4% -> 94.7% lines** (branches 84.1 -> 86.2), and `coverage-baseline.json` was refreshed so the ratchet locks the gain.
- **A7b - the rest of the logic, covered.** 70 more unit tests (web 271 -> **341**, 43 -> 55 files) closed the remaining `src/lib` gaps, taking web coverage **94.7% -> 99.8% lines** (branches 86.2 -> 92.2): the journal loader over a virtual filesystem and the work loader's diagnostics; the listing engine's distance / name / relevance / era / UNESCO branches; the typed favourite ids and the story-state store's storage-blocked and cross-tab paths; the story-variant subscription (unmount + blocked storage); the royal accessors and the loader's loud guards over a throwaway content tree; the `PERSIANA_CONTENT_DIR` override; the monitoring client defaults (env endpoint, window targets, `sendBeacon` / keepalive-`fetch`, error handlers, fail-closed) and the responsive-manifest degradations. `coverage-baseline.json` refreshed again so the ratchet locks the gain.
- **D - real backend (`PostgresRepository` + PostGIS).** The API now has two implementations of one `Repository` interface: `FileRepository` (the content files, default and permanent fallback) and `PostgresRepository` (`apps/api/persiana_api/postgres.py`), which reads the same records back from the PostgreSQL + PostGIS *derived index*. It materialises the rows into the same `Site` objects and delegates every shaping/ranking rule to `queries.Index`, so there is exactly one definition of each response; `tests/test_postgres_map.py` proves the row -> `Site` round-trip is identical to the file loader (media/sources/components order, taxa, point, ranges). The database does the work it is good at: `map/nearby` use PostGIS `ST_DWithin` (GiST) and `ST_Distance` on `geography(Point,4326)`, search narrows candidates with the `search_vector` GIN index + `pg_trgm` `similarity()` + per-token `LIKE` (a documented superset, so the canonical Python ranking is unchanged). `PERSIANA_REPOSITORY=postgres` (+ `PERSIANA_DATABASE_URL`) selects it and probes at start-up; an unset/unreachable database logs a warning and **falls back to the files**, and `/health/ready` reports the store-specific 503. `media`/`site_sources` gained an `ord` column so gallery/source order survives the round-trip (`docs/data-model.md` + schema lint updated), and the six pre-existing ruff errors are fixed so `api.yml`'s `ruff check .` gate is green. Tests: `pytest` 85 passed / 8 skipped locally; the DB-gated tests now assert `PostgresRepository` == `queries.Index` for health, taxonomies, map, every detail, search, list and nearby, and run in CI's `postgis/postgis:16-3.4` service.
- **Monitoring report storage (ADR-0022).** `POST /api/v1/vitals` - the single write of the otherwise read-only API - validated a report and logged it but stored nothing, so Web Vitals were unactionable. Storage now sits behind one `ReportSink` interface (`apps/api/persiana_api/reports.py`), **off by default** (`PERSIANA_REPORTS_SINK=none`) so nothing is collected unless the operator asks: `JsonlReportSink` (append-only JSON Lines at `PERSIANA_REPORTS_PATH`, one compact report per line, **size-rotated** at `PERSIANA_REPORTS_MAX_BYTES`, keeping `PERSIANA_REPORTS_KEEP_FILES` rotations, thread-safe) and `PostgresReportSink` (rows in a new `monitoring_reports` table, migration `0002` + `db/monitoring.sql`). The table is **operational telemetry, not part of the content schema** - it is not in `db/schema.sql`/`docs/data-model.md`, so the seed and the schema lint are untouched. `build_sink` mirrors `build_repository`: `postgres` with no URL or an unreachable server (or an unknown value) logs a warning and falls back to `none`, and a sink that raises during a write is caught and logged - the beacon always gets its `202`. Aggregation is a **pure** function (`reports.summarize`): counts (reports/vitals/errors/paths) and the p50/p75/p95 of each metric per path and overall, reading either the stored `{type,...}` or the row `{kind,...}` shape; `python -m persiana_api.reports rollup` (`--json`, or `--database-url`) prints it and `… prune --keep N` trims the database. Deliberately **no read endpoint**, so the API stays read-only-plus-one-POST and no admin-auth surface is invented before the host is chosen. Tests: `tests/test_reports.py` (28 new - sinks, rotation, `build_sink` fallbacks, `summarize`/`percentile`, migration static) plus HTTP persistence/default checks in `tests/test_monitoring.py`; suite **121 run / 8 skipped** (unittest; pytest 113), `ruff` clean, contract unchanged.

## Unreleased - Source citations, editorial components, security-header hardening
- **Sources now appear on work pages.** `SourcesList` existed but only architecture/journal pages used it, so a published work never showed its sources. The work page renders it after the text; each entry has `id="src-<n>"` and `:target` is highlighted.
- **`<Cite n={k} />`** (`@persiana/ui`): inline `[k]` marker linking to `#src-k`; localized digit and accessible name through the MDX components map (`Work.citeLabel`, fa/en). A bad `n` throws. The content loader reports a `<Cite>` with no matching frontmatter source as a content **error** (`lib/content/cites.ts`, `tests/cites.test.ts`). Works in `.mdx` only: drafts (`.draft.md`) are plain markdown.
- **`PullQuote`, `Accordion`/`AccordionItem`** (native `<details>`, no JS, tokens only) in `@persiana/ui`, also available in `.mdx`; stories + tests (`tests/editorial.test.tsx`).
- **Draft badge** in the work header next to the title (the page already had the draft note and the "unverified" row).
- **Security headers (ADR-0017):** `scripts/lib/headers.mjs` single source; HSTS, COOP, CORP, X-Permitted-Cross-Domain-Policies, wider Permissions-Policy; CSP lines brought back in line with `scripts/lib/csp.mjs`; nginx fixed so HTML pages actually get the headers (shared snippet included in every location); `npm run headers:audit` + `headers:test`, wired into CI and `selftest:tools`. CSP is still Report-Only; no HSTS preload.
- **Backend + database (phase 8 start, ADR-0018), `apps/api`:** framework-free query core (`content`, `queries`, `textfa`, `geo`) that reads published+verified works from `content/` and returns exactly the shapes of `api/openapi.yaml`; thin FastAPI layer (`app.py`, contract-first, ETag, `{code,message}` errors); PostgreSQL/PostGIS `db/schema.sql` from `docs/data-model.md`; Alembic migration `0001`; seed (`persiana_api.seed`: deterministic UUIDv5 rows, parity check, upsert+delete sync); Dockerfile; `.github/workflows/api.yml` (tests, PostGIS migration up/down/up, schemathesis advisory). 69 tests: 56 run here (contract-validated, mutation-checked), 13 skipped because FastAPI/PostgreSQL were unavailable. With today's content (0 published of 10) every list is empty by design. `npm run api:test`, `npm run api:seed:dry`.
- Checked here: new components rendered with React 19 SSR (13 checks), header audit + 12 unit tests (also mutation-style: each weakness is detected), ds-audit, static-check, syntax of every changed TS/TSX file. **Not checked:** `tsc`, ESLint, Vitest, `next build`, Storybook, a browser.

## 0.17.0 - Measurable progress, content work orders, next-steps list (unverified build; nothing installed/built/browser-run)
- **`npm run progress`** (`scripts/progress.py`, `docs/progress-model.json`): written vs verified per phase, per track and overall; the content line is computed from `facts.md`, `media.yaml`, the licence register and the body files. Self-test is a `phase7:check` gate.
- **`npm run content:brief`** (`scripts/content-brief.py`): `docs/content-work/<slug>.md` for persepolis, persian-garden, takht-e-soleyman (or `--all`): UNESCO identity check, every claim with the kind of source it needs, image licence status, promote steps. Never edits content, never invents a source.
- `docs/phase-7/NEXT-STEPS.fa.md`: the six remaining front-end steps (run, fix, audits, content, design, release) with who/command/expected output.
- Roadmap v6.5 (`docs/roadmap/PERSIANA-Final-Roadmap-v6.5-Phase7-tooling.txt`): sections 31-32 record phases 4-7 (the roadmap had stopped at phase 3) and the measured-progress tooling.
- Not done because it cannot be done here: the real install/build/test run, Figma, content sourcing, licences, domain/host.

## 0.16.0 - One-command verification (7.0-7.3) and measured case study (7.6) (unverified build; nothing installed/built/browser-run)
- **`npm run phase7:run`** (`scripts/phase7-run.mjs`): ordered chain doctor -> install/ci -> tokens/contrast/fixtures/contract -> lint -> typecheck -> unit + coverage ratchet -> build -> smoke/ds/net audit -> links/hreflang/sitemap -> perf -> CSP -> SBOM -> npm audit -> Storybook -> Playwright + axe -> Lighthouse CI -> review shots -> case-study fill -> `phase7:check`. Continues after failures by default; `--stop`, `--quick`, `--browsers` (Firefox/WebKit/Pixel 7/iPhone 14), `--docker` (visual baselines), `--only=`, `--dry-run`. Writes `docs/phase-7/phase7-run-report.md` and `phase7-return-pack.zip` (one file to send back). Tested offline: dry-run plan, `--only=gates,casestudy` end to end (report, steps.json, zip).
- **`npm run case-study:fill`** (`scripts/case-study-fill.mjs`): fills the case-study Results table from real outputs only (Lighthouse worst run, perf report, coverage summary, e2e status); `--check` fails while any `[MEASURE]` remains. Self-test `scripts/test-case-study-fill.mjs` (found and fixed a rounding bug: CLS 0.04 printed as 0).
- **`phase7:check`** now also gates: Lighthouse thresholds per run (verified to fail on planted bad data), coverage baseline, Storybook build, case study complete; plus the self-test and plan of the new tools.
- `docs/phase-7/STEP-7.0-RUNBOOK.fa.md` rewritten around the single command; `docs/phase-7/README.md` lists what was added and what code cannot do (Figma, sourced content, staging testers).
- Not done because it cannot be done here (no network, no Figma, no sources): the real install/build/test/Lighthouse/axe run, 7.4, 7.11, any content for 7.7-7.10 (nothing was invented). Offline gates: `static:check` 0 problems, `ds:audit` 0, selftests pass.

## 0.15.0 - Phase 7 tooling and front-end completion (unverified build; nothing installed/built/browser-run)
- **7.7 Journal:** index lists listable articles (cards); article page template `apps/web/templates/journal-article-page.tsx` (contents, reading progress, print, sources, related works, JSON-LD); `npm run journal:status|enable|disable` installs the route only when a published + verified + sourced article exists (empty `generateStaticParams` under export stays untested); CI runs `journal:status`; `content/journal/_template`.
- **7.8 Architecture element descriptions:** `architecture-model.ts` (Zod + publish policy), `architecture-content.ts` loader (`content/architecture/<key>/<locale>.mdx`), element page renders a verified description + visible **Sources list**, indexable per language only then; `content/architecture/_template`. No description was written (no source exists).
- **`SourcesList` component** + `Sources` messages (fa/en) used by element and journal pages.
- **7.12 Map clustering:** `lib/cluster.ts` (pure, deterministic) wired into `ExploreMap`; inactive below 24 pins (today 10 -> map unchanged); focusable cluster bubble with count; ADR-0016.
- **7.2 Audits:** `scripts/links-audit.mjs` (internal links/anchors, canonical, hreflang reciprocity, h1, html lang/dir, sitemap vs noindex) with self-test (9 planted errors found); Playwright `E2E_BROWSERS=all` adds Firefox, WebKit, Pixel 7, iPhone 14 (`npm run e2e:browsers`); Lighthouse (main) now covers every indexable route x fa/en + 3 works.
- **7.3 Security:** `scripts/sbom.mjs` (CycloneDX 1.5 from package-lock.json) + self-test + CI artifact; `npm run csp:enforce`.
- **7.5/7.6 Release:** workflow `deploy-production.yml` (tag v*: content gate, indexing ON, export audits, CSP enforce, refuses X-Robots-Tag, SBOM, Cloudflare Pages, production environment approval) and `deploy-storybook.yml`; `docs/phase-7/DEPLOY-RUNBOOK.md`; draft `docs/case-study/FRONTEND-CASE-STUDY.md` (measured numbers are placeholders).
- **`npm run phase7:check`:** one PASS/FAIL/SKIP table for all release gates (offline-safe, never a fake PASS); `npm run selftest:tools`.
- **Docs:** `docs/phase-7/` (README with 7.0-7.12 status, STEP-7.0 runbook (fa), JOURNAL, ARCHITECTURE-ELEMENTS, TIMELINE-VIDEO-DATA, EN-TRANSLATION-GUIDE, BROWSER-MATRIX, FIGMA-COMPARE, DEPLOY-RUNBOOK, OWNER-DECISIONS (fa)).
- Tests added: `architecture-model`, `cluster` (vitest). Offline gates after this change: `static:check` 0 problems, `ds:audit` 0, `net:audit` clean, `csp:test` 8/8, tool self-tests pass. **Not run (no network):** install, tsc, lint, vitest, build, Playwright, axe, Lighthouse, Docker. Not possible here: 7.0 (needs owner machine), 7.4 (needs Figma file), domain/HTTPS, user test, content verification, licences.

## 0.14.0 - Front-end completion pass: section numbers, element pages, timeline, video, journal pipeline (unverified build)
- **Section numbers wired into article headings:** `rehypeSectionNumbers` (runs after rehype-slug, ids/ToC unchanged) prefixes each `h2` of a work with the Phase 4 `SectionNumber` markup; only the first carries `data-sig` (page budget <= 3). `SectionNumber` gained `counted`.
- **Architecture element pages** `/architecture/<element>/` (5 elements, both locales, noindex until a sourced `description` exists). Shows works whose own text uses the term (derived cross-reference, labelled unverified). Index now links to each element.
- **Per-work timeline** (`meta.yaml: timeline:`) and **self-hosted video** (`media.yaml: videos:`) rendered on the work page through `Timeline` / `VideoFacade`. A timeline event shows only if `verified: true` + `source` + a title in that language; videos only if `approved`. `sync-assets` copies approved video/poster/caption files; `validate-content.py` checks them. Nothing renders today because no such data exists (nothing was invented).
- **Journal pipeline:** schema + loader + listing policy (published, verified, >= 1 source) with tests; the route file is documented in `docs/phase-6/JOURNAL-ROUTE.md` and intentionally not switched on (empty `generateStaticParams` under `output: export` is untested).
- Tests: `section-numbers`, `architecture`, `timeline-video`, `journal` (vitest), `e2e/phase7.spec.ts`, SectionNumber `counted` (ui). `static:check` now reads up to 4000 chars of a component for props (VideoFacade false positive).
- Offline gates after this change: `static:check` 0 problems (97 files), `ds:audit` 0, `net:audit` clean, `csp:test` 8/8. Not run (no network here): install, tsc, lint, vitest, build, Playwright.

## 0.13.0 - Phase 6b: search and reading UX (unverified build)
- Global search: header button and "/" key open a dialog over the static index (keyboard navigation, focus restore, "no results"/error states; heritage works only until other kinds have pages).
- Work page: scroll-spy table of contents + collapsible contents block on phones (the old ToC was desktop-only), reading-progress bar, copy-link and print, print stylesheet (system colours only).
- Tests: `search-ui.test.ts`, `e2e/ux.spec.ts` (search incl. axe, ToC spy, phone contents, progress, copy link, print). Stories for Timeline/VideoFacade.
- `docs/FRONTEND-ROADMAP.md`: single status table for components, pages, UX features and gates.

## 0.12.0 - Phase 6 (media and interaction) + content/release tooling (unverified build)
- **Fix (build blocker):** `Dialog`, `Lightbox`, `Tabs`, `Tooltip` in `@persiana/ui` use hooks but lacked `'use client'`; Server Components import the barrel, so `next build` would fail. `static:check` now guards every file.
- UI: `Timeline`, `VideoFacade` (click-to-load, self-hosted only, visible credit and caption notice); web: `Reveal`/arch reveal and `PageTransition` (motion only with no-preference, never on first paint, nothing hidden without JS), related works scoring, inscription-year timeline on Architecture.
- CSP: `scripts/csp.mjs` (audit/write, report-only or enforce, optional per-page hashes), `scripts/lib/csp.mjs`, `npm run csp:test`; ADR-0015.
- Content workflow: `content:queue` (readiness per work, writes `docs/phase-5/CONTENT-QUEUE.md`), `content:mvp` (exit 1 until >= 3 works READY), `content:promote <slug>` (fa.draft.md -> fa.mdx only when every claim has a source; never marks anything verified).
- Tests: `related.test.ts`, `phase6.test.tsx` (ui), `e2e/phase6.spec.ts` (CLS <= 0.1 on every page, reduced motion, no-JS, console errors).
- Docs: `docs/phase-6/` (README, second user-test protocol), `docs/release/RELEASE-CHECKLIST.md` (v1.0.0), `docs/phase-5/CLOSEOUT.md` (empty template).

## 0.11.1 - Phase 5 verification kit (5.15 / 5.16)
- `npm run verify:phase5` (one command: static, DS audit, network audit, doctor, tokens, lint, typecheck, unit, coverage, build, smoke, export net audit, perf, e2e+axe -> `docs/phase-5/verify-report.md`); `--quick`, `--only=`, `--keep-going`.
- `npm run static:check`: offline cross-check of imports/exports, message keys, CSS class names and UI props for code that has not been compiled (77 files, 0 problems; self-tested with planted errors).
- `npm run review:shots`: screenshots of every page x 6 widths x fa/en + `layout-report.json`/`PROBLEMS.md` (overflow, nav wrapping, broken images, console errors).
- Header: below 1200 px the menu button stays (6 links + favourites + language do not fit at 1024).
- `docs/phase-5/VERIFY.md` (run guide, visual checklist, expected first-run failures, close-out criteria). CI also runs `static-check`.

## 0.11.0 - Phase 5 pages (unverified build)
- Pages: gallery, favourites, architecture, journal (index), about, contact (mailto), privacy; error/loading/not-found per route group; home extended; works list with province/period/type/sort/pagination in the URL.
- Favourites (localStorage `persiana:favorites:v1`, cross-tab sync, SSR-safe), Lightbox gallery with always-visible credit, `sitemap.xml`/`robots.txt` (closed until release), `pageMetadata` (canonical, hreflang, OG), translation-pending pages stay noindex.
- **Fix:** client components `WorksBrowser`/`ExploreMap` lacked their message namespaces (`LocaleShell` sent only Nav+Common).
- Tooling: `ds:audit`, `net:audit`, `phase5:check`; smoke now reads `lib/routes.json` and checks robots/sitemap; e2e `phase5.spec.ts` (6-width matrix, touch targets, favourites, filters, lightbox, no outbound network); axe covers every route.
- ADR-0014; `docs/phase-5/README.md`. Nothing here was installed, type-checked, built or browser-tested (no network): see that README.

## 0.10.0 - Phase 4 design system in code, first-run tooling (unreleased)
- `@persiana/ui` 0.2.0: Button, Card, Input/Textarea/Select, Tabs, Dialog, Lightbox, Tooltip, Pagination, Skeleton; signature elements PersianPattern (parametric), OrnamentalDivider, FriezeStrip, RosetteLoader, SectionNumber; typed geometry port; `components.css` (tokens only).
- Stories for all of them (Theme x Direction), unit + axe tests (not yet run with Vitest: no network when written).
- `npm run doctor` (preflight), `npm run smoke` (audit of the static export; also in CI), `npm run cf:setup` (Cloudflare Pages preview secrets/variables via gh), `first-run:docker`.
- `npm run first-run` / `first-run:b` (writes `docs/phase-3/first-run-report.md`), `docs/phase-3/FIRST-RUN.md` (steps A and B, Cloudflare Pages setup), `docs/phase-4/README.md`.

## 0.4.0 - Roadmap v6, pilot = ten supplied works (2026-11-02)
- Decision D1 closed (ADR-0007). `docs/roadmap/PERSIANA-Final-Roadmap-v6-Pilot10.txt` replaces v5: new pilot list, content batches B-E re-cut (20 remaining works; Iran now 30 per UNESCO states-party page, Alamut 2026), updated phase-0 items, new section 26.
- Added `content/heritage/_pilot.yaml`, `facts.md` skeletons (84 claims) and tailored `media.yaml` for all ten works.
- Added `scripts/media-intake.py` (photo intake and licence audit) and `scripts/pilot-status.py`.
- PRD, STATUS, CONTENT, sitemap and review updated; package.json 0.4.0.

## 0.3.0 - Roadmap v5, frontend-first (2026-11-02)
- New `docs/roadmap/PERSIANA-Final-Roadmap-v5-FrontendFirst.txt`: section 9 rewritten (front end first, release v1.0.0 at end of phase 7; backend moved to phase 8, full DevOps to phase 9), new section 25 (changes and status).
- ADR-0006 (frontend-first sequencing), `docs/STATUS.md`.

## 0.2.0 - Phase 2 foundations (2026-11-02)
- Added 2.1 art direction: 3 identity keywords, 28-reference mood board (md + html).
- Added 2.2 brand: ivan-and-star symbol, constructed wordmark, 5 lockups x 3 colour versions, favicon/app-icon set, brand guidelines and sheet.
- Added 2.3 tokens: single JSON source, CSS/Tailwind/TS/DTCG/Tokens Studio/Figma outputs, contrast gate (100 checks).
- Added 2.4 SVG library: 5 patterns, 5 friezes (tile + strip), 5 rosettes, 5 dividers, 4 frames (clip + outline), sprite, manifest, verification.
- Added 2.5 components: specification for 8 base components with all states, rendered state sheet in 4 panels (2 themes x LTR/RTL).
- ADR-0004 (token pipeline), ADR-0005 (SVG ornaments). PRD and ARCHITECTURE updated.

## 0.1.0 - Phase 1 pack
PRD, architecture, DevOps, content, sitemap, data model, API contract, content schema, ADR-0001..0003.

## 0.4.1 - Bisotun photos (2026-11-03)
- 7 Bisotun photos ingested via media-intake.py (hero, overview, 2 portrait, 2 detail, 1 context); all `needs-review` (no source/author/licence; all below 800px short side; hero 1050w; two carry karnaval.ir watermark; one has a text overlay; one looks like a non-photographic render).
- Four Taq-e Bostan photos kept separately in content/media-extra/taq-e-bostan/ (not Bisotun).

## 0.4.2 - Takht-e Soleyman photos (2026-11-03)
- 8 photos ingested (hero, 2 detail, context, 4 overview); all needs-review: no source/author/licence, all below 800px short side, hero 740w, several with site logos/watermarks or text overlay. No portrait crop yet.

## 0.4.3 - Naqsh-e Jahan photos (2026-11-03)
- 8 photos ingested (hero, context, 2 detail, 3 overview, 1 portrait); all needs-review: no source/author/licence; hero is 1400w with respina24 watermark; most below 800px short side.

## 0.4.4 - Naqsh-e Jahan images set to approved by owner override (2026-11-03)
- All 8 images marked approved in media.yaml and audit CSV, copied to content/heritage/naqsh-e-jahan/images/. Source/author/licence remain blank and the override is recorded in notes.

## 0.4.5 - Armenian ensembles photos (2026-11-03)
- 6 photos ingested (hero, 2 portrait, component-2, interior, context), all needs-review. Components 1 (St. Thaddeus) and 2 (St. Stepanos) have images; component 3 (Zorzor) none. Vank (Isfahan) and an unidentified brick church are context only. One Khor Virap (Armenia) photo kept in content/media-extra/khor-virap-armenia/.

## 0.4.6 - Shushtar photos (2026-11-03)
- 4 photos ingested (hero, overview, portrait, detail), all needs-review: no source/author/licence; one watermarked; 3 of 4 under 800px short side.

## 0.4.7 - Persian Garden photos (2026-11-03)
- 19 photos ingested (hero, portrait, detail, overview; component-3 Fin x3, component-4 Eram x2, component-5 Shahzadeh x6, component-6 Dolat Abad x2; 2 context). One exact duplicate (Shahzadeh) received and skipped. All needs-review. Components 1, 2, 7, 8, 9 have no photos. Two pavilion photos appear to be Qazvin's Chehel Sotoun, not one of the nine; kept as context.

## 0.4.8 - Hyrcanian Forests photos (2026-11-03)
- 7 photos ingested (hero, 2 overview, detail, 3 context); one exact duplicate skipped. All needs-review; none identify the specific component/location; no portrait crop. All 10 pilot works now have at least photos received.

## 0.4.9 - Pasargadae photos (2026-11-03)
- 7 photos of the Tomb of Cyrus ingested (hero, overview, 2 portrait, 3 context); all needs-review. No photos yet of Tall-e Takht, the Gate/Audience/Private palaces or the royal garden; no architectural-detail image.

## 0.9.0 — Phase 3 completed as far as offline work allows
- 3.5 `@persiana/api-client` (Zod, timeout/retry, ApiError) + MSW mocks (incl. API-down) + data-source adapter with degraded-mode fallback; OpenAPI contract checker (`scripts/check-api-contract.py`, fixtures from content, self-tests).
- 3.6 `@persiana/search` (Persian-aware, dependency-free, 9 tests), build-time docs + `WorksBrowser` (search, category chips, ?q=), static GeoJSON.
- 3.7 Storybook 9 config (themes × RTL/LTR, a11y addon errors fail), stories, RTL + axe component tests.
- 3.8 Playwright: navigation/search/work/map/a11y specs, visual specs (Docker-only), pinned image + runner script.
- 3.9 CI: quality/build/e2e/lighthouse, coverage thresholds + ratchet, security (audit, gitleaks, dependency review), dependabot. 3.10 preview + staging deploy workflows (Cloudflare Pages, noindex).
- 3.11 sharp image pipeline (AVIF/WebP/JPEG, blur), `<ResponsiveImage>`, JSON-LD (no geo until verified), OG images, perf budget script + budget file. ADR-0012, ADR-0013, docs/ci.md.
- Not verified offline: everything that needs the installed npm packages (see docs/phase-3/README.md).

## 0.8.0 — Phase 3 foundation (monorepo, tokens+fonts wiring, next-intl, content layer)
- Monorepo (npm workspaces): `apps/web` (Next.js 16, App Router, TS strict, Tailwind 3 + token preset, next-intl 4, static export), `packages/ui` (primitives + ui.css generated from the Phase 2 comps), `packages/shared-utils` (normalizeFa, digits, locale, cn; 12/12 tests pass), `packages/design-tokens`, `packages/fonts`.
- Tokens + fonts: `tokens.css` and `ui.css` imported in both root layouts; `<html lang dir data-theme>` server-rendered per page via route groups (ADR-0010); Amiri/Lateef from `/fonts/fonts.css`.
- i18n: `/fa` (RTL, default) and `/en` (LTR), `localePrefix: always`, no middleware; messages fa/en with parity test; language switch; hreflang alternates; all pages noindex until the release gate.
- Content layer (ADR-0011): Zod schemas (draft-tolerant, publish-strict), loader for `_pilot/meta/media/_geo` + `fa.mdx|fa.draft.md`, markdown/MDX rendering, TOC, GeoJSON, image credit rules; `scripts/validate-content.py` (+ shared fixtures, 12/12) validates all 10 works with 0 errors; `content:release` gate.
- Pages: home, works list, work detail (10 works), explore (SVG map + list), static 404.html.
- Fixed a Phase 2 defect found by the new map test: the schematic Iran outline was clipped at the south (viewBox 800x520). New projection/viewBox 660x580 in comps, prototype and app.
- NOT verified offline: `next build`, ESLint, web/ui Vitest, rendering of the React pages (no network, dependencies not installed). See docs/phase-3/README.md.

## 0.7.0 — Phase 2 development (2.1–2.11 as far as code can go)
- 2.1/2.2 extended: composition rules, photography/motion/iconography, anti-cliché list, logo usage, OG images (fa/en); `docs/design/SIGNOFF.md`.
- 2.5 extended: page-level components + `components-extended.html` (both themes, fa/en). Fixed a hard-coded colour in the lightbox placeholder (caught by the new gate).
- 2.6 Figma build guide (the .fig itself is the owner's step).
- 2.7 wireframes (9 pages, mobile + desktop). 2.8 high-fidelity comps: 9 pages x fa/en, fixed theme per page, screens at 390/1440.
- 2.9 interactive prototype (hero, arch reveal, lightbox, map, reduced motion; tested).
- 2.10 user-test kit. 2.11 automated Design Review Gate (18 pages x 14 checks, 0 failures) + owner checklist.
- Open: Figma file, real user test, owner judgement items in the gate report, licensed photos, verified texts.

## 0.6.0 — Phase 0 completion (Persian fonts, tooling, register)
- Persian fonts: Amiri (display+reading) and Lateef (UI): `packages/fonts`, `apps/web/public/fonts`, ADR-0008, tokens 1.1.0 (`--font-ui`), Persian lockup rebuilt with embedded Amiri Bold subset, pairing test page.
- `scripts/check-env.mjs` (tool/network reachability), `scripts/license-register.py` (image licence register: export/apply/report/gate), `scripts/phase0-check.py` (exit check).
- ADR-0009 static host (proposed: Cloudflare Pages + Nginx fallback), `deploy/` templates, README, PREREQUISITES, repo files (.nvmrc, .editorconfig, .gitattributes, CI, CONTRIBUTING, NOTICE), F1/F2 handoff and provisional MDX template.
- Fixed: photo count is 81 (not 74).
- Open (owner): F1/F2, photo licences (0 verified, ~22 need replacement), run env:check, confirm host/domain, brotli for .woff2.

## 0.5.0 - All photos approved by owner override (2026-11-03)
- All 81 images of all ten works set to `approved` in media.yaml and the audit CSV, copied to content/heritage/{slug}/images/. Phase-0 Persepolis (10) and Chogha Zanbil (5) images registered in media.yaml. Source/author/licence stay blank; override recorded in each note. Taq-e Bostan and Khor Virap photos remain outside the pilot works.

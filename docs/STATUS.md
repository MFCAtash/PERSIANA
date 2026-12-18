# PERSIANA project status (rebuilt 2026-12-14; the roadmap-v6 snapshot below is kept as history)

**Current — verified on the owner machine (`release/p0-hygiene`; performance/media pass 2026-12-18, other gates last verified 2026-12-16).** The site is built and green: `typecheck` 0 errors; 627 JS tests (web 427, ui 138, api-client 14, shared-utils 13, search 35) + Python API **144 passed** with dev extras against a real PostgreSQL 18.7 + PostGIS 3.7.0 (134 passed / 10 DB-gated skipped without a server); web unit coverage **99.8% lines** (ratchet locked); `a11y:audit` 168 pages × 3 viewports / 0 axe violations at every impact; `links:audit` 169/0; `smoke` 64 pages / 394 refs / 0; `static:check` 288/0; `ds:audit` 211/0; `headers:audit` 2/0; `csp:test` 8/8; `security-txt:test` 5/5; `lint` 0 errors / **0 warnings**; `build` OK (171 static fa/en pages); `perf:budget` PASS against the tightened ratchets (JS 176 / CSS 51 KB; 2026-12-18 final: JS 170.7–175.2, CSS 46.2–47, fonts 88.6–131.8/175 KB, preloaded image 12.2/40 KB). Mobile lab LCP (`perf:lcp`, Pixel 7 / Slow-4G / 4× CPU): all 20 sampled routes **PASS** (1036–2436 ms single runs); 3-run medians `/fa/` **1612 ms**, `/fa/works/persepolis/` **2388 ms**, `/en/works/persepolis/` **2444 ms**, `/fa/explore/` **2296 ms**, `/fa/kings/cyrus-the-great/` **1888 ms**, `/fa/empires/sasanian/` **2280 ms**, `/fa/kings/malik-shah-i/` **2240 ms**; all 31 Persian royal detail pages PASS single-run (1260–2320 ms); mobile CLS 0.000–0.005 after Gulzar `font-display: optional`; desktop 20-route sample PASS 76–1080 ms, CLS ≤ 0.001. Royal archive complete: **22/22 king covers, 9/9 government covers, 71 royal images**; one verified bilingual journal article is live. Security: CSP enforced with `frame-src 'none'` / `script-src-attr 'none'`; the API is read-only (single POST = vitals) with its own hardened headers; disclosure policy `SECURITY.md` + `security.txt` template in place (ADR-0020). Tests (A7 + A7b): sensitive paths have unit + e2e guards — gallery/lightbox, restoration pair, poetry, seo, narration, listing rows, royal facts, the slideshow engine, flip, story-variant, responsive resolvers, caravan routes, rehype ids, the journal/work loaders and reading helpers, the listing engine, favourites/story store, the royal accessors and loader guards, the monitoring client defaults, plus e2e for the royal archive and monitoring fail-closed.

| Phase | Name | Status (2026-12-15) |
|---|---|---|
| 0 | Prerequisites | Partly done: ten works + texts received. **Open (owner): photo licences (0/109 verified), host/domain, F1/F2 files, `env:check`** |
| 1 | PRD, IA, data model, API contract | Draft pack delivered; contract checker passes; exit criteria not owner-approved |
| 2 | Visual identity and UI/UX | 2.1-2.5, 2.7-2.11 delivered. **Open (owner): Figma file (2.6), second user test** |
| 3 | Frontend infrastructure and slice | **Built and verified** (build, type-check, tests and audits above) |
| 4 | Design System in code | **Built and verified** (Storybook stories + tests; `ds:audit` 0) |
| 5 | Pages | **Built and verified** — 167 static pages fa/en; a11y 166/0; links 167/0 |
| 6 | Media and interaction | Components + the A1 responsive image pipeline **built and verified**; per-work media waits on verified dates / approved assets |
| 7 | QA, performance, SEO, a11y, release v1 | Tooling and gates **run and green** locally; the release itself is blocked on content/licences/domain |
| 8 | Backend and data connection | **Run and verified against PostgreSQL 18.7 + PostGIS 3.7.0**: Alembic 0001/0002 up→down→up (19 tables), seed, `PostgresRepository`, report sinks, 10 DB-gated parity/integration tests (pytest 144), Schemathesis 4.34.4 0 failures across 4 seeds, live server on the Postgres repository; `NEXT_PUBLIC_USE_API` live path and static fallback browser-verified for search, the explore map and work facts. Rate limiting + `X-Request-ID` + access log (38 tests) and ranking parity with `@persiana/search` (shared fixture) are done. **The full local staging round-trip is proven (file repo + Postgres, live then API-down): `docs/phase-8/STAGING.fa.md`.** Open: the hosted staging deploy (owner host/domain/credentials) |
| 9 | Full DevOps, hardening, v2 | Operation tooling written **and tested offline**: content/DB backup + restore (SHA-256 manifest, 7 daily + 4 weekly retention) + 12 tests; a **backup/restore drill** that runs the real CLIs end-to-end (`scripts/backup-drill.mjs` + 7 tests, evidence in `docs/phase-9/BACKUP-DRILL.md`); server scheduled-backup assets (`deploy/systemd/persiana-backup.{service,timer}` + cron wrapper + optional age/rclone, 6 checks); release rollback + 6 tests; uptime webhook alerting; `compose.prod.yml` (+9 checks); Trivy workflow; workflow validator (9 tests); and a **read-only deploy preflight** (18 checks, 14 tests, `docs/phase-9/PREFLIGHT.md`) with the connect runbook `docs/phase-9/DEPLOY-CONNECT.fa.md`. **Preflight and drill actually ran here.** Still unverified: no remote/tokens/domain and no Docker daemon, so no workflow, image, compose stack or remote deploy has actually run |
| Content line | 10 pilot works | C0/C1 done; C2 onward open; **0/10 published, 0/109 licences verified**. One honest go/no-go report: `docs/release/READINESS.md` (`npm run release:readiness`); owner playbook `docs/content-work/README.fa.md`. The launch gate is now switchable: `content:release --gate=mvp` (≥3 published READY) vs `--gate=release` (all 10 + geo), selected in CI by the `CONTENT_GATE` variable |

Tools: `npm run progress` (written vs verified), `python3 scripts/pilot-status.py`, `python3 scripts/media-intake.py`. The dated updates below are the chronological log and are kept as written (some numbers in them predate the first successful build).

## Update 2026-12-16 (heritage journal: first verified article, reading tools, OG cards)

Option ۵ — «مجلهٔ میراث» / «روایت‌ها» — is complete with its first verified article,
`ten-iranian-world-heritage-works`, published in Persian and English.

- **First article** (`content/journal/ten-iranian-world-heritage-works/{fa,en}.mdx`): dated
  2026-12-16, published + verified, 10 related pilot works, 12 UNESCO source records, 30 citation
  links, 3 tables, 7 contents entries, and a 10-item visual ribbon ordered by UNESCO inscription year
  (1979, 1979, 1979, 2003, 2004, 2006, 2008, 2009, 2011, 2019). No image is used without a licence;
  the visual is drawn from `WorkMark`.
- **Journal index** (`/fa/journal/`, `/en/journal/`): cards with localised date (Persian calendar
  for fa, Gregorian for en, UTC), title link, summary, reading time, read button and verified badge.
  Reading helpers in `lib/reading.ts` strip MDX syntax before counting words; speeds are 180 wpm fa
  and 200 wpm en, giving **8 min (fa) / 7 min (en)** on both index and article.
- **Article page**: the route is installed (`journal:enable` status: INSTALLED; 2 listable files).
  Adds reading meta with live percentage, copy link (clean URL, status resets), print, progressive
  native Web Share via `useSyncExternalStore`, reading comfort, scroll-spy contents (collapsible on
  phones), numbered sources with `#src-N` anchors, related works, `Article` + `BreadcrumbList`
  JSON-LD, and per-locale OG cards from `scripts/generate-journal-og.mjs` (git-ignored
  `public/og/journal/`, chained in `prebuild`). The sitemap lists an article only when it is listable
  in both locales; `smoke-routes.mjs` reuses the journal scanner so listable articles are audited.
- **Fixes found during verification**: English title/badge contrast raised to the strong accent token;
  article grid items constrained with `min-inline-size: 0` so wide English tables scroll inside
  `.table-scroll` at 390 px instead of widening the page; the eight-item primary nav now compacts in
  English and in the 1024–1099 px band without overlapping the brand or tools; removed the last
  un-tokenised shadow literal in the royal emblem so `ds:audit` is clean.
- **Verified**: `web` 425 tests / 68 files, `ui` 138 tests / 12 files, `typecheck` 0, `lint` 0,
  `static:check` 289/0, `ds:audit` 211/0, content validation 0 errors, journal status INSTALLED,
  `build` OK (171 pages), `perf:budget` PASS (max JS 175.5/176, CSS 51/51 KB), `links:audit` 169/0,
  `smoke` 64 pages / 394 refs / 0, `a11y:audit` 168 pages × 3 viewports = 504 checks / 0
  violations (journal: 4 pages × 3 = 12 checks / 0). Browser verification on the static export:
  fa/en index and article, reading meta 0→100%, progress bar, contents scroll-spy, citation targeting, copy-link + reset, print hiding,
  native-share stub payload, reduced motion, mobile 390 px overflow checks, mobile scrollable ribbon,
  OG files in the export, and header fit at 1024–1600 px in both locales — all pass with 0 console
  or network errors.

## Update 2026-12-16 (dynamic identity: complete Haft-Eghlim theme switcher + per-work OG cards)

Option ۶ — themes + OG — is complete.

- **Complete Haft-Eghlim theme switcher**: the header panel now lists all twelve art-and-architecture
  theme families and all nine base maqams in two named groups (12 + 9 buttons, accent swatch per
  option via `swatchFor`/`CORE_SWATCH`), with the cinematic/editorial mode toggle and reset. The panel
  scrolls inside a capped popover and stays lazy-loaded on first open. `ThemeSwitcher.tsx`,
  `ThemeSwitcherPanel.tsx`, `haft-eghlim.css`; new `theme-switcher-complete.test.tsx` and the existing
  switcher test label corrected to «پیش‌فرض». Browser-verified on `/fa/works/persepolis/` and
  `/en/explore/` (desktop and mobile): picking a base maqam (`adobe-sun`, `lapis-night`), a family
  (`persian-garden`, `shushtar-water`), switching mode to cinematic, restoring the saved choice on
  another page via localStorage, and resetting.
- **OG card for every work**: `apps/web/scripts/generate-work-og.mjs` draws 1200×630 cards for all
  10 works × fa/en (20 PNGs) into git-ignored `public/og/works/`, wired as `og:works` and added to
  `prebuild`. Work page metadata now emits `image: /og/works/<slug>-<locale>.png` with the work name
  as alt. Together with the royal cards (22 kings × 2 = 44, 9 governments × 2 = 18) every
  work/king/government page now has its own OG card.
- Verified: every `/fa` and `/en` work page emits its own `og:image` and all 20 files exist in the
  export; card dimensions and layout inspected; perf budget PASS (JS max 175.2/176 KB, CSS 50.6/51 KB);
  `web` 422 tests, `ui` 138 tests, typecheck 0, lint 0, build OK (169 static pages).

## Update 2026-12-16 (explore map: clickable pin links, type + period filters, counts)

Option ۲ — the explore map — is complete.

- **Pins are now real links** to `/works/<slug>` (every point opens its work; hover/focus previews the
  pin in the selection card with name, province, period and the «خواندن اثر» link). The list beside
  the map is also a list of direct links, and the compact/home variants keep their existing props.
- **Type + period filters** on the full `/explore/` map (`filterable`): chips for work type
  (`فرهنگی` / `طبیعی` from `category`) and recorded period (`هخامنشیان`, `ایلام`, `ساسانیان`,
  `صفویان`, `ارمنی`, `ایرانی` from the owner's `civilization` text), with a live `aria-live` count
  (`۱۰ اثر`) and an explicit empty state. Filtering narrows pins, list and selection card together.
- **Period data comes from the owner's own intake**: `WorkMetaSchema` gained optional
  `period`/`civilization`; `loadAll` copies them from `_pilot.yaml` when `meta.yaml` leaves them empty
  (meta.yaml wins), and `buildGeoJson` carries them; `pinsFromGeo` preserves category/era across the
  live API swap. No historical value is inferred.
- New Explore i18n keys in fa/en; CSS for the filter block in `haft-eghlim.css`.
- Verified in the browser at `/fa/explore/`: 10 pins / 10 list rows / «۱۰ اثر»; type = طبیعی →
  1 pin, 1 row, «۱ اثر», card = جنگل‌های هیرکانی; adding دوره = هخامنشیان → 0 pins, «۰ اثر» and the
  empty message. `web` 422 tests, typecheck 0, lint 0, build OK.

## Update 2026-12-16 (interactive timeline: linked nine-period ribbon, government filter, counts)

Option ۳ — the interactive timeline — is complete.

- **Nine-period ribbon** above the axis: one band per government, ordered chronologically
  (earliest left) and sized by its real span (`ribbonSegments` in `lib/royal/timeline.ts`), each a
  link to `/empires/<slug>` with name + span, hover/focus states and an `is-active` marker for the
  selected government.
- **Second facet row**: government chips (`همهٔ حکومت‌ها` + 9 governments) alongside the era chips,
  with a `پاک‌کردن صافی‌ها` clear action and a live summary (`۹ حکومت · ۲۲ پادشاه`) that updates as
  filters apply. The axis rescales to the visible set; an empty result shows the empty message.
- Pure helpers (`chronologicalSpans`, `ribbonSegments`, `filterTimeline`) unit-tested in
  `tests/royal-timeline.test.ts` (9 tests).
- New fa/en i18n keys: `filterEmpireLabel`, `allEmpires`, `overviewLabel`, `ribbonHint`, `summary`,
  `clearFilters`.
- Verified in the browser at `/fa/timeline/`: 9 bands + 9 rows + 22 kings initially; selecting
  «شاهنشاهی هخامنشی» gives 1 government · 3 kings with the axis rescaled and the band highlighted;
  clearing restores 9 · 22. `web` 420 tests, typecheck 0, lint 0, build OK.

## Update 2026-12-16 (royal archive: emblem, reign bar, richer gallery)

Option ۱ of the front-end round — the visual royal archive — is in. The archive already had a
designed monogram fallback and a lightbox gallery; this adds the seal/coin *motif* and turns the
reign into a visual position inside the whole archive.

- **`RoyalEmblem`** (`apps/web/src/components/royal/RoyalEmblem.tsx`): a decorative dynasty medallion
  drawn from the archive's own monogram letter. It is `aria-hidden`, makes no claim to be a real seal
  or coin, and never touches image attribution — portraits still come only from each king's own
  `cover`/`gallery` in `meta.yaml`.
- **`RoyalReignBar`** + `lib/royal/span.ts`: a miniature bar showing where a reign sits inside the
  span of all 22 kings, computed from the owner's own `reign_fa` text via `parseYearRangeFa`
  (`getRoyalReignRange()` is cached). One-year reigns stay visible (`MIN_VISIBLE = 1.5%`); inverted
  or out-of-axis ranges are normalised/clamped; non-finite input yields no bar. 9 unit tests in
  `tests/royal-span.test.ts`.
- **King card**: emblem pinned to the portrait corner, reign bar under the kicker.
- **King page**: emblem on the hero figure, and the gallery title now carries a localized count
  (`نگارخانه · ۵`) while each caption shows both the description (`alt_fa`) and the credit line.
- Verified: `web` 412 tests (66 files), lint 0, typecheck 0, build OK; static output shows 22 emblems
  and 22 reign bars on `/fa/kings/` and the hero emblem + enriched captions on
  `/fa/kings/cyrus-the-great/`.

## Update 2026-12-16 (command palette: grouped results + quick links)

The header search (`SiteSearch`) now behaves as a real command palette instead of a flat result list.

- `SearchDialog` (`@persiana/ui`) accepts an optional `group` per result and prints one section
  header per group (`Works` / `Kings` / `Governments`), with the safe-href guard unchanged.
- `SiteSearch` sorts hits by kind (stable within a kind, preserving relevance) and groups them, so a
  query such as «تخت» shows a **اثر** section and then a **حکومت** section. The empty state now offers
  **میان‌بُرها**: پادشاهان / حکومت‌ها / نقشهٔ کاوش / روایت‌ها.
- New i18n keys (`quickTitle`, `quickKings`, `quickEmpires`, `quickMap`, `quickStories`) in fa/en.
- Verified: `ui` 136 tests (incl. new `command-palette.test.tsx`), `web` 403, lint 0, typecheck 0,
  build OK. The palette was exercised in the in-app browser (empty-state links + grouped «تخت» results).

## Update 2026-12-16 (a11y across viewports: mobile / tablet / desktop)

The `a11y:audit` tool now sweeps **every viewport**, not just the default desktop width, because axe
only sees what the browser actually lays out — several real defects were invisible at 1280 px.

- `apps/web/scripts/a11y-audit.mjs` gained `--viewports=mobile,tablet,desktop` (default all three),
  a per-viewport browser context, a `byViewport` breakdown and a `route × viewport` check count.
  Viewport definitions/parsing live in `apps/web/scripts/lib/a11y-viewports.mjs` (mobile 390×844,
  tablet 768×1024, desktop 1280×800; `reducedMotion: 'reduce'`), with `test-a11y-viewports.mjs` wired
  into `selftest:tools`.
- The first full sweep (166 pages × 3 = **498 checks**) surfaced two real defects, both fixed:
  `color-contrast` on the FeatureLab idea numbers (`/en/design/lab/`, `.flab-idea-num`, now
  `--color-text-primary`) and `label-content-name-mismatch` on the header language switch at ≤900 px,
  where the visible text is only the short code `FA`/`EN`. The accessible name is now
  `"<full name> <code>"` (a plain token — axe strips parentheticals, so `"(EN)"` would not match).
- `ci.yml`'s build job installs Playwright Chromium and runs the audit as
  `--json=artifacts/a11y-viewports.json`. Notes: `docs/phase-8/A11Y-VIEWPORT.fa.md`.

```
npm run a11y:audit -w @persiana/web   # 498 checks (166 pages × 3 viewports), 0 serious at each
```

## Update 2026-12-16 (claims workbench, preflight fix, API hardening, search evaluation)

Four owner-facing and backend gaps are closed on `release/p0-hygiene`:

- **Claims workbench** (`scripts/claims-workbench.py`, `npm run content:claims:workbench`): list/show/verify
  and `--from-csv` batch over `content/.../facts.md`. It is fail-closed (non-http(s) source, placeholder,
  `unverified`, TODO dates, unknown or already-resolved claims) and only records what the owner verified —
  timestamped backup + `audit.jsonl`, never touching `meta.yaml`/`fa.mdx`/`media.yaml`. 22 tests; wired into
  `selftest:tools`. Playbook: `docs/content-work/README.fa.md` («گام ۲-الف»).
- **Deploy preflight reads GitHub variables/secrets** (`scripts/lib/deploy-preflight.mjs`,
  `scripts/deploy-preflight.mjs`): it now merges `facts.remote.variables`/`secrets` from
  `gh variable list --json name,value` and `gh secret list --json name` (values for variables, names for
  secrets, local env wins), and `CF_PAGES_PROJECT` is correctly a *variable*. 18 tests (was 14).
- **API contract hardening**: `apps/api/persiana_api/pagination.py` gives `page`/`cursor` as two views of one
  offset (opaque base64url token, fail-closed on invalid input → 422); `Pagination` now carries
  `total_pages/has_next/has_prev/next_page/prev_page/next_cursor/prev_cursor`. One `HTTP_ERROR_CODES` map
  (`app.py`) with a generic `Exception` → 500 `internal_error` (no traceback). `api/openapi.yaml` documents
  the `Cursor` parameter, the enriched `Pagination`, the `Error.code` enum and 405/500 with examples; the
  fixtures are generated by the same `paginate`. Notes: `docs/phase-8/API-CONTRACT.fa.md`.
- **Search evaluation set** (`packages/search/src/evaluate.ts`, `packages/search/fixtures/eval.json`,
  `npm run search:eval`): 33 query→slug cases (22 fa, 11 en) with typo/spacing/synonym coverage, scored as
  MRR / recall@5 / top-1 (thresholds 0.95 / 0.95 / 0.9) and run against the *shipped* documents
  (`apps/web/src/lib/search/raw-docs.ts`, shared with the index builder). Notes: `docs/phase-8/SEARCH-EVAL.fa.md`.

```
npm run api:test        # 152 passed, 10 DB-gated skipped
npm run api:contract    # 5 fixtures, 0 problems
npm run search:eval     # fa/en: recall@5 100%, MRR 1.000, top-1 100% → PASS
npm run lint            # 0 warnings
npm run typecheck       # 0 errors
npm test                # 403 web + 35 search + 14 api-client (…)
```

## Update 2026-12-16 (release-gate split: MVP vs release)

The named deadlock — `release-check.ts` checked *all ten* works, so even three READY works could not unlock
production — is **closed** and documented.

- `apps/web/src/lib/content/release-gate.ts` holds the rules; `apps/web/scripts/release-check.ts` is now a CLI
  with `--gate=mvp|release` (default `release`), `--json` and `--help`, exit codes `0` pass / `1` fail /
  `2` bad args or a content error. `--gate=mvp` considers only `status: published` works, requires three READY
  and treats verified coordinates as *not* an MVP criterion (the map already labels approximate positions);
  `--gate=release` keeps the strict rule (every work published+verified, `fa.mdx`, verified coordinates,
  licensed images). A received `fa.draft.md` never counts as a releasable body, matching `content-queue.py`.
- `scripts/release-readiness.py` now reports both gates separately and takes `--gate=mvp` / `--gate=release` /
  `--gate` (=both, default); `docs/release/READINESS.md` regenerated. New npm scripts: `content:release:mvp`,
  `release:readiness:mvp`.
- `.github/workflows/deploy-production.yml` runs **both** content gates (`content-queue.py --mvp` plus the
  loaded-content gate) and selects the final one with the repository variable **`CONTENT_GATE`** (`release`
  default, `mvp` for the phase-5 criterion); an unknown value fails the job.
- Tests: `apps/web/tests/release-gate.test.ts` **18/18** (both modes, drafts, unlicensed images, approximate
  coordinates, arg parsing), `apps/web/tests/release-cli.test.ts` **12/12** (exit codes, JSON, help, content
  errors), `scripts/test-release-readiness.py` **9/9**, new workflow contract in `scripts/test-workflows.py`
  **10/10**.

## Update 2026-12-16 (four owner options: connect, content, drill, phase-2-forward)

All four were built and tested offline; nothing was published (still no remote/tokens/domain).

- **Deploy connect + preflight.** `scripts/deploy-preflight.mjs` is a read-only 18-check GO/NO-GO (git
  remote, tools, Docker daemon, `DEPLOY_TARGET`, Cloudflare secret/vars, `PRODUCTION_SITE_URL`,
  `CONTACT_EMAIL`, compose validity, security.txt placeholders; `--online` adds DNS + API readiness).
  14 tests. It runs here and honestly reports **NO-GO** (`docs/phase-9/PREFLIGHT.md`). The one-time connect
  steps are in `docs/phase-9/DEPLOY-CONNECT.fa.md`.
- **Content-line acceleration.** `scripts/content-accelerate.py` (`simulate` → `docs/phase-5/READY-SIM.md`
  with an explicit cost model and the cheapest 3-work path to the MVP gate; `batch` → per-work checklists +
  `docs/phase-0/licence-todo.csv`; `review` → `docs/phase-5/REVIEW-FLAGS.md`). 7 tests, including parity with
  `content-queue.py` on the real repo. It is simulation, not verification: `0/10` READY, `73/84` claims open,
  `109/109` images unverified.
- **Real backup/restore drill.** `scripts/backup-drill.mjs` runs the real `backup.mjs`/`restore.mjs` against a
  throwaway tree: backup → verify → restore → byte-compare → deliberately corrupt → prove refusal (exit 2) →
  retention prune equals `selectRetention`. 7 tests; evidence in `docs/phase-9/BACKUP-DRILL.md` (8 passed,
  1 DB step skipped). Plus server assets `deploy/systemd/persiana-backup.{service,timer}` and
  `deploy/backup/persiana-backup.sh` (6 checks) and the `docs/phase-9/BACKUP-RESTORE.fa.md` runbook.
- **Phase-2 forward.** A Figma handoff validator (`scripts/figma-handoff.mjs`, 14 tests) that proves token
  integrity (no dangling alias, no mode gap, 6/8-digit hex, plugin is figma-only with no network) and writes
  `design/figma/HANDOFF.md` with the human checklist; and a round-2 user-test kit (`docs/design/user-test-2/`:
  tasks/protocol/script/consent/sessions) with `scripts/user-test-report.py` (aggregate + `--gate`, 9 tests).
  No Figma file and no real participants yet, and the report says so.

## Update 2026-11-03 (v0.4.2)
Photos received: Bisotun 7, Takht-e Soleyman 8 (all `needs-review`: no source/author/licence, below size minimums, several watermarked or with overlay text; no portrait crop for Takht-e Soleyman). Earlier intake: Persepolis 10 files, Chogha Zanbil 5 files (licences unknown). Four Taq-e Bostan photos kept separately in `content/media-extra/taq-e-bostan/` (not a pilot work). Works 1-5 have photos; 6-10 have none. Next: fill `credits.csv` (source, author, licence) and replace low-res/watermarked images; send photos for Naqsh-e Jahan (6).


## Update 2026-11-03 (v0.4.3)
Naqsh-e Jahan: 8 photos ingested, all needs-review (no source/author/licence; hero watermarked, 1400w). Works 1-6 now have photos; 7-10 none. Next: Armenian ensembles (7).

## Photo intake summary (2026-11-03, v0.4.9)
| # | Work | Files logged | Status |
|---|---|---|---|
| 1 | persepolis | 10 (phase-0 pack, content/heritage/persepolis/images) | licences unknown |
| 2 | pasargadae | 7 | needs-review |
| 3 | chogha-zanbil | 5 (phase-0 pack) | licences unknown |
| 4 | bisotun | 7 | needs-review |
| 5 | takht-e-soleyman | 8 | needs-review |
| 6 | naqsh-e-jahan | 8 | approved by owner override (licence unverified) |
| 7 | armenian-monastic-ensembles | 6 (component 3 Zorzor: none) | needs-review |
| 8 | shushtar-hydraulic-system | 4 | needs-review |
| 9 | persian-garden | 19 (components 1, 2, 7, 8, 9: none) | needs-review |
| 10 | hyrcanian-forests | 7 | needs-review |
Side folders: content/media-extra/taq-e-bostan (4 photos, not a pilot work), content/media-extra/khor-virap-armenia (1 photo, Armenia). Texts and facts.md unchanged: no source added, nothing verified or published.

## Update 2026-11-03 (v0.5.0)
All 81 photos of the ten works are `approved` by owner decision (licence/source unverified; resolve before public release). Counts per work: 10, 7, 5, 7, 8, 8, 6, 4, 19, 7.


## Phase 0 update (v0.6.0)
Fonts decided (Amiri + Lateef), tooling and register built. Remaining items are owner-side: see `docs/phase-0/phase0-exit-check.md` (run `npm run phase0:check`).


## Phase 2 update (v0.7.0)
2.1-2.5 accepted/extended; 2.7 wireframes, 2.8 page comps (18), 2.9 prototype, 2.10 kit, 2.11 gate delivered. Remaining owner work: build the Figma file (docs/design/06), run user test (docs/design/10), tick judgement items in docs/design/11-design-review-gate.md, then first slice (Phase 3) may start.


## Phase 3 update (v0.8.0)
Steps 3.1-3.4 written (monorepo, tokens/fonts wiring, next-intl fa/en, content layer) + slice pages. Offline-verified: content validator, fixtures, shared-utils tests, message parity, map tests, TS syntax. First real step for you: `npm install` then `npm run dev` / `npm run build` (see docs/phase-3/README.md); send me any error output and it will be fixed. Still open from before: F1/F2, photo licences, env:check, host/domain, Figma file, user test.


## Phase 3 completion (v0.9.0)
3.5-3.11 written. Next for you: `npm install`, the first-run list in docs/phase-3/README.md, then send errors. After a green build: commit package-lock.json, baselines (coverage, visual), set DEPLOY_TARGET/secrets once ADR-0009 is accepted. Open from before: F1/F2, photo licences (and larger photos), env:check, host/domain, Figma file, user test.

## Update (v0.10.0): design system code
Phase 4 components and signature elements written (see docs/phase-4/README.md). Not yet executed with Vitest/Storybook/tsc; behaviour verified in Chromium via an esbuild bundle (28/28). Next: run `npm run first-run:b` on a networked machine and send `docs/phase-3/first-run-report.md`.


## Update 2026-11-05 (v0.11.0) - Phase 5
Phase 5 pages written (see `docs/phase-5/README.md`): all roadmap pages exist in fa/en. NOT verified: nothing was installed, type-checked, built or run in a browser. Blocked on owner: first-run report, approval of draft About/Privacy texts, contact address, fact-checked content for >= 3 works, image licences.

## Update 2026-11-05 (v0.11.1)
Phase 5.15/5.16 kit added (`docs/phase-5/VERIFY.md`). Offline static cross-check passes (77 files); everything that needs install/build/browser is still unrun. Next: run `npm run verify:phase5 -- --keep-going` and `npm run review:shots`, send both reports.

## Update 2026-11-05 (v0.12.0)
Phase 6 code + content/release tooling added (`docs/phase-6/README.md`, `docs/release/RELEASE-CHECKLIST.md`). Still nothing installed/built/run. Content: 0 of 10 works READY (`npm run content:queue`); exit criterion needs >= 3.

## Update 2026-11-05 (v0.13.0)
Phase 6b written (search dialog, scroll-spy ToC, reading progress, print). Status table: `docs/FRONTEND-ROADMAP.md`. Still nothing installed/built/run.

## Update 2026-11-05 (v0.14.0)
First real rendering: 156 page views reviewed offline, 4 defects fixed (`docs/phase-5/ssr-review/`). Section numbers wired in. `next build`/e2e/axe still not run.

## Update 2026-11-07 (v0.15.0) - Phase 7 tooling
Real status (at the time of writing, the roadmap-v6 table at the top was the only summary; it is now superseded by the current header): phases 0-4 complete in code, 5-6b written, phase 7 tooling written and self-tested offline (`docs/phase-7/README.md`). Still nothing installed/built/browser-run. Blockers: step 7.0 (owner machine), 0/10 works READY, 0/81 licences verified, domain/host, Figma file. One command: `npm run phase7:check`.

## Update 2026-11-07 (v0.16.0) - one-command verification
`npm run phase7:run` runs the whole 7.0-7.3 + 7.6 chain on the owner machine and produces `docs/phase-7/phase7-return-pack.zip`; `npm run case-study:fill` writes only measured numbers into the case study. Still nothing installed/built/browser-run here (no network). Blockers unchanged: step 7.0 real run (owner machine), 0/10 works READY, 0/81 licences verified, domain/host, Figma file, staging testers.

## Update 2026-11-07 (v0.17.0) - measurable progress and content work orders
`npm run progress` writes `docs/PROGRESS.md` (written vs verified; model in `docs/progress-model.json`, content line computed from the repo). `npm run content:brief` writes a research checklist per work (`docs/content-work/`) for the first three works; it lists what must be checked and invents no source. `docs/phase-7/NEXT-STEPS.fa.md` is the ordered list of the six remaining front-end steps with owner and command. Roadmap updated to v6.5 (sections 31-32 cover phases 4-7). Still nothing installed/built/browser-run here; step 7.0 on the owner machine remains the first real step.

## Update 2026-11-15 - unified roadmap
`docs/UNIFIED-ROADMAP.fa.md` merges the remaining phases (A-K) into one path from v0.17.0 to v2.0.0. Independent offline re-run of 11 gates (static-check, ds-audit, net-audit, csp tests, links-audit tests, content/fixture validators, API contract, token contrast, SVG verify) all pass; still nothing installed/built/browser-run. No code changed.

## Update 2026-11-15 - citations, editorial components, security headers (unreleased, unverified build)
Sources now render on work pages (`SourcesList` was only used on architecture/journal); `<Cite n={k} />`, `PullQuote`, `Accordion` added to `@persiana/ui` and to .mdx; dangling citations fail content validation; draft badge in the work header. Security headers now come from one source (ADR-0017): HSTS/COOP/CORP added, nginx fixed so HTML pages really get the headers, `npm run headers:audit` in CI. CSP is now enforced (`Content-Security-Policy`); HSTS has no preload. Verified here: React 19 SSR render of the new components, header audit + 12 unit tests, ds-audit, static-check and the earlier offline gates. Not verified: tsc, ESLint, Vitest, next build, Storybook, a browser.

## Update 2026-11-15 (b) - backend and database started (apps/api, ADR-0018)
Backend was 0 lines; now: query core + contract validator + 56 passing tests, FastAPI layer (compiled, never run), PostgreSQL/PostGIS schema, Alembic migration, seed with parity check, Dockerfile, CI workflow (all of the last group never run against FastAPI/PostgreSQL). The API exposes only published+verified works: 0 of 10 today. Next: first real run of `api.yml`, then a `PostgresRepository`.

## Update 2026-12-06 - real build + Design Studio 2.0

Real, measured state on the owner machine: `npm run build` 104 static pages, `typecheck` 0 errors, `test` 115/115, `static:check` 166 files / 0 problems, `lint` 0 errors (12 pre-existing warnings), browser run on `/fa` and `/en` with 0 console errors. The older "nothing built" notes above are historical.

Design Studio 2.0 added to `/fa/design/` and `/en/design/`: six light signatures (Mithra Dawn, Lapis Night, Turquoise Dome, Saffron Dusk, Garden Emerald, Rose Mirror), a live stage with halo intensity / reflection / grain toggles and image navigation, five SVG mark directions — **the Faravahar, the restored project mark, is first and selected by default**, then Iwan P (previous), Eight-Petal Lotus, Achaemenid Wing and Muqarnas Step — and three light recipes. No new dependency; CSS lives in `globals.css` (`ds2-*`).

Next two phases and the full idea catalogue: `docs/NEXT-PHASES.fa.md`. Critical path is unchanged: 0/10 works READY, 0/81 licences verified, deployment not executed.

## Update 2026-12-14 - royal comparison, per-language royal bodies, archive sorting, royal reading tools

Four question-driven features shipped on `release/p0-hygiene`:

- **Comparison view** (`/fa/compare/`, `/en/compare/`): two kings, or two governments, side by side with a portrait (monogram fallback), reign/span and summary each, and a fact table built from the stored archive fields (dynasty, reign, government, title, era / type, period, founder, capitals, era), marking the rows that differ. Rows are the union of both sides' labels, so the columns always line up and nothing is invented. The selection lives in `?kind=&a=&b=` (History API), so a comparison is shareable; a swap and copy-link action, an ICU plural count, and entry links from the footer, both archive pages and both detail heroes. Pure builders in `lib/royal/compare.ts` (`tests/royal-compare.test.ts`).
- **Per-language royal bodies**: `King`/`Empire` now expose `bodies: { fa, en }` (mirroring works). The loader reads `fa.md`/`fa.mdx`/`fa.draft.md` and the same for `en`; a locale without a file renders the pending-translation note and stays `noindex`, and the sitemap lists only locales that have a body. Verified end to end with a temporary `en.md` (English body rendered with section numbering, `lang="en"`, note gone, 0 console errors), then removed. Convention documented in `docs/CONTENT.md`; loader test in `tests/royal-bodies.test.ts`.
- **Archive sorting** (`/kings`, `/empires`): the browser already had search + dynasty/type + era filters; it now also sorts by archive order (default), oldest first, newest first and name (locale-aware `Intl.Collator`). The sort key is the numeric start year already parsed from the owner's Persian text (`lib/royal/years.ts`), with undated records last; pure ordering in `lib/royal/sort.ts` (`tests/royal-sort.test.ts`). The full, archive-ordered list is still in the static HTML (22 kings / 9 governments), so no-JS readers and crawlers are unaffected.
- **Reading tools on the royal records** (`/kings/[slug]`, `/empires/[slug]`): the king and government pages now carry the same reading aids as the heritage work pages — a scroll-progress bar, a copy-link and print pair, the reading-comfort control (type size + line height, stored locally) and a table of contents. The contents column lists the body's level-2 headings (the same `sec-N` ids the renderer emits) plus the timeline heading, so the layout mirrors the works page (contents 240px / article 1fr / facts 300px); a locale without a body drops the contents and keeps the article in the wide column. Pure builder in `lib/royal/reading.ts` (`tests/royal-reading.test.ts`). Fixed a floating-point artefact in the shared reading-comfort status text (`14.999…%` → `15%`). Tool labels are shared `Common` keys (`fa`+`en`).

Gates on the owner machine: `typecheck` 0, `npm test` all workspaces pass (web 134, ui 12), `lint` 0 errors, `static:check` 212/0, `ds-audit` 0, `net:audit` none, `build` 169 pages, `smoke` 62/0, `links:audit` 167/0, `headers:audit` 3/0, `csp:test` 8, `perf:budget` PASS — the set also covers `/fa/kings/` (JS 216.1/240, CSS 62.8/65, HTML 31/60), `/fa/empires/` (HTML 22.7/60), `/fa/kings/cyrus-the-great/` (HTML 23.5/60) and `/fa/empires/sasanian/` (HTML 33.2/60). Browser-checked: contents anchors resolve to the rendered `sec-N`/`royal-tl-h` ids, reading comfort scales the article (16→17.6→19.2px) and line spacing, copy-link and print render, RTL and LTR clean, 0 console errors. Blocker for the English side is unchanged: the English royal texts (the user's own text) are needed before any English body can be authored.

## Update 2026-12-14 (b) - royal covers for every government/dynasty

The seven governments without a cover (Afsharid, Pahlavi, Parthian, Qajar, Saffarid, Sasanian, Seljuk) now open on a portrait of their founding or most representative king instead of the monogram tile. **No new imagery**: each `cover` points at a portrait already mirrored into that government's `images/` folder, and the Parthian/Sasanian covers use the dynasty's "kings of the house" picture plate. `alt_fa`, `credit_fa`, `width` and `height` are taken from the source image, so the caption and aspect ratio stay truthful; images that already carried a credit keep it, the rest read «از مجموعهٔ مالک پروژه». All nine governments now have a cover (was 2/9). A new `tests/royal-covers.test.ts` asserts every declared king/empire cover and gallery image resolves to a committed file under `apps/web/public`, and that each government cover has an `alt_fa` — a typo in a `src` now fails the unit suite instead of shipping a broken image.

The two kings without a portrait (Malik-Shah I, Naser al-Din Shah) keep the designed monogram tile. No such image exists in the repository or the owner's inbox, so their photographic/artistic cover waits for the owner's file; borrowing another king's portrait would misattribute the face and is deliberately not done.

Gates: `typecheck` 0, web tests 148/148 (26 files, +1 file/+3 tests), `lint` 0 errors, `build` OK (167 prerendered pages), `perf:budget` PASS, `smoke` 62 pages / 394 refs / 0 error, `links:audit` 167/0, `headers:audit` 3/0 (after `csp --write`). Browser-checked: all seven new covers load at their real dimensions (qajar 1080×1515, sasanian 1080×747, parthian 1080×735, and the rest), the hero carries no monogram, the `/fa/empires/` archive shows 9/9 cards with images and 0 monograms, and every page had 0 console errors.

## Update 2026-12-14 (c) - English-body workshop for the royal archive (`royal:en`)

The English bottleneck is now a filled-in form instead of a blank page. `npm run royal:en` generates an `en.workshop.md` scaffold for all 31 royal records (22 kings, 9 governments; 230 level-2 headings, 151 distinct). **Nothing is invented**: the title and intro come from the owner's `name_en`/`summary_en`, and every heading comes from the approved glossary in `apps/web/src/lib/royal/en-headings.ts`, so the English articles will mirror the Persian structure exactly. The scaffold filename is deliberately not one the loader reads (`en.mdx`/`en.draft.md`/`en.md`), so an unfinished scaffold can never render as a page — the English pages still show the pending-translation note and stay `noindex` until a real body exists.

Workflow: fill the prose under each heading, delete that section's `TODO(en)` line, then `npm run royal:en -- --promote <slug>` checks the scaffold (no TODOs, no empty sections) and promotes it to a clean `en.md` with a single frontmatter block, removing the scaffold. `--report` prints per-record coverage; `--check` is the gate (glossary coverage, heading drift, leftover markers, scaffold next to a real body). Root and workspace `royal:en` scripts are wired (the root one forwards `--` so flags reach the script). `tests/royal-en-workshop.test.ts` (12 tests) fails if a Persian heading ever lacks an English entry. A template for new records lives at `content/_templates/en.workshop.template.md`; the convention is documented in `docs/CONTENT.md`.

Verified end to end: the unfinished scaffold is refused by `--promote`; a rehearsal-filled scaffold promoted to a marker-free `en.md` that the loader reads as the English body, then the rehearsal was fully reverted (scaffold restored, no `en.md` left). Gates: workshop `--check` 31 records / 0 problems, `typecheck` 0, web tests 160/160 (27 files, +1 file/+12 tests), `lint` 0 errors (15 pre-existing warnings), `content:validate` 0 errors, `build` OK (167 prerendered pages), `smoke` 62/394/0, `links:audit` 167/0, `perf:budget` PASS, `phase5:check` PASS, `headers:audit` 3/0. The built English Cyrus page was also checked to contain no scaffold text, marker or TODO. Still blocked on the owner: the English prose itself — the workshop removes every structural excuse, but no English text has been written by machine translation, deliberately.

## Update 2026-12-14 (d) - monitoring base: lightweight Web Vitals, error reporting, uptime probe

Design and activation steps live in `docs/MONITORING.fa.md`. Three layers, all off/safe by default:

- **Web Vitals (RUM, dependency-free):** `src/lib/monitoring/vitals.ts` holds the pure logic (session-window CLS, last-candidate LCP, per-interaction INP approximation, standard good/poor thresholds, fail-closed config resolution, path-only sanitization, beacon transport); `client.ts` wires PerformanceObservers and one flush on page-hide, started from `src/instrumentation-client.ts` (Next 16 client instrumentation). Segment error boundaries and window error/rejection handlers report through the same opt-in path. **Nothing is collected unless `NEXT_PUBLIC_VITALS_ENDPOINT` is set at build time** (invalid endpoints disable it; `Do-Not-Track` always wins; sampling via `NEXT_PUBLIC_VITALS_SAMPLE_RATE`), so the privacy page stays truthful. Payloads carry only the path, metric numbers and truncated error text — no ids, cookies or query strings.
- **Ingest endpoint:** `POST /api/v1/vitals` (202, `{accepted:true}`) validates with the framework-free `validate_report` in `queries.py` (16 KiB body cap → 413, bad JSON → 400, rule violations → 422 in the contract error shape) and writes one structured log line; no storage yet. The contract gained `postVitals`, `MonitoringReport` and `Accepted` (`api/openapi.yaml`), including `text/plain` request bodies because beacons avoid CORS preflights. CORS now also allows POST for configured origins.
- **Uptime:** `node scripts/uptime-check.mjs` (root `uptime:check`) probes the site and `/health/ready` with timeout + retries + `--json`; targets resolve from `--url`, `UPTIME_URLS`, `UPTIME_SITE_URL`/`UPTIME_API_URL`, then local dev defaults. `.github/workflows/uptime.yml` runs it every 5 minutes best-effort and skips cleanly with a notice until the repository variables are set. The Dockerfile healthcheck and the existing `/health/ready` were already in place and are reused, not duplicated.

Gates: `typecheck` 0, web tests 199/199 (29 files; +39 monitoring: `monitoring.test.ts` 29 + `monitoring-client.test.ts` 10 with injected observers/transports), coverage ratchet ok (new lib files 82–100% lines), `lint` 0 errors (15 pre-existing warnings), `static:check` 221/0, pytest 75 passed / 5 skipped (validator, HTTP ingest, contract + route parity updated for the single documented POST), `test-uptime.mjs` 5 passed and the CLI verified live against a local server both ways (exit 0 up / exit 1 down), `build` OK (167 pages; JS 218.9/240KB, +2.2KB for the instrumentation), `smoke` 62/394/0, `links:audit` 167/0, `perf:budget` PASS, `phase5:check` PASS, `headers:audit` 3/0. Browser-verified both ways: with `NEXT_PUBLIC_VITALS_ENDPOINT` set at build time a synthetic window error and a pagehide each produced exactly one `POST /api/v1/vitals` (404 from the static rehearsal server, which has no receiver — expected), and the default build produced zero such requests and zero console errors. Open by design, listed in the monitoring doc: deploy the API so the receiver exists, set the endpoint env and uptime variables, update the privacy text before enabling collection, and add storage/dashboards/alerting later.

## Update 2026-12-14 (e) - accessibility audit to zero + CLS/LCP fixes (phase 8.9)

Axe now covers **every prerendered page** (166 routes, both locales, all royal/work details and the global 404), not the previous 48-page sample, and every impact level, not just serious/critical:

- `e2e/a11y.spec.ts` discovers pages from `out/` at collection time (internal `/_` shells excluded) and gates serious/critical in CI; `npm run a11y:audit` (`apps/web/scripts/a11y-audit.mjs`) is the full-impact report tool (filters, JSON, exit codes). First full run found 10 serious nodes — all fixed:
  - **color-contrast (design/ideas):** the scroll-reveal demo dimmed labels with `opacity` 0.55/0.3 (3.5:1 / 1.9:1, measured). Progression now uses offset + tint only at full text contrast (8.9:1).
  - **color-contrast (draft badge):** light-theme warning ink `#7F5200` on the works' sand surface was 3.69:1. Warning-deep darkens to `#664200` (4.8:1 on sand, 6.6:1 on canvas) across tokens.source, theme families and the light maqams; all token outputs regenerated and `design:check` passes.
  - **document-title (/404/, /_not-found/):** added `src/app/global-not-found.tsx` (Next 16 `experimental.globalNotFound`, required by the multiple-root-layout topology) with metadata title, bilingual copy, token-based styling (ds:audit-clean) and home links; `/404/` is in axe scope.
- **CLS → 0.000 in Lighthouse** on the sampled archive/compare/home pages: the archive intro reflowed ~45px when Gulzar landed after the `media=print` font swap. `fonts.css` (5KB) now loads render-blocking and the primary faces preload per locale (fa: Gulzar 170.7KB = the font budget; en: EB Garamond + Cormorant variable faces). The compare page's 0.165 CLS came from its Suspense fallback swap: `RoyalCompare` now server-renders its default selection and syncs shared-link selections after mount (same fixed-aspect media boxes), verified in-browser (`?kind=empires&a=qajar&b=safavid` selects correctly, 0 console errors). Footer map banner got an explicit aspect ratio as hardening.
- **LCP lazy-load fixed:** the homepage panorama (the desktop LCP element) was `loading=lazy`; all three above-fold triptych images are now eager (panorama + main at high priority) and the `lcp-lazy-loaded` audit clears. Home gallery thumbnails now carry intrinsic width/height (`unsized-images` clears).
- `perf-budget.mjs` now dedupes preloaded-font URLs (React emits duplicate preload tags; the browser downloads each once) — budgets unchanged.

Gates: axe audit **166 pages / 0 violations at every impact** and e2e a11y spec **166 passed** (the `/video/` redirect pages needed a settled-document wait — root cause was axe running mid-client-redirect, not a product defect), `typecheck` 0 (all workspaces), web tests 199/199, ui tests 134/134, `lint` 0 errors (16 pre-existing warnings), `static:check` 222/0, `design:check` PASS, `build` OK (167 pages; JS up to 229.7/240KB), `smoke` 62/399/0, `links:audit` 167/0, `perf:budget` PASS (fa fonts 170.7/175KB), `phase5:check` PASS, `headers:audit` 3/0. Lighthouse sample (12 pages, single run, this machine): accessibility 97–100 and CLS ≤0.1 on all sampled pages now pass; performance/LCP still miss the CI ≥0.90 / ≤2500ms bar locally — the LCP breakdown shows render delay (JS execution) dominating with ~0 load delay, plus full-size images served to thumbnails (uses-responsive-images ≈4MB savings available). That remaining gap is structural (JS diet + responsive image pipeline) and is recorded as the open half of 8.9, not hidden.

## Update 2026-12-14 (f) - the last two king portraits (Malik-Shah I, Naser al-Din Shah): 22/22 covers

The owner supplied the two missing portraits, so the royal cover set is now complete. Each image sits at its king (`/royal/kings/<slug>/cover.jpg`) with a truthful `alt_fa` and `credit_fa` («بازآفرینی هنری دیجیتال») and its real dimensions, and is **mirrored into that king's own family gallery** as `gallery-2.jpg` — the Qajar government gallery gained the Naser al-Din Shah portrait and the Seljuk gallery gained Malik-Shah I. The same face appears only on its one king and the single dynasty it belongs to, so nothing is misattributed. Source copies also live under `content/kings/<slug>/images/` and `content/empires/<slug>/images/`.

Result: **22/22 king covers** (was 20/22) and **9/9 government covers**, 71 committed royal images (was 67).

Gates: `typecheck` was 0 for the touched tree, web tests 199/199, `content:validate:zod` 0 errors, `build` OK, `tests/royal-covers.test.ts` 3/3 (every declared cover/gallery `src` resolves under `apps/web/public`). Built-output check (static HTML `img` scan): `/fa/kings/naser-al-din-shah/` and `/fa/kings/malik-shah-i/` each render their cover; `/fa/empires/qajar/` shows `gallery-1`+`gallery-2`; `/fa/empires/seljuk/` shows `gallery-1`+`gallery-2`; both new assets are copied into `out/royal/...`.

## Update 2026-12-14 (g) - responsive image pipeline (A1): royal, hero and the site-wide chrome

A1. The heritage `<work>` media already had an AVIF/WebP/JPEG pipeline; the royal archive, the homepage hero, the header mega-menu, the footer map and the homepage gallery/video banner still served full-size JPEGs. All of them now go through one shared primitive.

- **`<Picture>` (`src/components/Picture.tsx`)** is the single responsive primitive: AVIF → WebP → JPEG `<picture>` with intrinsic `width`/`height`, a blur placeholder and a graceful fallback to the committed original when no manifest exists. `RoyalPicture` delegates to it; `ResponsiveImage` (heritage) is unchanged. It is presentational and hook-free, so server pages and client components share it.
- **Royal archive & hero**: the committed originals under `public/royal/…` and `public/hero/` are rendered to the git-ignored `public/media/…` by `sync-assets.mjs` (inside the existing cross-process lock) with a `manifest.json` each; `src/lib/responsive.ts` (`royalResponsive`, `heroResponsive`, `mapsResponsive`) resolves them server-side and `RoyalImage.responsive` carries the plain-string srcsets through the serialized archive data, so client components (compare, gallery) stay serializable.
- **Ladder**: the pipeline gained a **240 px** step so the ~120 px mega-menu thumbnails and ~200 px gallery cards can name a candidate near their display size instead of being forced up to 480; the antique map (1080 px) gets its own ladder `[480, 720, 960]`. The heritage ladder is now **`[240, 480, 960, 1080, 1280, 1600]`** (see update (g): 1080/1280 close the 960 → 1600 jump on phones and a 1366 desktop).
- **Site-wide chrome**: the header mega-menu thumbnails (117×159 — previously 1.4–2 KB→ **453 KB** waste each) and the footer map banner (691×696, 202 KB waste) now render `<picture>`, on **every** page; the homepage gallery strip, video banner and the explore/heritage map stage followed. `<picture>` wrappers are `display: contents` in every affected context so the existing descendant / `> img` rules keep their boxes.

Measured (this machine): the Qajar gallery image 353.8 KB → 50.4 KB (480 AVIF); royal page heroes ~49 KB (was 300–350 KB); the homepage mega-menu/map/gallery/video flags cleared outright in `uses-responsive-images`; `perf-budget` hero 24.9 → 7.3 KB (the smallest hero AVIF is now the 240 step).

Gates: `typecheck` 0, web tests **201/201** (`media.test.ts` +1 case for the pure `responsiveFrom` resolver), `a11y:audit` **166 pages / 0 violations at every impact**, `build` OK (169 routes), `perf:budget` PASS. Lighthouse's image audits improved but are not yet zero; the residual is the Stories hero viewer and its 480 px sidebar/bottom thumbnails, the brand logo (a design asset) and the works-archive cards — the next image pass. Performance/LCP stays the open half of 8.9 (JS render delay) → A2.

## Update 2026-12-14 (h) — JS diet (A2): measure first; the barrel, not the dialogs

A2. The planned move was to `next/dynamic` the heavy overlays (Lightbox, SearchDialog) out of every page. **Measurement rejected it**, so it was reverted:

- This is a fully static export; ~80% of the initial JS is the framework (`react-dom` 70.0 KB gz + Next router 44.3 KB gz + RSC runtime 8.6 KB), all fixed. App code is ~70 KB gz.
- The search index is fetched as **JSON** (`public/data/search.{fa,en}.json`), not bundled, so splitting the dialog saves almost nothing.
- `Lightbox`/`Dialog` already render `null` when closed and portal into `<body>`, so deferring them cannot change static HTML.
- Lazy-loading a dialog whose `@persiana/ui` barrel is already eager does not split: it **duplicates** the barrel into the async chunk. Measured on `/fa/`: 228.8 → 237.0 KB gz (worse). Reverted.

Two changes did hold up:

- **Ruler correction — `apps/web/scripts/perf-budget.mjs`.** The tool claims to measure "what the browser must download for first render", but it counted the `<script nomodule>` core-js fallback (38.7 KB gz) — which **no supported browser** (Chrome/Edge/Firefox 111+, Safari 16.4+ — Next's own default targets, `dist/docs/03-architecture/supported-browsers.md`) ever requests. It is now reported separately and excluded, and the JS ratchet is tightened **240 → 200 KB** to lock in the corrected reading.
- **Barrel split — `@persiana/ui`.** The package is one barrel of ~50 `export *` components; importing a single primitive from a client component pulled the whole barrel into every page (measured: `Combobox`, used only on the design lab page, shipped in `/fa/`'s initial bundle). `packages/ui/package.json` now exposes per-component subpaths (`@persiana/ui/components/*`, `…/signature/*`, `…/lib/*`) and all 55 app import sites (67 distinct symbols, every one resolved) import from them.

Measured (this machine, `perf:budget`, JSON-corrected): `/fa/timeline/` 221.8 → **174.5** KB gz, `/fa/kings/` 221.8 → **174.5**, `/fa/compare/` 222.5 → **175.3**, `/fa/kings/cyrus-the-great/` 222.4 → **177.7**. Of the ~47 KB drop, 38.7 KB is the `nomodule` exclusion (never downloaded by supported browsers) and **~8.6 KB (list) / 6.0 KB (detail) is real app-side reduction**; the max across the 13 gated pages is 184.2 KB (target 170). The `/fa/` initial-chunk scan confirms `Combobox`/`CarpetIndex`/`PosterMaker`/`Panorama360`/`SangabNewsletter`/`MuqarnasStepper` are gone.

Gates: `typecheck` 0 (all workspaces), web tests **201/201**, ui tests 134/134, `a11y:audit` **166 pages / 0 violations at every impact**, `links:audit` 167/0, `smoke` 62 pages / 402 refs / 0 error, `build` OK, `perf:budget` **PASS** at the tightened 200 KB ratchet.

## Update 2026-12-15 — D: real backend (`PostgresRepository` + PostGIS)

The API now has two implementations of one `Repository` interface, selected by a setting. `FileRepository` (the content files in memory) stays the default and the permanent fallback; `PostgresRepository` (`apps/api/persiana_api/postgres.py`) reads the same records back from the PostgreSQL + PostGIS *derived index*.

- **One definition of the answer.** The repository materialises the published rows into the same `Site` objects and delegates all shaping/ranking to `queries.Index` — it does not re-implement filters, sort, pagination, nearby or the response shapes. `tests/test_postgres_map.py` proves the row → `Site` round-trip is **identical to the file loader** (media, sources, components, taxa, point, ordering), so the database cannot silently drift from the files.
- **The database does what it is good at.** `map/nearby` use PostGIS `ST_DWithin` (GiST on `geography(Point,4326)`) and `ST_Distance`; search narrows candidates with the `search_vector` GIN index, `pg_trgm` `similarity()` and per-token `LIKE`, then the canonical Persian ranking runs in Python. The candidate net is deliberately a **superset** (documented in the module), so narrowing can only reduce rows handed to Python, never change the result.
- **Fail-safe switch.** `PERSIANA_REPOSITORY=postgres` + `PERSIANA_DATABASE_URL` opens a psycopg pool and probes it at start-up; if the URL is unset or the server is unreachable it logs a warning and **falls back to the files** — the site is never left unservable. `/health/ready` reports 503 with a store-specific reason (`database not reachable` vs `content directory not found`). The README documents the switch and env vars.
- **Schema/test fidelity.** `media` and `site_sources` gained an `ord` column (seed populates it) so gallery and source order survive the round-trip; `docs/data-model.md` and the static schema lint are updated to match.
- **Housekeeping.** The six pre-existing auto-fixable ruff errors in `apps/api` are fixed, so `api.yml`'s `ruff check .` gate is green.

Gates (this machine): `pytest` **85 passed / 8 skipped** (the 8 are the PostgreSQL+PostGIS integration tests, skipped without a server), `ruff check .` clean. The DB-gated tests (`tests/test_db_integration.py`) now also assert `PostgresRepository` returns byte-identical results to `queries.Index` for health, taxonomies, map, every detail, search, list and nearby — they run in CI's `postgis/postgis:16-3.4` service. **Not run here:** PostgreSQL/PostGIS itself (Docker's Linux engine has no WSL distribution on this machine, and the local PostgreSQL 18 has no PostGIS), so the SQL text is verified by CI, not by a local server — recorded honestly as the open half of phase 8.

## Update 2026-12-15 (b) — the works-listing island (roadmap 5.3 / A2b+): `/works/` 177.0 → 172.6 KB

The last app-side first-render weight was the works listing: search, four filters, sort, saved searches and pagination were one eager client component, so its ~14 KB raw chunk (listing + url-state + taxonomy + pagination) shipped on `/fa/works/` and `/en/works/` even for a reader who only browses the grid. The page is now a **server-rendered catalogue** plus a **deferred island** (ADR-0021).

- **Server-first catalogue.** A new server component (`WorksStaticCatalogue`) renders the toolbar in its default state and **every card** through the shared, presentational `WorksListing` — the first paint, the no-JS view and the crawl view. The grid is in the HTML, so there is no layout shift and no JS dependency to read the catalogue.
- **Deferred island.** `WorksIsland` renders that catalogue until the island is needed, then swaps in `WorksBrowser`. It is loaded with a **bare runtime `import()`**, so the island chunk is **absent from the page HTML** (no `<script src>`, no preload) — a plain browse downloads none of it. Triggers: the URL already carries a query (a shared link applies at once), otherwise the first interaction with the toolbar. Listeners are never on the cards, so card and favourite-button clicks do not drag the island in.
- **No lost interaction.** The existing inline pre-hydration buffer was reused (and narrowed to the controls the island owns): interactions made before the module arrives are replayed from `lib/works-boot.ts` `readPendingInteractions`, including the event that triggered the load and a `<select>` that fires `input` before `change`; a shared `?q=` link stays authoritative over a stray keystroke. The old blanket `[data-works-browser]` capture used to swallow card/heart clicks while the island was unloaded and was replaced by a `[data-facet],[data-select],#works-q` capture.
- **One definition of the markup.** `WorksListing` serves both callers, so the static and interactive toolbars are the same DOM and the swap is invisible; the cards are the same React elements in both branches, so React reconciles them in place and favourites (context-based) are unaffected.

Measured: `/fa/works/` **177.0 → 172.6 KB gz** (now at/below the site floor of 172.9), the JS ratchet tightened **185 → 180 KB**. Gates (this machine): `typecheck` 0, web tests **347/347** (+6: `tests/works-boot.test.ts` 5 new, `works-hydration.test.ts` +1), coverage ratchet ok, `lint` 0 errors, `build` OK (167 pages; the `/works/` island chunk exists but is unreferenced in the HTML), `perf:budget` PASS at 180, full Playwright suite **324 passed / 36 skipped (visual, Docker-gated) / 0 failed** — including the listing filters-in-URL, province-select-shareable, junk-URL, touch-target and favourites specs. ADR-0021 records the decision and the rejected alternatives (`next/dynamic` preloads; idle-loading churn; a bespoke imperative grid controller).

## Update 2026-12-15 (c) — monitoring reports get an opt-in sink + a pure roll-up (backend, ADR-0022)

`POST /api/v1/vitals` — the single write of the read-only API — validated a report and logged it, but stored nothing, so Web Vitals were unactionable. Storage now exists behind one interface, **off by default** (the same opt-in/fail-closed rule the browser client follows): `PERSIANA_REPORTS_SINK=none|jsonl|postgres` (`persiana_api/reports.py`).

- **`JsonlReportSink`** (the dependency-free default when storage is wanted): append-only JSON Lines at `PERSIANA_REPORTS_PATH`, one compact report per line, **size-rotated** (`PERSIANA_REPORTS_MAX_BYTES` 5 MB, `PERSIANA_REPORTS_KEEP_FILES` 5) so disk use is bounded with no cron. Thread-safe.
- **`PostgresReportSink`**: rows in a new `monitoring_reports` table (migration `0002`, `db/monitoring.sql`). The table is **operational telemetry, not part of the content schema** — it is not in `db/schema.sql`/`docs/data-model.md`, so the seed and `test_schema_lint` are untouched.
- **Fail-soft selection** (`build_sink`): `postgres` with no URL, an unreachable database, or an unknown value logs a warning and falls back to `none`; a sink that raises during a write is caught and logged, and the route still returns `202` — telemetry never breaks the beacon.
- **Pure aggregation** (`reports.summarize`): counts (reports/vitals/errors/paths) and p50/p75/p95 of each metric per path and overall; reads either the stored `{type,…}` or the row `{kind,…}` shape. Read it with `python -m persiana_api.reports rollup` (`--json`, or `--database-url`); trim the DB with `… prune --keep N`. **No read endpoint** — deliberately, so the API stays read-only-plus-one-POST and no admin-auth surface is invented before the host is chosen.

Gates (this machine): Python API suite **121 run / 8 skipped** (unittest; pytest 113 passed / 8 skipped) — +28 new tests in `tests/test_reports.py` plus HTTP persistence/default tests in `tests/test_monitoring.py`; `ruff check .` clean; `api:contract` unchanged (still one POST, route set == contract); `api:seed:dry` parity OK. **Not run here:** the PostgreSQL sink and migration `0002` against a real server (no local PostgreSQL+PostGIS) — their SQL is checked statically and runs in CI's PostGIS service, like the rest of phase 8.

## Update 2026-12-15 (d) — LCP measured for real: desktop met, brand-mark critical-path waste removed (frontend perf)

The phase-7 "open half" was LCP < 2.5 s. It is now **measured twice** rather than asserted, and the answer is more precise than the backlog said: **LCP passes**; the homepage gate fails on **TBT**.

- **Desktop Lighthouse (the gate's preset, local single run):** `/fa/` perf 69, LCP **1454 ms ✅**, TBT **629 ms ❌**, CLS 0.000; `/fa/works/persepolis/` perf 94, LCP **1455 ms ✅**, TBT 0 ✅. The ~850 ms long task at ~263 ms is `styleLayout`/`paint`, not script (script eval ~133 ms) — the remaining homepage cost is rendering, not LCP.
- **Mobile lab (`npm run perf:lcp`, Pixel 7 / Slow-4G / 4× CPU):** `/fa/` LCP **2252 ms ✅** (FCP 2216), `/en/` **1528 ms ✅**, `/fa/works/persepolis/` **3508 ms ❌**. Desktop lab: 368 ms / 184 ms.
- **Fixed — the brand mark was the only oversized critical-path image.** `persiana-faravahar.webp` is 880 px / **89 KB** for a mark drawn at 96–192 px, and React hoists the first server-rendered `<img>` into `<link rel="preload" as="image">`, so it sat on the LCP path. New `scripts/build-brand-mark.mjs` emits 240/34.1 px renditions (12.2 / 34.1 KB); `BrandMark` gains a `srcSet`/`sizes` pair so the header fetches **12.2 KB** (`sizes="(min-width: 1024px) 112px, 78px"`) and the design page passes `sizes="192px"`. Preloaded image **89 → 12.2 KB** on every page (−77 KB), verified by the tool's new per-`<img>` probe.
- **Fixed — the preloaded image is now budgeted.** `perf-budget.mjs` reads `rel="preload" as="image"` (including React's `imageSrcSet`/`imageSizes`, resolved at 2× the declared `sizes`) and `perf-budget.json` adds `image_preload_kb: 40`. The 89 KB logo had been invisible to the bytes report, which is why it survived.
- **New instrument:** `apps/web/scripts/measure-lcp.mjs` (`npm run perf:lcp`) serves the export gzip/brotli like the host and reports the LCP element, the resources still in flight at paint, and each image's chosen rendition, under Lighthouse-mobile and desktop conditions.
- **Honest residual, quantified (not hidden):** (1) the works detail page is font-bound — Gulzar 171 KB + Amiri-Bold/Regular 104+104 KB + Lateef-Medium/SemiBold 88+87 KB; Lateef **cannot be subset** (Reserved Font Name), so the fix needs an owner-approved typography decision; (2) homepage **TBT** is layout, likely the Gulzar `swap` reflow; (3) the showcase loads `…-1600.webp` 347 KB + `…-1080.webp` 270 KB below the fold and (4) the works hero picks 1600w on phones (84 KB vs 55 KB) because the ladder has no ~1080 step — **both resolved in update (g)** (next-frame-only/AVIF-first preload, 240/320 px thumbs, 1080/1280 ladder steps). Details and options: `docs/phase-7/LCP-REPORT.md`.

Gates (this machine): `typecheck` 0; web tests **351/351** (+4 `tests/brand-mark.test.ts`); `lint` 0; `build` OK (167 pages); `perf:budget` PASS with the new preloaded-image column (`/fa/` JS 172.9/180, CSS 63.2/65, preloaded image 12.2/40); `npm run perf:lcp` reproducible. Lighthouse is local single-run (the CI mean-of-3 still only runs with a remote); no visual change (the mark's box is unchanged).

## Update 2026-12-15 (e) — homepage TBT to zero: the two main-thread monsters named and removed (frontend perf)

The update above left one homepage FAIL: TBT **629 ms** against the 200 ms budget. It was not a mystery
long task — it was two things, both found with a new trace tool rather than guessed at, and both now gone.

- **New instrument — `npm run perf:profile`** (`apps/web/scripts/profile-main-thread.mjs`): captures a Chrome
  CDP `Tracing` trace of the static export and reports main-thread busy time, the longest tasks and what each
  is made of, the hottest JS call sites, and a **TBT proxy** (top-level tasks > 50 ms after FCP, summed
  excess). Flags let a rule be bisected by injecting CSS (`--mutate`), fonts be aborted (`--nofonts`),
  animations be listed (`--animations`) or a raw trace be dumped (`--save`). This is what turned "944 ms
  Unattributable" into two named causes.
- **Fixed 1 — the below-the-fold islands mounted at hydration.** `next/dynamic` with `ssr: false` still
  rendered `HomeShowcaseLazy` and `LazyHeritageMap` the moment the host hydrated, so their React render, DOM
  insertion and first layout ran inside the load window: a ~420 ms React work-loop task in the bundle's
  scheduler. A new shared **`useInView`** hook (`src/components/use-in-view.ts`, `rootMargin: 120px 0px`)
  now warms the chunk eagerly but renders each island only once it approaches the viewport; a
  reserved-height placeholder (`clamp(340px, 58vw, 640px)` showcase, `clamp(260px, 56vw, 540px)` map) means
  nothing shifts while it waits. The margin is deliberately small — the showcase sits only ~167 px below a
  900 px-tall desktop window, so a generous margin would fire during load and undo the win.
- **Fixed 2 — `.brand-mark-rays` re-rastered its gradient every frame.** The brand sunburst spun on a
  `rotate()` keyframe (90 s/revolution — ~4°/s, imperceptible). Blink cannot composite a rotating
  `repeating-conic-gradient` behind a radial mask, so it re-rastered the 50-stop gradient on the main thread
  every frame: measured as a single **~500 ms task** on the home page. `will-change: transform`,
  `contain: paint` and removing the mask all failed to let it composite (measured through `--mutate`), so the
  motion is dropped (`packages/ui/src/styles/haft-eghlim.css`); the mark is unchanged at rest. This was the
  larger of the two.
- **Measured result (desktop Lighthouse, the gate's preset):** `/fa/` perf **69 → 95–97**, TBT **568 →
  0–64 ms ✅**, LCP **1234–1376 ms ✅**, CLS **0.000**; `/fa/works/persepolis/` perf **96**, TBT **0 ✅**,
  LCP 1234–1369 ms, CLS 0.000 (median of 3 runs each on `/fa/` and `/en/`). Trace: busy **2003 → 862 ms**,
  longest task **500 → 231 ms**, hottest JS call **423 → 254 ms**.
- **The H1 `sv-gold` shimmer was evaluated and kept.** It animates `background-position-x` (also
  non-composited), but it costs ~1 ms/frame and never forms a long task, so it does not move TBT — recorded
  rather than silently changed.
- **Guard:** `tests/lazy-islands.test.ts` (2) asserts the static HTML holds only the reserved-height
  placeholders and none of either island's own markup, so the deferral cannot silently regress.

Gates (this machine): `typecheck` 0; web tests **353/353** (+2 `tests/lazy-islands.test.ts`); `lint` 0;
`build` OK (167 pages); `perf:budget` PASS (`/fa/` JS 173.2/180, preloaded image 12.2/40). Lighthouse remains
a local single-run sample (the CI mean-of-3 needs a remote). Residual for the next work order is unchanged:
the works-detail page is font-bound on mobile (Lateef cannot be subset) and two below-the-fold showcase
images are oversized — see `docs/phase-7/LCP-REPORT.md`. **(Both image items, and the works-detail mobile
FAIL, are resolved in update (g); the font weight remains a payload/typography decision, not an LCP blocker.)**

## Update 2026-12-15 (f) — mobile homepage CLS attributed; accepted at 0.039 (tool + docs only)

The mobile lab left one number unexplained: `/fa/` CLS **0.039** (desktop 0.000). `perf:lcp`
(`apps/web/scripts/measure-lcp.mjs`) now reads `layout-shift` **sources** and prints, for each of the largest
shifts, the element, its text and its `previousRect → currentRect`:

- `/fa/` mobile: `.he-hero-triptych` and `.cta` move up **44 px** at ~3198 ms (CLS **0.0388**); `/en/` (no
  nastaliq) is 0.000. The timestamp is the Gulzar swap (171 KB, done ~2965 ms on Slow-4G).
- The cause is a **re-wrap**: the hero `.lead` is **2 lines / 88 px** in the fallback face and **1 line /
  44 px** with Gulzar. The H1 is stable (137 px in both).
- Gulzar is the only `swap` face in `fonts.css` (Amiri/Lateef are `optional`), and a metric-matched fallback
  is not viable (fallback single-line width **569 px** vs Gulzar **380 px**; ~33 % shrink needed for the
  380 px column).

Two fixes were scoped, each with an owner-visible trade-off: reserve two lines of height for the mobile-fa
`.lead` (nastaliq always shown, ~44 px extra whitespace), or flip Gulzar to `font-display: optional` (no
shift, but a cold slow load may show the fallback). **The owner accepted 0.039** — inside the "good" CLS
band (< 0.1), with the desktop gate at 0.000 — so no product code changed. The throwaway diff script was
removed; the attribution stays in the committed instrument. Report: `docs/phase-7/LCP-REPORT.md` (mobile CLS
section).

## Update 2026-12-15 (g) — image pass: the ladder, two false `sizes`, the double preload, and a lazy LCP element

The LCP pass left two image items open and one mobile FAIL. This pass closed all three, and the FAIL had a
different cause than the first report assumed: **the LCP image itself was `loading="lazy"`**.

- **Ladder `[240, 480, 960, 1080, 1280, 1600]`.** `scripts/lib/images.mjs` gained 1080/1280: 1080 is a Pixel 7
  at DPR 2.625 (380 px content → 997 device px), 1280 a 1366 desktop showcase (1104 px content). Before, both
  jumped 960 → 1600. The heritage-derived showcase entries name both steps; the editorial frames keep their own
  480/720/960/1080 ladder. The new files are build artefacts in the git-ignored `public/media` — no repo growth.
- **Two `sizes` claims were false.** The works hero said `100vw` for a frame inside the page gutter; the truthful
  mobile claim is `calc(100vw - 32px)`, which with the 1080 step selects `persepolis-12-sunset-colonnade-1080.avif`
  (**62.1 KB**) instead of the 1600 file (84 KB). `SHOWCASE_SIZES` (shared by the island and its preloader) is now
  `(min-width: 1200px) 1104px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 32px)` instead of the old
  `100vw / 92vw / 1600px`.
- **The preloader fetched two full frames per step.** It requested the next **and previous** slide at a
  hard-coded 1200 px slot in WebP, which pulled the night panorama (**347 KB**) and the miniature-garden frame
  (**270 KB**) for below-the-fold slides. It now preloads **only the next frame**, **AVIF first** (the same order
  as the `<picture>`), at the caller's real slot, and opts out on `save-data` / `2g` / `slow-2g`. A failed
  preload can only fall back to the 240/320 px thumb, never a full-size JPEG.
- **The rail thumbnail was a 480 px JPEG.** Thirty showcase candidates at 480 weighed **1.5 MB**; heritage
  slides now name the pipeline's **240** step and editorial slides their dedicated **320** thumb — **497 KB** for
  all thirty, **150 KB** actually requested by a phone (10 files; desktop 22 / 325 KB), and no `-480.jpg`
  showcase request in either profile.
- **The mobile works LCP element was the secondary hero, and it was lazy.** The sunset-colonnade frame is the
  *second* hero image; only the primary carried `priority`. On the stacked mobile layout the secondary is the
  largest painted box, so it gated LCP. Marking it `priority` (eager, high) is what moved the page from
  **3508 ms ❌ to 2248–2408 ms ✅ (5-run median 2248)**. `/en/works/persepolis/` measures **2304 ms ✅**. The
  ~450 KB of text faces still download and still finish after paint, but they no longer decide LCP — that
  remains a **payload/typography decision for the owner**, not an LCP blocker.
- **Measured (mobile lab, Pixel 7 / Slow-4G / 4× CPU):** `/fa/` **1560 ms**, `/en/` **1688 ms** (the homepage
  movement also includes the TBT/island pass above, so it is not attributable to images alone); desktop
  `/fa/works/persepolis/` **208–300 ms**. The detail page's rendition choice is 1080w on mobile and 960w on
  desktop; the homepage showcase picks 1080w mobile / 1280w desktop.
- **Guards:** `tests/showcase-preload.test.ts` (4: next-frame wrap, empty/single reel, connection opt-outs,
  exact `SHOWCASE_SIZES`), `tests/showcase-thumbs.test.ts` (1: every candidate ends `-240.jpg` or `-thumb.jpg`),
  and `tests/stories.test.ts` now accepts the `-thumb` suffix.

Files: `apps/web/scripts/lib/images.mjs`, `src/lib/stories/showcase.ts`, `src/components/stories/hero-showcase/
useShowcaseEffects.ts`, `HeroShowcase.tsx`, `src/components/HomeShowcase.tsx`,
`src/app/[locale]/(editorial)/works/[slug]/page.tsx`. Report: `docs/phase-7/LCP-REPORT.md` (image pass).

Gates (this machine): `typecheck` 0; web tests **358/358** (+5: `showcase-preload` 4, `showcase-thumbs` 1);
`lint` 0 errors / 0 warnings; `build` OK (167 static pages); `perf:budget` PASS (`/fa/` JS 173.2/180, CSS
63.2/65, preloaded image 12.2/40).

## Update 2026-12-15 (h) — JS/CSS diet: stories.css out of the dark layout, royal Lightbox on click, ratchets tightened

Measured first (per-file gzip over the 13 sampled pages): every sampled page carried the same ~52.4 KB CSS
baseline, and the nine (dark)-layout pages carried an extra 10.7 KB chunk. That chunk was `stories.css`
(the `.st-*` sheet, 89 KB raw), imported by the whole `(dark)` layout — yet a scan of all built HTML shows
`.st-*` classes only under `/stories/*` plus the legacy `/video/` stub.

- **`stories.css` moved to the segment.** Removed from `(dark)/layout.tsx`; new `(dark)/stories/layout.tsx`
  imports it for the stories subtree, and `(dark)/video/page.tsx` imports it for its two `.st-*` wrapper
  classes. Verified in the export: `/fa/stories/`, `/fa/stories/showcase/` and `/fa/video/` still link the
  chunk (63.0 KB total CSS there); home/listings/explore/timeline/compare/kings/empires listings drop it.
  **Sampled CSS 63.2 → 52.3 KB on every page.**
- **Royal Lightbox deferred.** `RoyalGallery` imported `Lightbox` statically and rendered it always (closed).
  It now mirrors `GalleryGrid`: `next/dynamic` (`ssr: false`) rendered only on first open.
  `/fa/kings/cyrus-the-great/` JS **176.1 → 175.0 KB**.
- **Dead app CSS removed (verified, not guessed):** `.ds-magnetic`/`.ds-ripple` (`globals.css`) and
  `.st-topbar`/`.st-badge` (`stories.css`) appear in no TSX, no built HTML and no JS chunk. `.journal-*`
  looked dead in the same audit only because the journal is empty today — the journal page renders those
  classes, so they stay.
- **Ratchets tightened to the new measurement:** JS **180 → 178 KB** (max sampled 176.5, works detail),
  CSS **65 → 54 KB** (max sampled 52.3). Stories routes (63.0 KB, legitimately carrying their sheet) are
  not in the sampled list and are unchanged.
- **Honest residual (next structural step, not hidden):** the 52.3 KB baseline is the design-system sheets
  (`haft-eghlim.css` 122 KB raw, `globals.css` 119 KB raw). A class-presence audit over all built HTML/JS
  flags ~34 KB raw of `haft-eghlim` rules (cinema/film/tazhib/sangab/gelim) and ~6 KB of `components.css`
  for components the app never renders — but those sheets are the `@persiana/ui` package contract, and
  `ui-pullquote`/`ui-cite`/accordion are reserved for upcoming MDX content, so nothing library-owned was
  deleted. Reaching the 45 KB target needs per-component CSS sheets imported by their components. On JS:
  framework 119 KB (React DOM 70.2 + router 44.5 + Turbopack 4.3) + `intl-messageformat` 12.3 KB +
  navigation/favorites/shared app code puts home at 173.7 KB; 170 needs a header/providers restructure.

Files: `src/app/[locale]/(dark)/layout.tsx`, `(dark)/stories/layout.tsx` (new), `(dark)/video/page.tsx`,
`src/components/royal/RoyalGallery.tsx`, `src/app/globals.css`, `src/app/stories.css`, `perf-budget.json`.
Report: `docs/performance-budget.md` (CSS/JS diet pass).

## Update 2026-12-15 (i) — font pass: Amiri/Gulzar inventory subset, no visual change

Measured first (Playwright resource timing, mobile viewport): `/fa/works/persepolis/` downloaded **553 KB**
of fonts — Gulzar 171 + Amiri-Regular 103 + Amiri-Bold 104 + Lateef-Medium 88 + Lateef-SemiBold 87 — and
`/fa/kings/cyrus-the-great/` the same five faces (554 KB); `/fa/` 379 KB, `/en/works/persepolis/` 260 KB
(incl. Gulzar 171 for its few Persian glyphs). The fa pages were subset to wide script blocks, not to what
the site renders.

- **Inventory subset in the generator.** `packages/fonts/scripts/build-fonts.py` now collects the
  codepoints actually used — built HTML (`apps/web/out/**/*.html`) + `apps/web/messages/*.json` +
  `content/heritage/**` (md/mdx/yaml, so unpublished drafts count) + `apps/web/src` ts/tsx — **202
  codepoints** on this export, and subsets Amiri + Gulzar to exactly that (same shaping-feature options;
  baseline reproduction matched shipped sizes byte-for-byte before the switch). Falls back to the wide
  blocks if the inventory is unavailable (<50 codepoints). Lateef untouched (Reserved Font Names).
- **Measured after:** Amiri-Regular **103 → 50 KB**, Amiri-Bold **104 → 51 KB**, Gulzar **171 → 132 KB**
  (woff2); downloads `/fa/works/persepolis/` **553 → 408 KB**, `/fa/` **379 → 233 KB**; fa font preload
  **170.7 → 131.4 KB** in `perf:budget` (budget 175 unchanged). EB Garamond/Cormorant variable faces were
  rebuilt in the same run at essentially identical sizes.
- **No visual change, verified:** mobile + desktop screenshots of `/fa/` and `/fa/works/persepolis/`
  after the pass render Gulzar nastaliq, Amiri body and Lateef UI text identically (no missing-glyph
  fallbacks); mobile lab LCP still PASS (works detail **2252 ms**, home **1524 ms**, CLS unchanged).
- **Residual (owner decision, unchanged):** Lateef Medium/SemiBold (~175 KB on works/kings detail) serve
  UI weights 500/600 that Gulzar (400 only) cannot; dropping them changes UI weight rendering and was
  scoped in `docs/phase-7/LCP-REPORT.md` — not taken silently.
- **Operational duty recorded** in `packages/fonts/README.md`: re-run `fonts:build` + `fonts:sync` after
  promoting new content (fa.mdx), adding pages, or changing messages.

Files: `packages/fonts/scripts/build-fonts.py`, regenerated `packages/fonts/web/*` + `font-manifest.json`,
synced `apps/web/public/fonts/web/*`. Reports: `docs/performance-budget.md` (font pass),
`docs/phase-7/LCP-REPORT.md` (remaining cost #1).

## Update 2026-12-15 (j) — claims verification queue: all 84 claims ranked, H-first, nothing verified by tooling

The content blocker is owner source work; this update makes it executable in the cheapest order without
inventing or verifying a single claim.

- **New `scripts/claims-queue.py` (`npm run content:claims`)** writes `docs/phase-5/CLAIMS-QUEUE.md`:
  every unresolved `facts.md` claim verbatim (**84 of 84 unresolved, 56 high-priority H** — same
  unresolved definition as `content-queue.py` READY), ranked by (H unresolved, unresolved total,
  unlicensed images, slug). Order: persepolis (11, H2) → pasargadae (8, H4) → bisotun (7, H5) →
  takht-e-soleyman (7, H5) → armenian (8, H6) → shushtar (8, H6) → chogha-zanbil (9, H6) →
  naqsh-e-jahan (9, H6) → hyrcanian (8, H8) → persian-garden (9, H8); 109 approved images still without a
  verified licence. Inside each work, H claims come first; Source/Confidence columns are left blank for
  the owner, with the `kind()` need-hint from `content-brief.py` (UNESCO identity / number-date /
  attribution / descriptive) so each row says what kind of source settles it.
- **Cheapest trio vs roadmap trio, costed side by side:** persepolis + pasargadae + bisotun =
  **26 claims (11 H), 38 unlicensed images**; the OWNER-DECISIONS trio (persepolis, persian-garden,
  takht-e-soleyman) = **27 claims (15 H), 44 unlicensed images**. The choice stays the owner's.
- **Briefs for all ten works:** `content-brief.py --all` generated the seven missing work orders in
  `docs/content-work/` (previously only the roadmap three existed).
- **Cross-linked:** `CONTENT-QUEUE.md` now points at the claims queue; no READY logic changed
  (`content:mvp` still exits 1 by design).
- **Guard verified + encoding fix:** `content-promote.py bisotun` refuses cleanly (lists the open claims,
  exit 1, no `fa.mdx` written) — after fixing the same cp1256 stdout crash as pilot-status/phase0-check
  (its refusal message quotes Persian claim text).

Files: `scripts/claims-queue.py` (new), `scripts/content-queue.py` (pointer line),
`scripts/content-promote.py` (stdout fix), `package.json` (`content:claims`),
`docs/phase-5/CLAIMS-QUEUE.md` (new), `docs/phase-5/CONTENT-QUEUE.md`,
`docs/content-work/<slug>.md` ×10. No claim, source or confidence value was changed anywhere.

## Update 2026-12-15 (k) — UNESCO identity verified for all ten works against the official list pages

The ten `unesco_id_candidate` values in `_pilot.yaml` came from memory. Each official page
(`whc.unesco.org/en/list/<id>`) was read and matched on property name + inscription year + criteria —
**all ten matched exactly**: persepolis 114 (1979, i/iii/vi), pasargadae 1106 (2004, i/ii/iii/iv),
chogha-zanbil 113 (1979, iii/iv), bisotun 1222 (2006, ii/iii), takht-e-soleyman 1077 (2003,
i/ii/iii/iv/vi), naqsh-e-jahan 115 (1979, i/v/vi — official name "Meidan Emam, Esfahan"),
armenian-monastic-ensembles 1262 (2008, ii/iii/vi), shushtar-hydraulic-system 1315 (2009, i/ii/v),
persian-garden 1372 (2011, i/ii/iii/iv/vi), hyrcanian-forests 1584 (2019, ix; dossier 1584bis after the
2023 boundary modification).

- **`unesco_id` recorded** in every `fa.draft.md` frontmatter; `_pilot.yaml` flags flipped
  (`unesco_id_verified: true`, candidates kept as history); each `facts.md` هویت یونسکو table now marks
  شناسه/سال/معیارها **بله** with the official URL.
- **Official coordinates for the seven single-site works** (sidebar DMS → decimal, 4 dp) in both
  frontmatter and `content/heritage/_geo.yaml`: persepolis [52.8903, 29.9344], pasargadae
  [53.1673, 30.1938], chogha-zanbil [48.5221, 32.0086], bisotun [47.4367, 34.3883],
  takht-e-soleyman [47.235, 36.6039], naqsh-e-jahan [51.6778, 32.6574], shushtar [48.8358, 32.0186].
  The three serial properties keep their approximate representative point (`_geo.yaml` file-level
  `verified` stays false) until per-component points are taken from the official Maps pages.
- **Registration claim rows resolved from the same opened pages (11):** every pure identity claim
  («ثبت …؛ معیارها …») plus hyrcanian #2/#3 (15 Iranian components in 3 provinces at inscription;
  2023 extension, 17 parts) now carry the official URL + `confirmed`. Persian-garden #1 stays open —
  its «۶ استان» element is not enumerated on the official page text. Descriptive claims were **not**
  touched, even where a fetched page states them; they stay in the owner queue.
- **Regenerated status:** pilot-status missing required fields **40 → 23** (voice ×10, sources ×10,
  serial coordinates ×3 remain); phase-0 exit check P0-1b now **10/10 شناسه تأییدشده** (PASS 6 · OWNER 8);
  claims queue **84 → 73 unresolved (56 → 52 H)** with hyrcanian entering the cheapest trio
  (persepolis + pasargadae + hyrcanian-forests: 22 claims, 11 H); READY still **0/10** (fa.mdx,
  licences and meta gates untouched). ADR-0007 amendment records the confirmed table.

Files: `content/heritage/_pilot.yaml`, `_geo.yaml`, `<slug>/fa.draft.md` ×10, `<slug>/facts.md` ×10;
regenerated `docs/phase-0/pilot-status.md`, `phase0-exit-check.md`, `docs/phase-5/CLAIMS-QUEUE.md`,
`CONTENT-QUEUE.md`.

## Update 2026-12-15 (l) — licence & replacement queue: 109 images ranked by register action

New **`scripts/license-queue.py` (`npm run license:queue`)** writes `docs/phase-0/LICENSE-QUEUE.md`,
reusing `license-register.py` `stats()/issues()/action()` verbatim — the same definitions as the release
gate. Works are ranked cheapest-to-ready first by (blocked, still-to-verify, slug): armenian (6 imgs,
1 blocked) → shushtar (7, 1) → chogha-zanbil (8, 1) → persepolis (17, 1) → takht-e-soleyman (8, 2) →
pasargadae (13, 2) → naqsh-e-jahan (15, 2) → bisotun (8, 3) → hyrcanian-forests (8, 3) →
persian-garden (19, 8). Per work, all 109 images are listed with role, dimensions, every auto-issue and
the register action, sorted replace → find-licence → find-larger, plus missing visual roles
(portrait-crop ×4 works; overview/detail for armenian) and hero readiness (no hero is ready anywhere).

- **Totals (unchanged truth, now actionable):** 109 registered, **0 licence-verified, 0 release-ready,
  24 blocked**; actions replace 24, find-licence 85, find-larger 0, ok 0 — find-larger shows 0 only
  because register precedence puts find-licence first; **81 images carry the low-res tag** in their
  Issues column (short side <800px), all 10 heroes are <1600w, 23 watermarked + 1 non-photo.
- **Register refreshed:** `license:export` regenerated the owner CSV at the current 109 images
  (typed values preserved); `image-license-status.md` regenerated with a pointer to the queue;
  `license:gate` still FAILs 10/10 by design (exit 1).
- Nothing was licensed, replaced or marked verified by tooling; replacements still enter only via
  `media-inbox` + `media:intake` (new heroes >=2400w; register flags <1600w — both thresholds stated
  in the queue header).

Files: `scripts/license-queue.py` (new), `scripts/license-register.py` (report pointer),
`package.json` (`license:queue`), `docs/phase-0/LICENSE-QUEUE.md` (new),
`image-license-register.csv` (refreshed), `image-license-status.md` (regenerated).

## Update 2026-12-15 (m) — per-component CSS extraction: unused families out of the monoliths, orphans deleted

The diet audit (update (h)) flagged ~34 KB raw of `haft-eghlim` rules for components the app never
renders. Deleting library CSS would break the `@persiana/ui` contract, so the rules moved instead:

- **Extracted to `packages/ui/src/styles/parts/<component>.css`, side-effect-imported by their
  component** (13,597 B raw): `he-sangab`→SangabNewsletter, `he-archcard`→ArchCard, `he-gelim`→
  GelimChips, `he-hotspot`/`he-slideshow`/`he-negargar`→MediaClient, `he-chahar`→ChaharBaghGrid,
  `he-opener`→IwanFrame, `he-badgir`→BadgirProgress, `he-term`/`he-kashi`→KashiTooltip (all out of
  `haft-eghlim.css`), `ui-tip`→Tooltip (out of `components.css`). Extraction is byte-exact text surgery
  (brace-matched spans); mixed-selector rules (e.g. grouped media-query rules shared with kept families)
  stay in the monoliths. Each owning component was verified unimported anywhere in `apps/web/src`, and
  the mechanism is fail-safe regardless: styles now follow the component wherever it is used.
- **Deleted as true orphans** (no `.tsx` in `apps/` or `packages/ui` references them, template-literal
  construction checked): `he-cinema`, `he-film`, `cards-featured` (haft-eghlim), `ui-terms`
  (components.css), `arch-cap` (ui.css) — 7,620 B raw.
- **Measured:** sampled CSS **52.3 → 49.7 KB gz on every sampled page**; CSS ratchet **54 → 51 KB**.
  JS unchanged (173.7 home / 176.5 max).
- **Verified safe:** build OK; ui tests **134/134** (new `src/css.d.ts` keeps the package typecheck
  adopting the side-effect imports); desktop screenshots pixel-identical before/after (works detail,
  kings detail); home/stories/lab/mobile deltas are autoplay/ken-burns animation phases only.
- **Residual:** used-component families in Tazhib/Identity/Editorial/MediaExperience still ship globally
  (~2.6 KB gz above the 45 KB long-term target, plus `globals.css`); extracting those is the same
  mechanism file-by-file as the library grows into them — deliberately not forced in this pass.

Files: `packages/ui/src/styles/parts/*.css` (9 new), `haft-eghlim.css`/`components.css`/`ui.css`
(trimmed), 9 component `.tsx` side-effect imports, `packages/ui/src/css.d.ts`, `apps/web/perf-budget.json`.
Report: `docs/performance-budget.md` (per-component extraction).

## Update 2026-12-15 (n) — header JS diet: chunker merge + lazy panels; favorites deferral measured and rejected

All values measured per page (gzip, first-render scripts) across five controlled builds; only wins kept.

- **Turbopack chunking (`next.config.ts`): `minChunkSize` 50000 → 200000 raw.** Merges the small app
  chunks the default left separate: every sampled page **−0.9 KB**, worst page (works detail)
  176.5 → 175.6 KB before panel splits. `priorityRoutes` and `maxChunkCountPerGroup: 8` were built and
  measured — **identical numbers**, so neither is kept.
- **Lazy panels:** `ReadingComfort` settings panel → new `ReadingComfortPanel.tsx` via `next/dynamic`
  (`ssr: false`, loads on first open); `ThemeSwitcher` popover → new `ThemeSwitcherPanel.tsx` in
  `@persiana/ui` via `React.lazy` (its two tests now `await findByRole`, still asserting the same
  behavior; ui suite 134/134). Combined with chunking: **home 173.7 → 172.1 KB, worst sampled page
  176.5 → 174.9 KB**; JS ratchet **178 → 176 KB**.
- **Rejected on measurement (twice): lazy `FavoritesNavLink`.** Home gains only 0.5–0.9 KB, but pages
  that also render `FavoriteButton` (works/royal detail, listings) get **heavier by 1.2–1.8 KB** — the
  favorites module duplicates across the static/dynamic boundary under Turbopack. Reverted both times;
  the counter box was already shift-proof (`.ui-fav-count` min-width 2ch), so the blocker is bundler
  duplication, not layout.
- **Residual to 170 KB (honest):** framework 119 KB (React DOM 70.2 + router 44.5 + Turbopack runtime
  4.3) + `intl-messageformat` 12.3 + router-error runtime 10.3 (identified by chunk strings) + a
  duplicated 5-module Link subset (3.2 KB; both copies' module-id sets verified overlapping) that
  survives every chunking knob tried. Home sits at 172.1 KB (dynasties 170.7); closing the last ~2 KB
  needs that dedupe or a framework upgrade, not more islands.
- **CLS/LCP unchanged:** mobile home CLS 0.039 (accepted baseline), desktop 0.000, works detail CLS
  0.003; mobile LCP PASS (home 1596 ms, works detail 2324 ms in the final configuration's lab runs —
  same lab, ±run variance).

Files: `apps/web/next.config.ts`, `src/components/ReadingComfort.tsx` + `ReadingComfortPanel.tsx` (new),
`packages/ui/src/components/ThemeSwitcher.tsx` + `ThemeSwitcherPanel.tsx` (new),
`packages/ui/tests/haft-eghlim.test.tsx`, `apps/web/perf-budget.json`. Report:
`docs/performance-budget.md` (header JS diet).

## Update 2026-12-15 (o) — per-component CSS round 2: identity/card/skeleton/tabs extracted; tazhib/editorial measured and kept global

Same byte-exact extraction mechanism as update (m), extended to families whose components the app does
use — styles now follow the component, so pages that never import it stop paying:

- **Extracted (5,866 B raw):** `identity.css` (`he-footer`, `he-bottomnav`, `he-dcrumb`, `he-header` →
  Identity.tsx; app imports it only via WorkCard), `ui-card.css` (`ui-card` → Card.tsx **and**
  Skeleton.tsx **and** ArchCard.tsx — all three render those classes, verified in source),
  `ui-skel.css` (+ `he-skel-shift` keyframes → Skeleton.tsx; not imported by the app today),
  `ui-tabs.css` (`ui-tablist`/`ui-tabpanel` → Tabs.tsx; likewise unused by the app today).
- **Measured:** typical sampled page **49.7 → 49.0 KB CSS**; works list/detail **49.7 → 49.9 KB**
  (they consume card/identity styles and pay small-chunk gzip overhead). Ratchet stays **51 KB**
  (max headroom 1.1 KB). Screenshot pixel-diff vs the pre-extraction build: works/kings/stories/lab
  desktop identical, home/mobile deltas are autoplay/ken-burns phases only.
- **Built, measured, reverted — tazhib + editorial:** extracting `he-tazhib`/`he-qanat`/`he-minaret`/
  `he-mihrab`/`he-mirror` (Tazhib.tsx, works detail only) and `ui-acc`/`ui-pullquote`/`ui-cite`
  (Editorial.tsx, MDX pages) made works detail **heavier (49.7 → 50.9 KB)**: fragmentation overhead on
  the heaviest consumer outweighs the monolith shrink. Both stay in the global sheets until their
  consumers spread beyond works detail — the extraction itself was sound (screenshots identical).
- **Parser hardening from a failed first attempt:** v1 span detection cut one span mid-comment
  (`editorial.css` parse error caught by the build). The v2 scanner tracks comments/strings properly,
  asserts brace balance, and every emitted file was postcss-parse-validated before rebuilding.

Files: `packages/ui/src/styles/parts/{identity,ui-card,ui-skel,ui-tabs}.css` (new),
`haft-eghlim.css`/`components.css` (trimmed), side-effect imports in Identity/Card/Skeleton/ArchCard/Tabs.
Report: `docs/performance-budget.md` (per-component CSS round 2).

## Update 2026-12-16 — real PostgreSQL + PostGIS run, Alembic/seed/DB tests, Schemathesis 4, `NEXT_PUBLIC_USE_API` verified

The open half of phase 8 ("the SQL has never run against a real server here") is closed. A user-space **PostgreSQL 18.7 + PostGIS 3.7.0** (GEOS 3.15.1, PROJ 9.8.1) cluster runs locally on `127.0.0.1:55433` (trust auth, databases `persiana`, `persiana_test`, `persiana_mig`; no admin/Docker needed).

- **Real migration bug found and fixed.** The first `alembic upgrade head` failed on `monitoring.sql`'s `LIKE '/%'`: psycopg's `exec_driver_sql` with `format`/`pyformat` paramstyles rejects bare `%`. New `dbutil.run_script` doubles `%` for those paramstyles and is used by migrations 0001 and 0002 (`tests/test_dbutil.py`). Alembic chain then green: `upgrade head` → `downgrade base` → `upgrade head` (version 0002, **19 tables**).
- **Seed and repository verified on both fixtures.** Seed synced the synthetic 3-site fixture and, after it, the real `content/` (0 published works, 10 skipped → all content tables back to 0 rows). DB-gated `tests/test_db_integration.py` now **10/10 pass** against PostGIS: seed idempotency, delete-removal, `ST_Distance` vs haversine, the published⇒verified CHECK, GIN full-text + `pg_trgm` indexes, every read shape, search/list, nearby, NUL safety, and the new report-sink test. That test also exposed a real bug in the report CLI: `_read_postgres` built its pool with `open=False` and never opened it (`PoolClosed`); fixed and verified live with `reports rollup --database-url` (and `prune` in the DB test).
- **Live Postgres-backed server.** With `PERSIANA_REPOSITORY=postgres` the API served `/health`, `/health/ready`, `/api/v1/heritage`, `/provinces`, `/map/sites`, `/map/nearby` and `/search` from PostGIS (synthetic fixture, then restored to the real 0-row state). `pytest` (with DB URL): **127 passed**, ruff clean; without a DB server 117 passed / 10 skipped.
- **Contract fuzzing (Schemathesis 4.34.4) to zero.** Findings were fixed in the contract/server, not hidden: GET operations that validate query params now document **422** (10 operations); 405 responses forward the `Allow` header; `MonitoringReport` is a strict `oneOf` `VitalsReport`/`ErrorReport` with exact metric names/limits/patterns and nullable `stack`/`digest`; `ratings` values are validated; NUL (`\x00`) is stripped in `normalize_fa` on **both** the Python and TS sides (PostgreSQL rejects NUL in text params — it previously produced a 500 on `/search?q=%00`); `q` requires a non-whitespace/non-NUL char, and a NUL/whitespace-only list filter is treated as "no query". Result: **0 failures** on seeds 42/7/1/123 (~7,690 generated cases) against the Postgres repository and seed 42 against the file repository. `pyproject.toml` pins `schemathesis>=4.0`; `.github/workflows/api.yml` now uses the 4.x flags (`--url`, `--max-examples`) and the fuzz job is no longer `continue-on-error`; `.schemathesis/` is git-ignored.
- **Frontend integration verified in a real browser.** Built with `NEXT_PUBLIC_USE_API=true` and `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`, against the live Postgres-backed API with `PERSIANA_CORS_ORIGINS=http://127.0.0.1:4173`: English site search for "Alpha" rendered the API result **Test Site Alpha** (response 200, `Access-Control-Allow-Origin: http://127.0.0.1:4173`) and requested **no** `/data/search.*` file. With the API server stopped, the same build's `/fa/works/` search for «تخت جم» fell back to the static index (1 card, تخت جمشید) and showed the degraded-mode notice; the header site search also fell back to static results. Temporary specs were removed and the DB restored to 0 published rows.
- **Progress tooling brought back to truth.** `scripts/progress.py` hard-coded content stage C2 to 0% forever; it now reads `unesco_id_verified` from `content/heritage/_pilot.yaml` (**10/10 → C2 100%**), and C3 reflects the UNESCO-confirmed claims. `docs/progress-model.json` phase 8 moved from written 52 / verified 18 to **written 82 / verified 66**; `docs/PROGRESS.md` regenerated.

Files: `apps/api/persiana_api/{dbutil,queries,textfa,app,reports,seed}.py`, `apps/api/migrations/versions/{0001,0002}*.py`, `apps/api/tests/{test_dbutil,test_textfa,test_monitoring,test_db_integration}.py`, `api/openapi.yaml`, `packages/shared-utils/src/persian.ts` + test, `apps/api/pyproject.toml`, `.github/workflows/api.yml`, `.gitignore`, `apps/api/README.md`, `docs/adr/0022-monitoring-report-storage.md`, `scripts/progress.py`, `docs/progress-model.json`, `docs/PROGRESS.md`.

## Update 2026-12-16 (b) — backend hardening (rate limit / request id / access log), ranking parity, and the live explore map + work facts

The two open items of phase 8 named in the previous entry are closed, and the `NEXT_PUBLIC_USE_API` path now covers the map and the work pages, not only search.

- **Rate limiting, request ids and access logs.** A pure fixed-window limiter (`persiana_api/ratelimit.py`) guards every route except `/health`, `/health/ready` and CORS preflight; a limited client gets the normal `{code, message}` body with `code: "rate_limited"`, `429` and `RateLimit-Limit/Remaining/Reset` + `Retry-After`. Middleware order is access log → security headers → CORS → limiter, so an error response still carries the security headers and CORS. `PERSIANA_RATE_LIMIT` (default 120/min, `0` disables) and `PERSIANA_TRUST_PROXY` (read the client from `X-Forwarded-For` only behind a trusted proxy) configure it. Every response exposes an `X-Request-ID`: a safe incoming value is reused, anything else is replaced. `PERSIANA_ACCESS_LOG` (`json` default, `text`, `off`) writes one line per request with the query string stripped. 38 tests in `apps/api/tests/test_hardening.py`.
- **Ranking parity with `@persiana/search`.** The Python ranker now lives in `persiana_api/ranking.py` with the same weights and per-field scores as the TS package, the same Dice 0.45 typo threshold, the best *individual* alias compared for fuzzy hits (not the joined alias field) and ties broken by slug; the Postgres candidate query narrows exact hits and falls back to the full index when a typo needs `pg_trgm`, and `search_text` now includes province and period names. One shared fixture (`packages/search/fixtures/ranking-parity.json`) is asserted by both `packages/search/tests/parity.test.ts` (20 cases) and `apps/api/tests/test_ranking_parity.py`. `429 RateLimited` is documented on all 14 limited operations in `api/openapi.yaml`.
- **Live explore map and work facts, static-first.** In the API build the explore page swaps the static pins for the live `/api/v1/map/sites` GeoJSON (`pins-from-geo.ts` keeps the server pins' localized province labels and ignores an empty/unusable collection) and states the degraded mode when the API is unreachable; the work page replaces its key facts with the canonical `/api/v1/heritage/{slug}` record (`work-facts.ts`, `WorkFactsLive.tsx`) and keeps the server-rendered facts with an offline notice otherwise. Both islands are dynamic-imported after hydration, so the data source and API client never load on first render. **The `Work` message namespace is passed as props** (it is not in `CLIENT_NAMESPACES`), keeping the client payload small and the phase-5 guard green.
- **The default static build stays byte-clean.** A dynamic `import()` inside a dead branch still creates a client edge, so the first build shipped the two islands (+0.8 KB). `next.config.ts` now aliases them to `src/lib/live-islands-off.ts` whenever `NEXT_PUBLIC_USE_API` is not `true`; with the alias the default build returns to its baseline (`/fa/explore/` 172.9 KB, `/fa/works/persepolis/` 175.0 KB) and the API build keeps the real components.

Gates on the owner machine: `typecheck` 0; JS tests 589 (web 399, ui 134, api-client 14, search 29, shared-utils 13); Python **144 passed** with PostGIS (134 passed / 10 skipped without a server); `lint` 0 errors / 0 warnings; `build` OK (167 static fa/en pages); `perf:budget` PASS (JS 176 / CSS 51 KB ratchets; `/fa/` 172.2, works detail 175.0); `docs/progress-model.json` phase 8 → written 88 / verified 72; `docs/PROGRESS.md` regenerated. Still open: the live-browser pass for the map/facts islands (needs a temporary published fixture), the staging deploy, and everything in the content/licence line (0/10 works READY, 0/109 licences).

Files: `apps/api/persiana_api/{ratelimit,accesslog,ranking,app,queries,postgres,seed,settings}.py`, `apps/api/tests/{test_hardening,test_ranking_parity,test_core,test_db_integration}.py`, `api/openapi.yaml`, `.github/workflows/api.yml`, `packages/search/{src/index.ts,fixtures/ranking-parity.json,tests/parity.test.ts}`, `apps/web/{next.config.ts,messages/fa.json,messages/en.json}`, `apps/web/src/lib/{data/source.ts,data/api-source.ts,pins-from-geo.ts,work-facts.ts,live-islands-off.ts}`, `apps/web/src/components/{ExploreMapLive,WorkFactsLive}.tsx`, `apps/web/src/app/[locale]/(dark)/explore/page.tsx`, `apps/web/src/app/[locale]/(editorial)/works/[slug]/page.tsx`, `apps/web/tests/{data-source,pins-from-geo,work-facts}.test.ts`, `apps/api/README.md`, `docs/SECURITY.fa.md`, `docs/progress-model.json`, `docs/PROGRESS.md`.

## Update 2026-12-16 (c) — the staging round-trip proven end to end; the deploy-asset step is now one tested script

The open item of phase 8 was "staging deploy/host". The hosted deploy still needs the owner's host, domain and credentials, but everything that can be proven **before** that is now proven — on the file repository and on a real PostGIS, live and with the API switched off — and the deploy assembly itself was found to have a real bug, fixed and tested. Full runbook: **`docs/phase-8/STAGING.fa.md`**.

- **Synthetic fixture, never content.** `scripts/staging-fixture.py` writes one clearly-labelled fake work (`تخت جمشید (نمونهٔ staging)`, `unesco_id 9999`) into a temp directory outside `content/`, so the API can return data at all (0 of 10 real works are published/verified). `PERSIANA_CONTENT_DIR` points the API at it.
- **API on the file repository and on PostgreSQL 18.7 + PostGIS 3.7.0.** File: `/health`, `/health/ready`, `/api/v1/heritage/persepolis` → 200. Postgres: a scratch `persiana_staging` database was created, `alembic upgrade head` run, the fixture seeded (`heritage_sites=1`), and the live server answered `/health/ready` ok and `/api/v1/map/nearby?lat=29.9&lng=52.9&radius_km=50` with `distance_km: 3.5` (real PostGIS). CORS returns `Access-Control-Allow-Origin: http://127.0.0.1:4173` and `X-Request-ID`.
- **API-enabled build, browser-verified in both directions.** With `NEXT_PUBLIC_USE_API=true`, `/fa/works/persepolis/` fills its key facts from `/api/v1/heritage/persepolis` (UNESCO id ۹۹۹۹, staging province/period/category ۱۹۷۹, criteria i, iii) and shows *اطلاعات از دادهٔ زندهٔ API خوانده شد.*; `/fa/explore/` swaps its static pins for `/api/v1/map/sites` (pin label carries the fixture name) with no console errors; `/fa/works/?q=تخت` calls `/api/v1/search…` (200) and never fetches `/data/search.fa.json`. With the API stopped and the 60 s `Cache-Control` expired, the same build keeps the server-rendered map/facts and shows the offline notice — no error, no blank page.
- **A real deploy bug found and fixed: `security.txt` was never copied into the export.** All three deploy workflows were supposed to serve `/.well-known/security.txt` but none copied it, so the deployed site would have answered 404. There is now one assembly step, `scripts/lib/deploy-assets.mjs` + `scripts/deploy-assets.mjs` (`npm run deploy:assets`), that copies `_redirects`, writes `_headers` (template, or keeps the CSP build's file) and appends the `X-Robots-Tag: noindex` rule idempotently, and writes the served `.well-known/security.txt` (instruction comments stripped). Preview/staging call it with `--noindex`; production calls it with `--contact`/`--site-url` (from `CONTACT_EMAIL`/`PRODUCTION_SITE_URL`) and now **fails the job** if the address/domain variables are empty or the file still says `example.org`. Twelve tests (`scripts/test-deploy-assets.mjs`, also in `selftest:tools`) cover the substitution, idempotency, refusal to run on a non-built directory, and assert that all three workflows call the script with the right noindex flag. After the change the static server answered `GET /.well-known/security.txt` with **200**.
- **A self-hosted API for staging.** `compose.staging.yml` runs the existing `apps/api/Dockerfile` on the file repository (no database, nothing to migrate), binds `127.0.0.1:8000` for the host's reverse proxy, and validates with `docker compose config`. It documents why Postgres must not be enabled against an empty database.

Gates on the owner machine: `deploy-assets:test` **12/12**; `security-txt:test` 5/5; `headers:audit` 2/0; `docker compose config` clean; the API-enabled build and `perf:budget` unchanged. Still owner-blocked: the actual hosted staging (Cloudflare token/account or VPS + domain), and the content/licence line (0/10 works READY, 0/109 licences).

Files: `scripts/staging-fixture.py`, `scripts/{deploy-assets.mjs,test-deploy-assets.mjs}`, `scripts/lib/deploy-assets.mjs`, `compose.staging.yml`, `.github/workflows/{deploy-preview,deploy-staging,deploy-production}.yml`, `package.json`, `deploy/README.md`, `docs/phase-7/DEPLOY-RUNBOOK.md`, `docs/phase-8/STAGING.fa.md`, `docs/STATUS.md`, `docs/progress-model.json`, `docs/PROGRESS.md`.

## Update 2026-12-16 (d) — phase 9 operations tooling (backup/restore, rollback, alerting, prod stack, scanning) and the content release-readiness line

Both of the phase-9 gaps and the content "release readiness" gap were developed fully. Everything below is **runnable and tested with no Docker daemon, no database and no cloud account**; the only parts left are the ones that genuinely need the outside world.

**Operations tooling (phase 9), each with tests**
- **Backup + restore.** `scripts/lib/backup.mjs` + `scripts/backup.mjs` + `scripts/restore.mjs`: a snapshot is a content copy **plus a SHA-256 `manifest.json`** (portable POSIX paths), so it can be verified without a DB, `tar` or an encryption tool; the optional `pg_dump` (custom format) lands in the same slot. Retention keeps the newest snapshot of each of the **last 7 UTC days** and of each of the **last 4 ISO weeks** (never counted twice). Restore is **fail-closed** — `--verify-only` re-hashes and writes nothing; a real restore refuses a non-empty target unless `--force`, and then **keeps the old tree aside** as `<to>.pre-restore-<stamp>` instead of deleting it; `--restore-db` needs an explicit `pg_restore`. `scripts/test-backup.mjs` **12/12** (round-trip byte-for-byte, damaged-snapshot refusal, retention, arg/env parsing).
- **Rollback.** `scripts/lib/rollback.mjs` + `scripts/rollback.mjs`: rollback = *redeploy the previous version tag through the same production gate* (`gh workflow run deploy-production.yml -f tag=…`), dry-run by default. `scripts/test-rollback.mjs` **6/6**.
- **Alerting.** `scripts/lib/uptime.mjs` + `scripts/uptime-check.mjs` gained a webhook (`--webhook` / `$ALERT_WEBHOOK_URL`, `--alert-on=down|always`) that POSTs a compact JSON summary and is **fail-soft** (a broken alert never changes the probe's exit code; the URL is never echoed). `.github/workflows/uptime.yml` posts an out-of-band alert on failure when the `ALERT_WEBHOOK_URL` secret is set.
- **Production stack.** `apps/api/Dockerfile` gained `ARG PERSIANA_INSTALL_DB` (installs the `db` extras) and always copies Alembic; `apps/api/entrypoint.sh` runs `alembic upgrade head` then seeds the derived index before uvicorn, translating the plain `postgresql://` DSN into the `postgresql+psycopg://` form Alembic needs. `compose.prod.yml` is `postgis/postgis:16-3.4` + the API + `nginx` (only `/api/` and `/health/` are exposed, from `deploy/nginx/api-proxy.conf`); required values fail loudly (`${VAR:?}`). `scripts/test-compose.mjs` **9/9** (text contracts + `docker compose config`, including that a missing `PERSIANA_DB_PASSWORD` is rejected).
- **Scanning + workflow validation.** `.github/workflows/container-scan.yml` builds the API image with `PERSIANA_INSTALL_DB=1` and scans it (Trivy, SARIF to code scanning, HIGH/CRITICAL fail). Because **no workflow here has ever run**, `scripts/test-workflows.py` **9/9** statically checks all ten files (YAML parses, actions pinned to a ref, 5-field crons, no secrets in `on:`, the production environment and its gates, noindex on preview/staging, the alert wiring).

**Content line and release readiness**
- `scripts/release-readiness.py` (+ `scripts/test-release-readiness.py` **9/9**) produces **one honest report** — `docs/release/READINESS.md`, `npm run release:readiness` — that separates the **MVP gate** (≥3 *published* works READY) from the **release/deploy gate** (all 10 works + `_geo.yaml` verified) and lists each work's blockers. `--gate=mvp|release` (and `--gate` = both, the default) make the report an exit-code gate too. It **never marks anything verified** and its READY rule is **proven to agree with `content-queue.py` on the real repository** so the tools cannot drift. Today: **0/10 READY, 73/84 claims open (52 high), 109/109 images unlicensed, coordinates unverified.** The former open release-policy decision is **closed**: `apps/web/scripts/release-check.ts` now takes `--gate=mvp|release` (`--gate=mvp` checks only `status: published` works and passes with three READY; `--gate=release`, the default, stays strict) and `deploy-production` picks the final mode with the repository variable **`CONTENT_GATE`** (`release` by default, `mvp` for an MVP launch).
- Owner playbook: `docs/content-work/README.fa.md` (correct order: licences → claims → promote → verify → gate; the checklist; how `CONTENT_GATE` selects the launch gate). Persian operations runbook: `docs/phase-9/DEVOPS.fa.md`.

**Gates:** `selftest:tools` now includes backup + rollback + compose + release-readiness + workflows; `ops:test`, `compose:test`, `release-readiness:test`, `workflows:test` added. `progress` moved to **74% written / 60% verified** (devops 64/24; frontend 87/73, backend 92/82). Still owner-blocked: the hosted deploy (remote + Cloudflare token/account or VPS + domain), the Docker daemon for the real image build, and the whole content/licence line.

Files: `scripts/lib/{backup,rollback}.mjs`, `scripts/{backup,restore,rollback,uptime-check}.mjs`, `scripts/{test-backup,test-rollback,test-compose}.mjs`, `scripts/{release-readiness.py,test-release-readiness.py,test-workflows.py}`, `scripts/lib/uptime.mjs`, `scripts/test-uptime.mjs`, `apps/api/{Dockerfile,entrypoint.sh}`, `compose.prod.yml`, `deploy/nginx/api-proxy.conf`, `.github/workflows/{container-scan,uptime}.yml`, `docs/{DEVOPS.md,MONITORING.fa.md}`, `docs/phase-9/DEVOPS.fa.md`, `docs/content-work/README.fa.md`, `docs/release/READINESS.md`, `package.json`, `.gitignore`, `docs/STATUS.md`, `docs/progress-model.json`, `docs/PROGRESS.md`.

## Update 2026-12-17 (a) — CLS bug hunt on the static export: three real layout-shift sources found and fixed

The phase-6 CLS gate was intermittently failing (`/fa/` and `/fa/works/persepolis/` under `--repeat-each`). Attributing the shifts to their DOM nodes (buffered `layout-shift` entries + `PerformanceObserver`) found three genuine bugs, none of them the "theme" of the earlier 0.039 font-swap note:

- **A route-level `loading.tsx` cannot stream in a static export, but Next still shipped a "static shell".** With `output: 'export'`, `loading.tsx` wrapped each group's page in a `<Suspense>` boundary, so every page's HTML carried the skeleton inline **and** the real content in a hidden `<div hidden id="S:0">` swapped in by an inline `$RC("B:0","S:0")` script at ~39 % of the document. Under a slow/contended parse the skeleton painted first and the swap moved the whole page — a real, user-visible shift (measured **0.152** on `/fa/works/persepolis/`, intermittently). Next's own docs list *Streaming (`loading.js`) → Static export: **No***. Both `loading.tsx` files were removed; the content is now inlined directly (no skeleton, no `$RC`, **~1.8 KB less HTML** per page). `ArchSkeleton` stays in the UI package for the card variants that use it. Recorded in `docs/phase-5/VERIFY.md`.
- **The home showcase placeholder under-reserved its height by ~410 px.** `HomeShowcaseLazy` reserved `clamp(340px, 58vw, 640px)`, but the rendered `.hw` is ~700 px at 375 px and ~1050 px from ~1280 px up (frame + caption + controls). The section grew when the island rendered and pushed everything below it (**CLS ~0.32** at the 1280-px test viewport). The reserve is now `clamp(700px, 100vw, 1050px)`, tracking the measured height at every width.
- **The work-page map placeholder under-reserved by ~500 px.** The compact `LazyHeritageMap` placeholder reserved `clamp(260px, 56vw, 540px)`, but the full-width compact map shows the ≈1:1 antique image (~1037 px at 1121-px content width). The placeholder now uses `aspect-ratio: 1080 / 1088`, which tracks the true height at any width.

Also updated: the stale explore e2e test now targets the shipped `HeritageImageMap` link pins (the dead `ExploreMap` SVG is not rendered; see `docs/design/17-home-identity.md`), and `tests/lazy-islands.test.ts` now asserts the new reserves (plus a compact-map aspect-ratio case).

**Gates after the fixes:** `phase6` **51/51** (CLS on all 46 routes + motion/no-JS/content), `work-and-map` explore test 3/3; `perf:lcp` desktop CLS **0.000–0.001**, `/en/` **0.000**, mobile `/fa/` **0.039** (the accepted Gulzar swap) and mobile persepolis **0.003**; mobile Persian LCP sits at or slightly above the 2.5 s target (~2.45–2.65 s) while English mobile is ~1.8 s (see the README for the measured range); `perf:budget` PASS; JS unit **626** at this step (web 426, ui 138, auth-client 14, shared-utils 13, search 35); `typecheck` and `lint` clean; `static:check` **287/0**; `ds:audit` **209/0**; `links:audit` 169/0; `smoke` 64 pages/392 refs/0; `api:test` **162** (10 skipped).

Files: `apps/web/src/components/{HomeShowcaseLazy,LazyHeritageMap}.tsx`, `apps/web/src/app/[locale]/(dark)/loading.tsx` (deleted), `apps/web/src/app/[locale]/(editorial)/loading.tsx` (deleted), `apps/web/tests/lazy-islands.test.ts`, `apps/web/e2e/work-and-map.spec.ts`, `docs/phase-5/VERIFY.md`, `docs/STATUS.md`.

## Update 2026-12-17 (b) — two more real bugs surfaced by a clean full E2E run

The full e2e suite was re-run against the intended `npx serve` runner (the flaky numbers in the note above came from a python `http.server` that cannot serve the static export's 404 fallback). Two more genuine bugs then showed up — both only under a **warm chunk cache** (Playwright browser contexts share the HTTP cache, so later tests hit islands whose JS is already downloaded):

- **The works search box lost keystrokes while the island swapped in.** `/fa/works/` ships the whole catalogue statically and swaps in the interactive `WorksBrowser` on the first keystroke. The pre-hydration buffer was consumed *and marked hydrated* before React committed the controlled input, and the swap replaces the focused DOM node, so characters typed during that window were dropped — typing `زززززز` left only `زززز`. Fixed by (i) making `readPendingInteractions` non-destructive and reading the value **snapshotted with each keystroke** (the static input is detached by the time the late read runs), (ii) folding the freshest buffer into the island's first render, (iii) restoring focus + caret to the new input in a `useLayoutEffect` (same task as the swap, before the next keystroke), and (iv) clearing the buffer (new `clearPendingInteractions`) only after the swap. `e2e/search.spec.ts` now passes 8× `--repeat-each`.
- **The lazy map island collapsed for a frame.** `LazyHeritageMap`'s `next/dynamic` had a `loading` fallback sized for the **wrong** variant: with the chunk already cached, coming into view made `dynamic` render `null` (or the 540 px box) for one commit — the section shrank ~626 px and snapped back, a deterministic **0.659 CLS** on a warm `/fa/` (and ~0.25/0.10 on the warm work pages). The home placeholder had also reserved only the stage, not the aside list (real height 903 px vs 540 px reserved). Fixed: the placeholder now mirrors the real markup (stage aspect-ratio + an aside sized to the pin rows), and the component is loaded into state and mounted only once its module has actually resolved, so the placeholder is swapped for the finished map in a single commit with no `null`/`loading` in between. Warm-cache CLS is now 0.000–0.003 on `/fa/`, `/en/`, `en/works/persepolis/`, `fa/works/hyrcanian-forests/`.

**Gates after (a)+(b):** full e2e **326 passed / 0 failed / 0 flaky / 36 skipped** (was 1–3 CLS flakes per run); `perf:lcp` desktop CLS 0.000–0.001, mobile `/fa/` **0.039** (Gulzar swap), mobile persepolis 0.003, with mobile Persian LCP at or slightly above the 2.5 s target (~2.45–2.65 s) and English mobile ~1.8 s; unit **627** (web 427, ui 138, auth-client 14, shared-utils 13, search 35); `typecheck`/`lint` clean; `static:check` 287/0; `ds:audit` 209/0; `links:audit` 169/0; `smoke` 64 pages/392 refs/0; `api:test` 162 (10 skipped); `a11y:audit` **504 checks / 0 violations** (168 pages × 3 viewports).

Files: `apps/web/src/lib/works-boot.ts`, `apps/web/src/components/{WorksIsland,WorksBrowser,LazyHeritageMap}.tsx`, `apps/web/tests/{works-boot,lazy-islands}.test.ts`, `docs/STATUS.md`.

## Update 2026-12-17 (c) — full bilingual content and repository preparation

- **Heritage:** all 10 works now have `content/heritage/<slug>/en.draft.md` (English translations of the supplied Persian drafts). Status stays `draft`, `verified: false`, `confidence: unverified`; pages render the English body with the draft note and remain `noindex`.
- **Royal archive:** all 31 kings/empires now have `en.md` bodies promoted from their workshop scaffolds (22 kings + 9 empires); `royal:en --check` reports 31 records and 0 problems; the scaffolds were removed.
- **Tests updated:** the content-loader unit test asserts every work has an English draft body with its draft/unverified status intact; E2E checks assert the English draft body and draft note render and the old "English pending" notice is gone.
- **Repository preparation:** README rewritten (English first, then Persian) with a new cover and 12 section posters in `docs/media/covers/`, regenerated by `scripts/readme-art.mjs` (`npm run readme:art`), and author attribution limited to MFC Atash. `apps/web/AGENTS.md` was removed and ignored.
- **Gates re-run after the changes:** typecheck clean; lint clean; unit **627** (web 427, ui 138, auth-client 14, shared-utils 13, search 35); `content:validate:zod` 10 works / 10 fa / 10 en / 0 errors; `validate-content.py` 0 errors; `royal:en --check` 0 problems; build 169 pre-rendered pages + 404; `static:check` 287/0; `ds:audit` 209/0; `links:audit` 169/0; `smoke` 64 pages / 392 refs / 0; headers 2/0; CSP 8/8; `security.txt` 5/5; `api:test` 162 (10 skipped); `pytest` 152 passed / 10 skipped; E2E **326 passed / 36 skipped / 0 failed**; `a11y:audit` **504 checks / 0 violations**; `perf:budget` PASS (JS max 175.1/176 KB, CSS 51/51 KB). Lab LCP/CLS measured values are reported in the README.
- **Still owner-blocked:** hosted staging/production deployment (Cloudflare/VPS/domain), Docker image build, heritage verification and image licences, fixed-page text/contact email, and the code licence choice.

## Update 2026-12-17 (d) — release polish: MIT licence, onboarding, poster collection and README rebuild

- **Code licence:** MIT — `LICENSE` (Copyright (c) 2026 MFC Atash); `package.json` and `apps/api/pyproject.toml` declare MIT; `NOTICE.md` separates code (MIT), fonts (SIL OFL 1.1) and unverified heritage texts/photos. The code licence choice is resolved; heritage texts and photographs stay separately unverified.
- **Onboarding:** added the root `.env.example` (Docker Compose stacks and shared settings) and `apps/api/.env.example` (local uvicorn / Alembic / seed / tests), alongside the existing `apps/web/.env.example`. The README carries the complete bilingual run guide: prerequisites and `npm run doctor`, environment-file table, web dev/build/test commands, optional API + PostgreSQL steps, optional Docker Compose quickstart with corrected health endpoints, and troubleshooting.
- **Poster collection:** `scripts/readme-posters.mjs` (`npm run readme:posters`) captures 24 real screenshots from the Persian static export (`apps/web/out`) and composes 20 page-pattern posters (pages 19–20 are three-page plates covering 24 routes) plus 12 theme-family posters with custom line ornaments. With the hero cover and 12 section posters from `npm run readme:art`, the collection holds 45 original pieces; `docs/media/covers/review.html` browses it and the README embeds the cover plus all 44 posters with bilingual captions.
- **README:** rebuilt English first, then Persian — table of contents, 16 numbered features, languages/frameworks/tools tables, full-stack architecture (frontend, backend/data, UI/UX/design system, DevOps, monitoring, testing), project structure, run guide, command/gate table, honest content and deployment status, MIT/licence notes and the full gallery.
- **Gates re-run after the changes:** `typecheck` clean; `lint` clean; unit tests exit 0 across all workspaces; `content:validate:zod` 10 works / 10 fa / 10 en / 0 errors; `royal:en --check` 31 records / 0 problems; build OK (169 pre-rendered pages + 404); `static:check` 287/0; `ds:audit` 209/0; `links:audit` 169/0; `smoke` 64 pages / 392 refs / 0; `api:test` 162 tests (10 DB-gated skipped); `compose:test` 9/9; `git diff --check` clean. No application code changed in this round, so the full E2E/a11y/performance figures from update (c) remain the verified baseline.
- **Still owner-blocked:** hosted staging/production deployment (Cloudflare/VPS/domain), Docker image build, heritage verification and image licences, fixed-page text/contact email.

## Update 2026-12-18 — curated "Gate of the Atlas" cover and 15-piece collection

- **Collection redesigned:** `scripts/readme-art.mjs` (`npm run readme:art`) now generates one 2400 × 1350 hero cover and fourteen 1440 × 1920 plates — fifteen original pieces replacing the previous 45-piece gallery. The hero cover frames the real Persian homepage in a golden iwan with eight indexed section thumbnails and atlas statistics. Plates 01–09 frame real screenshots of the Persian static export (`apps/web/out`) with lapis/gold/turquoise framing and bilingual captions; plates 10–12 present the twelve theme families in three plates using each family's palette from `packages/design-tokens/src/theme-families.source.json` and custom line ornaments; plate 13 diagrams the read-only FastAPI/PostGIS contract and file fallback; plate 14 reports the locally measured verification chain (627 unit, 326 E2E, 504 axe checks, 0 violations) and explicitly states that hosted CI is the next gate.
- **Archive, not destruction:** the earlier 20 page-pattern and 12 theme-family posters were moved with `git mv` to `docs/media/covers/archive/legacy-v1/` with their own `README.md`. Their generator is retained as `npm run readme:posters:legacy` (`scripts/readme-posters.mjs`, now writing only into the archive) and is no longer part of the README workflow.
- **Documentation:** README's top cover alt text, command tables, troubleshooting, English and Persian cover-gallery sections now present only the 15-piece set with bilingual captions; `docs/media/covers/README.md` and `docs/media/covers/review.html` were rewritten for the new collection. No content-verification, image-licence, CI or deployment claims changed: the release blockers recorded above remain open.
- **Still owner-blocked:** hosted staging/production deployment (Cloudflare/VPS/domain), Docker image build, heritage verification and image licences, fixed-page text/contact email, and the failing hosted CI checks listed in `docs/release/READINESS.md`.

## Update 2026-12-18 (b) — CI and onboarding blockers fixed

- **CI quick fixes:** regenerated `packages/ui/src/styles/ui.css` (missing `.arch-cap` rule made the sync check fail, skipping build/E2E/Lighthouse); added `psycopg-pool>=3.2` to the API `db`/`dev` extras (`psycopg_pool` is imported by `postgres.py`/`reports.py`, so DB tests and the production image's PostgreSQL mode were broken); uncommented `playwright>=1.40` in `requirements.txt` (Python SVG verification in `phase0-checks` and `design:check` failed without it; `verify.py` now falls back to bundled Chromium when system Chrome is absent); updated `aquasecurity/trivy-action` from the nonexistent `0.28.0` to `v0.36.0`.
- **Cursor contract:** `pagination.py` now emits/accepts versioned `v1:<offset>` tokens (0..1,000,000) and `api/openapi.yaml` constrains `cursor` with `pattern: '^v1:(0|[1-9][0-9]{0,5}|1000000)$'`, so Schemathesis `ST202` no longer sees schema-valid requests rejected with 422. Malformed/future-version/out-of-range tokens remain 422 `validation_error`; tests cover the contract pattern and bounds.
- **Onboarding on Windows:** `scripts/doctor.mjs` no longer runs Python checks through a shell with unescaped args (fixes the false "Python packages missing" result and the Node `DEP0190` warning), and resolves `python`/`python3`/`py` once; `scripts/release-readiness.py` reconfigures stdout/stderr to UTF-8 so `--json` works on non-UTF-8 consoles. Every `npm run` Python command now goes through `scripts/py.mjs` (honours `PERSIANA_PYTHON`, otherwise picks `python`/`py`/`python3` for the platform) instead of hardcoded `python3`; `scripts/check-env.mjs` uses the same Python resolution and launches the Windows `npm.cmd` shim through `cmd.exe`; `phase0-checks` installs Playwright Chromium before `svg:verify`. README prerequisite tables (English/Persian) and `requirements.txt` now document Python Playwright.
- **Not changed:** content, image licences, coordinates, contact/domain, deployment, and the `next-mdx-remote` advisory / Dependabot PR triage remain open. Hosted CI is re-verified only when the push workflow runs.

## Update 2026-12-18 (c) — responsive-media, font, CSS and service-worker pass

- **Images:** story posters now get AVIF/WebP/JPEG renditions (720 px step added) and use `Picture` across story cards, the library/history, episode lists, detail mini-thumbs/related/series, series hero and `VideoPlayer`; `CarpetIndex` and works carpet covers are real responsive `<picture>` elements; the filterable explore map is eager/high priority and gallery thumbs carry truthful `sizes` with only the first tile prioritised; mega-menu work thumbnails render only while the menu is open. `images.mjs` now supports `avifQuality`/`avifMaxBytesPerWidth` with an `.encoder.json` marker so config changes re-encode stale renditions; the antique map uses q32 (960 px 176.1 → 69.1 KB) and royal artwork q38 with a 74 bytes/px adaptive cap (Cyrus cover 115.9 → 52.5 KB; Sasanian gallery-1 151.1 → 68.7 KB; Malik-Shah I cover / Seljuk gallery-2 136.6 → 65.2 KB).
- **Fonts/CSS/SW:** `build-fonts.py` scopes Amiri/Lateef to Arabic-script unicode ranges, emits woff2-only sources, keeps Gulzar `font-display: optional` (owner-approved) and generates `nastaliq.css`; regenerated fonts synced. The home-only `.hw-*` CSS (~390 rules) moved to `components/home-showcase.css`; service worker v6 (network-first navigations with navigation preload and offline fallback, cache-first `/_next/static/`, SWR fonts/media, old-cache cleanup).
- **Verified 2026-12-18:** typecheck 0; tests 627 JS passed (web 427, ui 138, api-client 14, shared-utils 13, search 35); `static:check` 288/0; `design:gate:v2` 45/45; build 171 pages; `perf:budget` PASS on 17 sampled pages; desktop LCP sample 20 routes all PASS (76–1080 ms, CLS ≤ 0.001); mobile Slow-4G sample 20 routes all PASS (1036–2436 ms single runs) with 3-run medians `/fa/` 1612, `/fa/works/persepolis/` 2388, `/en/works/persepolis/` 2444, `/fa/explore/` 2296, `/fa/kings/cyrus-the-great/` 1888, `/fa/empires/sasanian/` 2280, `/fa/kings/malik-shah-i/` 2240 ms; all 31 Persian royal detail pages PASS single-run mobile LCP (1260–2320 ms); mobile CLS 0.000–0.005.
- **Still owner-blocked / not re-run here:** hosted CI (Trivy HIGH/CRITICAL and `next-mdx-remote` advisory), content/licence verification (0/10 READY, 73/84 claims, 109/109 images unverified), GitHub profile pinning, FFmpeg story-video transcode, Docker/Cloudflare/domain/contact env, hosted staging/prod/monitoring/backups; dropping Lateef 500/600 faces remains an explicit owner decision.

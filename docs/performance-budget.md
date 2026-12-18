# Performance budget (recalibrated 2026-12-15)

Targets: Lighthouse Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 95 · Best Practices ≥ 95 · LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1

| Item | Long-term target | Regression ratchet (`perf-budget.json`) |
|---|---|---|
| Initial JS per page (gzip) | ≈ 150–170 KB | ≤ 176 KB |
| Initial CSS per page (gzip) | ≤ 45 KB | ≤ 51 KB |
| HTML per page (gzip) | ≤ 60 KB | ≤ 60 KB |
| Preloaded font | ≤ 175 KB | ≤ 175 KB |
| Preloaded image (brand mark, 2× of its `sizes`) | ≤ 40 KB | ≤ 40 KB |
| Hero image, mobile | ≈ 150 KB (AVIF/WebP) | ≤ 150 KB |
| Hero video, desktop | a few MB, lazy, poster mandatory | — |
| Fonts | subset fa+latin, font-display: swap, preload main font only | — |
| Heavy libs on Home | none without justification | — |

The bytes gate (`npm run perf:budget`, CI build job) enforces the **ratchet**: budgets sit above the
measured export so any regression fails while the long-term target is approached incrementally. Measured
2026-12-15 (13 pages, fa/en, incl. timeline/dynasties/compare/kings/empires): JS ≤ 174.9 KB, CSS ≤ 49.9 KB (49.0 typical), HTML ≤ 45 KB, hero 7.3 KB, preloaded image 12.2 KB.
The typed API client and its zod schemas were moved off the initial bundle (dynamic import in
`apps/web/src/lib/data/source.ts`) — about 32 KB gzip shaved off the default static build.
A2 (2026-12-14): `apps/web/scripts/perf-budget.mjs` now measures first-render transfer weight, so
`<script nomodule>` legacy polyfills (~38 KB gzip) are reported separately and excluded — no supported
browser (Chrome/Edge/Firefox 111+, Safari 16.4+) requests them. App-side, the `@persiana/ui` barrel no
longer leaks unused components into every page: consumers import per-component subpaths
(`@persiana/ui/components/*`), removing ~8 KB gzip of unused UI from the `/fa/` and `/fa/kings/` bundles.
A2b (2026-12-15): on-demand and below-the-fold UI is now code-split with `next/dynamic` (client
boundaries, `ssr: false`), so it is fetched after hydration instead of shipping in first-render JS:
- the **monitoring client** (`src/lib/monitoring/client.ts`) — the instrumentation shim only imports it
  when `NEXT_PUBLIC_VITALS_ENDPOINT` is set at build time, and the error boundaries import the reporter
  on demand; on the default build the whole module is a chunk the browser never requests (~4 KB off every page, no network change);
- the **search dialog** (`@persiana/ui` `SearchDialog`) — mounted only after the button opens it;
- the **lightbox** (`@persiana/ui` `Lightbox`) — mounted only after a thumbnail click (home + gallery);
- the home page **showcase** and **antique map** islands (`HomeShowcaseLazy`, `LazyHeritageMap`) and the
  work-detail map — loaded after hydration with a height-reserving placeholder.
Net effect: `/fa/` 184.2 → 172.8 KB, the shared floor 173.4 → 171.7 KB, the worst measured page
(`/fa/works/`) 184.2 → 177.0 KB. The framework floor (React DOM + the app-router client runtime) is
~137 KB of the total.
A2b+ / works-listing island (2026-12-15, ADR-0021): the last app-side weight was the `/works/` listing
(search + filters + sort + saved searches + pagination), an eager client component whose ~14 KB raw chunk
shipped on first render even for a plain browse. The page is now a **server-rendered catalogue** (the
toolbar in its default state and every card in the HTML) wrapped by a client shell that loads the
interactive island with a bare runtime `import()` on the first toolbar interaction (or at once when the URL
already has a query). The island chunk is **not referenced by the page HTML** (no `<script src>`, no
preload), so a reader who only browses downloads none of it. Measured: `/fa/works/` **177.0 → 172.6 KB gz** —
the page is now at/below the site floor. JS ratchet tightened **185 → 180 KB**.
LCP pass (2026-12-15): `perf-budget` now also counts the **preloaded image** — React hoists the first
server-rendered `<img>` (the brand mark) into `<link rel="preload" as="image">`, and at 880 px / 89 KB it
had slipped past the report while sitting on the LCP critical path. `scripts/build-brand-mark.mjs` now
emits 240/480 px WebP renditions (12.2 / 34.1 KB) and `BrandMark` uses a `srcSet`/`sizes` pair so the header
fetches the 240 px file (~12 KB at 1×/2×) instead of 89 KB; a per-use `sizes` keeps the design-page 192 px
stage sharp. The new `image_preload_kb` ratchet is 40 KB. `npm run perf:lcp`
(`apps/web/scripts/measure-lcp.mjs`) is the companion instrument: a Playwright run of the static export
under Lighthouse-mobile (Slow-4G, 4× CPU) and desktop conditions that prints the LCP element, the
resources still in flight at paint, and the per-`<img>` chosen rendition; it serves gzip/brotli like the host.
TBT pass (2026-12-15): the homepage's Total Blocking Time was 629 ms (budget 200 ms) and is now **0–64 ms**.
Two causes, both found with a new trace tool and both fixed: (1) the below-the-fold islands (`HomeShowcase`,
`LazyHeritageMap`) mounted at hydration under `next/dynamic`; a shared `useInView` hook now warms the chunk
but renders each island only near the viewport, behind a reserved-height placeholder; (2) `.brand-mark-rays`
spun a `repeating-conic-gradient` under a radial mask, which Blink re-rastered on the main thread every
frame (a single ~500 ms task) — the rotation is dropped and the mark is static at rest. `npm run perf:profile`
(`apps/web/scripts/profile-main-thread.mjs`) is the companion instrument: a CDP `Tracing` capture of the
static export that reports main-thread busy time, the longest tasks and their inner events, the hottest JS
call sites, and a TBT proxy, with `--mutate`/`--nofonts`/`--animations`/`--save` for bisecting a cause.
Image pass (2026-12-15): the heritage ladder gained **1080 and 1280px** steps (`[240, 480, 960, 1080, 1280,
1600]`); 1080 is a Pixel 7 at DPR 2.625 and 1280 a 1366 desktop showcase. Two `sizes` claims were false and are
now truthful — the works hero is `calc(100vw - 32px)` (it sits inside the gutter) and the showcase is
`(min-width: 1200px) 1104px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 32px)`. The works hero now
selects the **1080 AVIF (62 KB)** instead of 1600 (84 KB); the showcase preloader fetches **only the next
frame, AVIF-first, at the real slot** (it used to pull the next *and previous* at 1200px in WebP: a 347 KB night
panorama and a 270 KB miniature); and the slide thumbnails use the **240px** heritage step or the dedicated
**320px** editorial thumb instead of a 480px JPEG (30 candidates **1.5 MB → 497 KB**; a phone requests 10
files / 150 KB, desktop 22 / 325 KB). The real LCP win was not an image size: the secondary works hero — the
mobile LCP element — was `loading="lazy"`; it is now `priority`. Mobile `/fa/works/persepolis/` **3508 → 2248–2408
ms**, `/fa/` **2252 → 1560 ms**, `/en/` **1528 → 1688 ms** (all PASS; the homepage movement also includes the
homepage TBT/island pass above, so it is not attributable to images alone), desktop detail 208–300 ms. The bytes
budget is unmoved: `/fa/` JS **173.2/180 KB**, CSS **63.2/65 KB**, preloaded image **12.2/40 KB**.
CSS/JS diet pass (2026-12-15): `stories.css` (10.7 KB gz, the `.st-*` sheet) was imported by the whole
(dark) layout, so home/listings/explore/timeline/compare/kings/empires listing pages downloaded it without
rendering a single `.st-*` class. It now lives in a `stories` segment layout (plus a page-level import on the
legacy `/video/` stub, which renders `.st-library-page`): every sampled page drops **63.2 → 52.3 KB CSS**,
while `/stories/*` and `/video/` still load the chunk (63.0 KB total there, legitimately). Royal detail
pages now load the Lightbox on click (`RoyalGallery`, dynamic — the same pattern as `GalleryGrid`):
`/fa/kings/cyrus-the-great/` JS **176.1 → 175.0 KB**. Two verifiably dead app rules were removed
(`.ds-magnetic`/`.ds-ripple` in `globals.css`, `.st-topbar`/`.st-badge` in `stories.css` — no TSX, HTML or
chunk anywhere references them; `.journal-*` only *looked* dead in the audit because the journal is empty
today, and stays). Ratchets tightened: **CSS 65 → 54 KB, JS 180 → 178 KB** (max sampled now JS 176.5 on
works detail, CSS 52.3).
Honest residual: the 52.3 KB CSS baseline is dominated by the design-system sheets imported by both layouts
(`haft-eghlim.css` 122 KB raw + `globals.css` 119 KB raw). A class-presence audit over all built HTML/JS
flags ~34 KB raw of `haft-eghlim` rules (cinema/film/tazhib/sangab/gelim families) and ~6 KB in
`components.css` (`ui-card`, `ui-pullquote`, `ui-cite`, accordion…) for components the app never renders —
but those sheets are the `@persiana/ui` package contract (and pullquote/cite/accordion are reserved for the
upcoming MDX content), so they are **not deleted**; the structural fix is per-component CSS sheets imported
by their components, tracked as the next CSS step toward the 45 KB target. JS floor likewise: framework
119 KB (React DOM 70.2 + router 44.5 + Turbopack runtime 4.3) + `intl-messageformat` 12.3 + navigation/
favorites/shared app code; home at 173.7 KB needs a header/providers restructure to reach 170, not another
island deferral.
Font pass (2026-12-15): Amiri and Gulzar are now subset by `build-fonts.py` to the codepoints the site
actually uses (202 across built HTML + `messages/*.json` + `content/heritage/**` + `apps/web/src`), instead
of the wide Persian/Arabic blocks. Measured downloads (Playwright, mobile viewport): `/fa/works/persepolis/`
**553 → 408 KB** of fonts, `/fa/` **379 → 233 KB**; woff2 files Amiri-Regular/Bold **103/104 → 50/51 KB**,
Gulzar **171 → 132 KB**; fa preloaded font **170.7 → 131.4 KB** (`perf:budget` fonts column). No visual
change for existing content — verified by screenshots of the fa home and works pages (nastaliq hero, Amiri
body and Lateef UI text all render identically, no missing-glyph fallbacks) — and mobile LCP still passes
(works detail 2252 ms, home 1524 ms by `perf:lcp`). Lateef is untouched (Reserved Font Names forbid
subset; only container conversion): its Medium/SemiBold faces (~175 KB on works/kings detail) remain as an
explicit owner typography decision, quantified in `docs/phase-7/LCP-REPORT.md`. Operational note recorded
in `packages/fonts/README.md`: re-run `fonts:build` + `fonts:sync` after promoting new content or adding
pages/messages, or new glyphs fall back to system fonts.
Per-component CSS extraction (2026-12-15): the unused-component families flagged by the diet audit were
*extracted, not deleted* — `he-sangab` (SangabNewsletter), `he-archcard` (ArchCard), `he-gelim`
(GelimChips), `he-hotspot`/`he-slideshow`/`he-negargar` (MediaClient), `he-chahar` (ChaharBaghGrid),
`he-opener` (IwanFrame), `he-badgir` (BadgirProgress), `he-term`/`he-kashi` (KashiTooltip) out of
`haft-eghlim.css`, plus `ui-tip` (Tooltip) out of `components.css`, now live in
`packages/ui/src/styles/parts/<component>.css` side-effect-imported by their components (13,597 B raw
moved; mixed-selector rules stay in the monoliths). Truly orphaned families with no owner anywhere in
`apps/` or `packages/ui` (`he-cinema`, `he-film`, `cards-featured`, `ui-terms`, `arch-cap`; 7,620 B raw)
were deleted. Sampled CSS **52.3 → 49.7 KB** on every page; CSS ratchet tightened **54 → 51 KB**.
Verified safe: desktop screenshots of works/kings pages are pixel-identical before/after; home/stories/lab
differences are autoplay/ken-burns animation phases only (layout identical); ui tests 134/134 pass with the
new side-effect imports (plus `src/css.d.ts` for the package typecheck). Remaining gap to 45 KB is the
used-component families (Tazhib/Identity/Editorial/MediaExperience…) whose sheets legitimately ship with
their components — extracting those is the same mechanism, file by file, as the library grows into them.
Per-component CSS round 2 (2026-12-15): the used-component families were extracted with the same
byte-exact mechanism — `he-footer`/`he-bottomnav`/`he-dcrumb`/`he-header` → `identity.css` (Identity),
`ui-card` → `ui-card.css` (Card + Skeleton + ArchCard, the three renderers of those classes), `ui-skel`
(+ its keyframes) → `ui-skel.css` (Skeleton), `ui-tablist`/`ui-tabpanel` → `ui-tabs.css` (Tabs) — 5,866 B
raw moved. Measured: typical sampled page **49.7 → 49.0 KB**, works list/detail **49.7 → 49.9 KB** (they
consume card/identity styles, and separate part chunks compress slightly worse than monolith-embedded
rules); ratchet stays **51 KB** (max headroom 1.1 KB). Screenshot pixel-diff vs pre-extraction build:
works/kings/stories/lab desktop identical, remaining deltas are autoplay/ken-burns phases only.
**Tazhib and Editorial extractions were built, measured, and reverted:** shipping `tazhib.css` +
`editorial.css` as separate chunks made works detail *heavier* (49.7 → 50.9 KB — fragmentation overhead
on the heaviest consumer outweighs the monolith shrink), so `he-tazhib`/`he-qanat`/`he-minaret`/`he-mihrab`/
`he-mirror` and `ui-acc`/`ui-pullquote`/`ui-cite` stay in the global sheets until their consumers spread
beyond works detail. (First extraction attempt also produced a mid-comment span in the parser; fixed with
comment/string-aware scanning + postcss validation of every emitted file — all parts parse clean.)
Header JS diet (2026-12-15): `experimental.turbopackChunking.minChunkSize` raised 50000 → 200000 (raw bytes)
merges the small app chunks Turbopack left separate — every sampled page drops ~0.9 KB gz and the worst
page (works detail) 176.5 → 175.6 KB before panel splits. `priorityRoutes` and `maxChunkCountPerGroup`
were measured and had **no effect**, so they are not kept. The two click-only header panels are now lazy:
`ReadingComfort`’s settings panel (`next/dynamic`, `ssr: false`, new `ReadingComfortPanel.tsx`) and
`ThemeSwitcher`’s popover (`React.lazy`, new `ThemeSwitcherPanel.tsx` in `@persiana/ui`; its two tests now
`await findByRole`). Combined measured result: home **173.7 → 172.1 KB**, worst sampled page **176.5 → 174.9
KB**; JS ratchet tightened **178 → 176 KB**. Rejected on measurement: lazy `FavoritesNavLink` (twice) —
home gains only ~0.5–0.9 KB while pages that also render `FavoriteButton` duplicate the favorites module
across the static/dynamic boundary (**works detail +1.2…1.6 KB**), so it was reverted both times; the
counter box is already shift-proof (`.ui-fav-count` min-width), the blocker is bundler duplication, not
layout. Honest residual to the 170 KB long-term line: framework 119 KB (React DOM 70.2 + router 44.5 +
Turbopack runtime 4.3) + `intl-messageformat` 12.3 KB + router-error runtime 10.3 KB + a duplicated
5-module Link subset (3.2 KB) that Turbopack keeps in separate layout/page chunk copies despite every
chunking knob measured — reaching ≤170 on home needs that dedupe (or a framework upgrade), not more
islands. CLS/LCP verified unchanged (mobile home CLS 0.039 accepted baseline, desktop 0.000; LCP PASS).

Responsive-media, font, CSS and caching pass (2026-12-18): story posters are now AVIF/WebP/JPEG with a 720 px
step and drive `Picture` across cards, series/library/history, episode lists, detail mini-thumbs and the video
player; `CarpetIndex` and the works carpet covers are real responsive `<picture>` elements instead of CSS
background JPEGs; the explore map preloads its AVIF first; mega-menu work thumbnails render only while the menu
is open; the ~390 `.hw-*` home rules moved into a home-only `home-showcase.css`; `build-fonts.py` scopes
Amiri/Lateef to Arabic-script ranges, emits woff2-only sources when brotli is available and keeps Gulzar
`font-display: optional` (owner-approved), dropping mobile CLS from 0.039 to 0.000–0.001; the service worker
is at v6 (network-first navigations with navigation preload, cache-first `/_next/static/`, SWR fonts/media,
old cache cleanup). `images.mjs` accepts `avifQuality`/`avifMaxBytesPerWidth` and records the config in
`.encoder.json` so changes re-encode stale renditions: the antique map uses q32 (960 px 176.1 → 69.1 KB) and
royal artwork q38 with a 74 bytes/px adaptive cap (Cyrus cover 960 px 115.9 → 52.5 KB; Sasanian gallery-1
151.1 → 68.7 KB; Malik-Shah I cover / Seljuk gallery-2 136.6 → 65.2 KB). Final `perf:budget` (17 pages):
JS 170.7–175.2/176 KB, CSS 46.2–47/51 KB, HTML 18.6–45.1/60 KB, preloaded font 88.6–131.8/175 KB, preloaded
image 12.2/40 KB, PASS. Final mobile lab LCP (single runs on the 20-route sample; 3-run medians on the key
routes): 20-route sample all PASS 1036–2436 ms; key 3-run medians `/fa/` 1612, `/fa/works/persepolis/` 2388, `/en/works/persepolis/` 2444,
`/fa/explore/` 2296, `/fa/kings/cyrus-the-great/` 1888, `/fa/empires/sasanian/` 2280,
`/fa/kings/malik-shah-i/` 2240 ms; all 31 Persian royal detail pages PASS single-run 1260–2320 ms; desktop
20-route sample PASS 76–1080 ms, CLS ≤ 0.001. Lateef 500/600 faces remain the explicit owner typography decision.

Protocol: Lighthouse CI = mean of 3 runs in Docker with fixed throttling; soft threshold in PR (warn < 85),
hard threshold on main/staging. History is stored; the trend goes into the Case Study.

# LCP & TBT report (measured 2026-12-15)

This closes the "LCP < 2.5 s" item of phase 7/8.9 with real numbers from **three** instruments, and states
plainly what is met, what is not, and what the remaining cost is. Nothing here is projected from bytes.

It also records the **Total Blocking Time** pass that followed: it was not LCP that failed the homepage gate
but TBT, and both of its causes are now named and removed (see [TBT](#tbt--the-homepage-brought-to-zero)).
A final **image pass** then closed the two remaining image items and the works-detail mobile FAIL; the LCP
element there had simply been `loading="lazy"` (see [the image pass](#image-pass--the-lcp-element-was-lazy)).

## Instruments

1. **Lighthouse CI (the gate)** — `.github/workflows/ci.yml` runs `@lhci/cli` against `apps/web/out` with
   `preset: desktop` (`lighthouserc.main.json`: LCP ≤ 2500 ms, CLS ≤ 0.1, TBT ≤ 200 ms, perf ≥ 0.9).
   This report adds a local single-run sample of the same preset (2 pages, 1 run — indicative, not the
   CI mean-of-3).
2. **`npm run perf:lcp`** (`apps/web/scripts/measure-lcp.mjs`) — a Playwright run of the static export that
   reproduces Lighthouse's **mobile** conditions (Pixel 7 viewport, DPR 2.625, Slow-4G 1.6 Mbps / 150 ms RTT,
   4× CPU) and desktop, and prints the LCP element, the resources still in flight at paint, the per-`<img>`
   chosen rendition, and FCP/CLS/TTFB. It serves the export **gzip/brotli-compressed like the host**, so the
   bandwidth-limited numbers are honest (an uncompressed dev server overstates CSS/JS ~3–4×).
3. **`npm run perf:profile`** (`apps/web/scripts/profile-main-thread.mjs`) — a Chrome CDP `Tracing` capture of
   the static export that attributes main-thread time: busy time, the longest tasks with their inner events,
   the hottest JS call sites, and a TBT proxy. It is the tool that named the TBT causes below; Lighthouse
   remains the scored gate.

## Desktop Lighthouse (the gate)

| Page | Perf | **LCP** | TBT | CLS |
|---|---|---|---|---|
| `/fa/` (before this pass) | 69 | **1454 ms ✅** | 629 ms ❌ | 0.000 |
| `/fa/` (after) | 95–97 | **1234–1376 ms ✅** | **0–64 ms ✅** | 0.000 |
| `/fa/works/persepolis/` | 94–96 | **1234–1455 ms ✅** | 0 ms ✅ | 0.000 |

**LCP and TBT both pass on desktop on the sampled pages.** When the LCP pass closed, the homepage still
failed the gate on **TBT**, not LCP: a single ~850 ms main-thread long task at ~263 ms, dominated by
`styleLayout`/`paint` (script evaluation only ~133 ms). So the phase-7 "open half" was mis-attributed to LCP
— the real remaining homepage cost was **main-thread rendering**. The numbers above are a local single-run
sample (the after row is the median of 3 runs each on `/fa/` and `/en/`); the CI mean-of-3 still runs only
with a remote.

## Mobile lab (`npm run perf:lcp`) — both pages now pass

| Page | Previously reported | After | CLS | LCP element (after) | In flight at LCP (after) |
|---|---|---|---|---|---|
| `/fa/` | 2252 ms ✅ | **1560 ms ✅** | 0.039 | hero panorama AVIF 480w (29 KB) | Gulzar 171 KB, boot JS 67 KB |
| `/en/` | 1528 ms ✅ | **1688 ms ✅** | 0.000 | hero panorama AVIF 480w | boot JS 67 KB |
| `/fa/works/persepolis/` | **3508 ms ❌** | **2248–2408 ms ✅** | 0.003 | sunset-colonnade AVIF **1080w** (62 KB) | Gulzar 171 KB |
| `/en/works/persepolis/` | — | **2304 ms ✅** | 0.000 | sunset-colonnade AVIF 1080w | Gulzar 171 KB |
| desktop `/fa/` | 368 ms ✅ | **1080–1088 ms ✅** | 0.000 | hero panorama | — |
| desktop `/fa/works/persepolis/` | 184 ms ✅ | **208–300 ms ✅** | 0.000 | dramatic-sky AVIF 960w | — |

(The desktop profile is deliberately **unthrottled**, so its absolute number varies run to run between ~200
and ~1100 ms depending on machine load; every sampled run is far inside the 2.5 s budget. The mobile numbers
are the throttled, comparable ones.)

The mobile homepage and the works detail page both **pass** now. The works fix was not typography: the
**LCP element itself was lazy** (see [the image pass](#image-pass--the-lcp-element-was-lazy)), so the earlier
"font-bound" reading described the payload, not what delayed the paint.

Honest reading of the "before" numbers: earlier this instrument served **uncompressed** text assets, which
reported `/fa/` mobile at 5.5 s. With host-like compression the same build measures 2.25 s. The *site*
change that moved real bytes is the brand mark (below); the compression fixed the *measurement*, not the site.

### Homepage mobile CLS — attributed; decision: accepted (0.039)

`perf:lcp` now prints the largest layout-shift sources (element, text, previous→current `y`) next to the
score, which turned the 0.039 into one named box instead of a number:

- `/fa/` mobile, ~3198 ms: `.he-hero-triptych` y 494→450 and `.cta` y 482→438 (both −44 px), CLS **0.0388**.
  `/en/` has no nastaliq and measures **0.000**. The timestamp matches the Gulzar swap (171 KB finishes
  ~2965 ms on Slow-4G).
- The mechanism is a **re-wrap, not a metric change**: the hero `.lead` occupies **2 lines / 88 px** in the
  fallback face and **1 line / 44 px** once Gulzar lands, so everything below it moves up 44 px. The H1 is
  stable (137 px in both faces).
- Gulzar is the only `swap` face in `fonts.css` (Amiri/Lateef are `optional`), and a metric-matched fallback
  is not viable: the fallback's single-line width is **569 px** against Gulzar's **380 px** (1.50×; a ~33 %
  shrink would be needed to fit the 380 px column).

Two fixes were scoped, each trading something the owner has to choose: **(a)** reserve two lines of height
for the mobile-fa `.lead` (nastaliq always shown, ~44 px extra whitespace), or **(b)** flip Gulzar
`font-display` to `optional` (no shift, but a cold slow load may show the fallback face). **Decision (owner,
2026-12-15): accept 0.039** — it is inside the "good" CLS band (< 0.1), the desktop gate is 0.000, and
neither trade-off was wanted now. Re-open from this section if the mobile budget ever tightens to zero shift.

## Image pass — the LCP element was lazy

The LCP report above left two image items "for the next pass": the showcase pulling 1600/1080 files for
below-the-fold slots, and the works hero picking 1600w on phones. Both are now fixed, and chasing the second
one found the real reason the works page failed mobile LCP.

- **The ladder gained 1080 and 1280.** `WIDTHS` is `[240, 480, 960, 1080, 1280, 1600]`
  (`scripts/lib/images.mjs`). 1080 is a phone at DPR 2.625 (380 px content → 997 device px); 1280 is a 1366
  desktop showcase (1104 px content). Before, both jumped 960 → 1600. The new files are build artefacts in the
  git-ignored `public/media`, so the repository does not grow.
- **The works hero claimed a viewport it did not have.** Its mobile `sizes` was `100vw`; the frame sits inside
  the page gutter, so it is `calc(100vw - 32px)`. With the corrected claim and the 1080 step, a Pixel 7
  fetches `persepolis-12-sunset-colonnade-1080.avif` (**62.1 KB**) instead of the 1600 file (84 KB). The
  Showcase `sizes` was corrected the same way: `(min-width: 1200px) 1104px, (min-width: 768px)
  calc(100vw - 64px), calc(100vw - 32px)`.
- **But the LCP element was `loading="lazy"`.** The sunset-colonnade frame is the **secondary** hero image, and
  only the primary carried `priority`; on the stacked mobile layout the secondary is the largest painted
  element. Marking it `priority` (eager, high) is what moved the page from **3508 ms ❌ to 2248–2408 ms ✅**.
  The fonts (~450 KB) still download and still finish after paint, but they no longer decide LCP. That makes
  the font item below a **payload/typography decision**, not an LCP blocker.
- **The showcase preloader fetched two full frames per step.** It requested the **next and previous** slide at a
  hard-coded 1200 px slot in WebP, which on the homepage pulled the night panorama (**347 KB**) and the
  miniature-garden frame (**270 KB**) for below-the-fold slides. It now preloads **only the next frame**,
  **AVIF first** (the same order as the `<picture>`), at the **real slot width**, and skips outright on
  `save-data` or `2g`. A failed preload can only fall back to the 240/320 px thumb, never a full-size JPEG.
- **The slide-rail thumbnail was a 480 px JPEG.** Thirty candidates at 480 weighed **1.5 MB** in total. Heritage
  slides now name the pipeline's **240** step and editorial slides their dedicated **320** thumb; the full set
  is **497 KB**, and an actual phone visit requests 10 files / **150 KB** (desktop 22 / 325 KB). No `-480.jpg`
  showcase request remains in either profile.

Measured after the pass (mobile lab, 3–5 runs): `/fa/` **1560 ms**, `/en/` **1688 ms**,
`/fa/works/persepolis/` **2248–2408 ms** (5-run median **2248**), `/en/works/persepolis/` **2304 ms** — all PASS; desktop stays
208–300 ms on the detail page. `perf:budget` is unchanged where it matters: `/fa/` JS **173.2/180 KB**, CSS
**63.2/65 KB**, preloaded image **12.2/40 KB**.

Guards: `tests/showcase-preload.test.ts` (4) pins the next-frame wrap, the empty/single-reel cases, the
connection opt-outs and the exact `SHOWCASE_SIZES`; `tests/showcase-thumbs.test.ts` pins the 240/320 thumbs;
`tests/stories.test.ts` accepts the `-thumb` suffix.

## TBT — the homepage brought to zero

The homepage gate failed on TBT (629 ms > 200 ms). A new trace tool — **`npm run perf:profile`**
(`apps/web/scripts/profile-main-thread.mjs`) — captures a Chrome CDP `Tracing` of the static export and
reports main-thread busy time, the longest tasks and their inner events, the hottest JS call sites and a TBT
proxy (top-level tasks > 50 ms after FCP). Lighthouse's "944 ms Unattributable" long task resolved into two
named causes:

1. **The below-the-fold islands mounted at hydration.** `next/dynamic` with `ssr: false` keeps the chunk out
   of first-render JS, but it still *renders* the component the moment the host hydrates. So `HomeShowcase`
   and `LazyHeritageMap` (both ~1070 px down) ran their React render, DOM insertion and first layout inside
   the load window: the bundle's hottest JS call was the **React scheduler work loop** (~420 ms task).
   Fix: a shared **`useInView`** hook (`src/components/use-in-view.ts`, `rootMargin: 120px 0px`) warms the
   chunk eagerly (`import()` on mount) but renders each island only once it nears the viewport, behind a
   reserved-height placeholder (`clamp(340px, 58vw, 640px)` showcase, `clamp(260px, 56vw, 540px)` map) so
   CLS stays 0.000. The margin is deliberately small: the showcase top is only ~167 px below a 900 px-tall
   desktop viewport, so a generous margin would fire during load and undo the win.
2. **`.brand-mark-rays` re-rastered its gradient every frame.** The brand sunburst carried
   `animation: brand-rays-spin 90s linear infinite` — a ~4°/s rotation, imperceptible, but Blink cannot
   composite a rotating `repeating-conic-gradient` behind a radial mask, so it repainted the 50-stop gradient
   on the main thread each frame: a single **~500 ms task**, the largest contributor. `will-change: transform`,
   `contain: paint` and dropping the mask all failed to let it composite (all measured by injecting CSS with
   `--mutate`), so the rotation is removed (`packages/ui/src/styles/haft-eghlim.css`); the mark is unchanged at
   rest. Masked/`steps()` variants of the same cost were ruled out too.

Measured on `/fa/`: Lighthouse TBT **568 → 0–64 ms**, perf **69 → 95–97**, LCP 1234–1376 ms, CLS 0.000; the
raw trace shows main-thread busy **2003 → 862 ms**, longest task **500 → 231 ms**, hottest JS call
**423 → 254 ms**. The remaining longest task is window init (~230 ms), which is not deferrable.

**Evaluated and kept:** the H1 `sv-gold` shimmer animates `background-position-x` (also non-composited), but
it costs ~1 ms/frame and never forms a long task, so it does not move TBT. Recorded rather than silently
changed. A node-env test (`tests/lazy-islands.test.ts`) guards that the static HTML holds only the placeholders.

## What the LCP pass changed

- **Brand mark right-sized (every page).** The winged Faravahar is drawn at most 192 px (design page),
  96–150 px elsewhere, but shipped as an 880 px / **89 KB** WebP — and React hoists the first server-rendered
  `<img>` into `<link rel="preload" as="image">`, so those 89 KB sat on the LCP critical path.
  `scripts/build-brand-mark.mjs` emits 240 px (12.2 KB) and 480 px (34.1 KB) renditions; `BrandMark` uses
  `srcSet`/`sizes` so the header now fetches the **240 px / 12.2 KB** file (`sizes="(min-width: 1024px)
  112px, 78px"`), and the design page passes `sizes="192px"` for its stage. Measured: preloaded image
  **89 → 12.2 KB** on every page (−77 KB; the browser picks by DPR, verified via the new `imgs` probe and
  the `perf-budget` preload reader).
- **The preloaded image is now budgeted.** `perf-budget.mjs` parses `rel="preload" as="image"` (including
  React's `imageSrcSet`/`imageSizes` form, resolved at 2× the declared `sizes`) and `perf-budget.json` adds
  `image_preload_kb: 40`. Before, this file was invisible to the report — the reason the 89 KB logo slipped.
- **The measurement instrument** (`perf:lcp`) is committed as a first-class tool so LCP can be reproduced
  locally and in CI, not just asserted.

## Remaining cost (not fixed here — quantified for the next work order)

1. **Fonts: Amiri/Gulzar now inventory-subset; Lateef weights remain the owner decision.** Measured before
   the font pass, the fa works detail page downloaded **553 KB** of text faces (Gulzar 171 + Amiri 104+104 +
   Lateef-Medium 88 + Lateef-SemiBold 87). `build-fonts.py` now subsets Amiri and Gulzar to the codepoints
   the site actually uses (202 in the built HTML + messages + content + src; Lateef untouched — Reserved
   Font Name), with **no visual change** for existing content: `/fa/works/persepolis/` **553 → 408 KB**,
   `/fa/` **379 → 233 KB**, fa font preload **170.7 → 131.4 KB**; screenshots confirm identical rendering
   and mobile LCP still passes (works 2252 ms, home 1524 ms). Re-run `fonts:build` + `fonts:sync` after
   promoting new content. The remaining ~175 KB on works/kings detail is Lateef at weights 500/600, which
   the UI stack reaches for weight steps (500/600) that Gulzar (400 only) cannot serve; dropping those two
   faces (UI 500/600 text renders in Lateef 400/700) is a visible typography change and stays an explicit
   owner decision, not a silent optimization.
2. **Homepage TBT — resolved.** It was 629 ms; the two causes above are removed and it now measures 0–64 ms on
   desktop (see [TBT](#tbt--the-homepage-brought-to-zero)). If it ever regresses, `perf:profile` names the task
   in one run.
3. **Oversized showcase images — resolved.** The old preloader requested the next *and previous* frame at a
   hard-coded 1200 px slot in WebP, which pulled the night panorama (347 KB) and the miniature-garden frame
   (270 KB). It now preloads only the next frame, AVIF-first, at the real slot, with a save-data/2g opt-out; the
   slide rail uses 240/320 px thumbs. See [the image pass](#image-pass--the-lcp-element-was-lazy).
4. **Works hero picked 1600w on phones — resolved.** `sizes` was `100vw` for a frame inside the page gutter;
   the truthful `calc(100vw - 32px)` plus the new 1080 step selects the 1080 AVIF (62 KB) instead of 1600
   (84 KB). The deeper cause of the FAIL was the secondary hero image being `loading="lazy"` while it was the
   mobile LCP element; it is now `priority`. Mobile works LCP **3508 → 2248–2408 ms ✅**.

## Addendum (2026-12-18) — responsive-media, font, CSS and service-worker pass

The owner later approved moving Gulzar to `font-display: optional` (the 2026-12-15 decision above accepted
CLS 0.039 instead). That removes the swap reflow: mobile CLS now measures **0.000–0.001** on the sampled
routes. This pass also added responsive story posters (AVIF/WebP/JPEG with a 720 px step), responsive
`<picture>` carpet visuals, deferred mega-menu thumbnails, a home-only CSS file, Arabic-range font scoping
for Amiri/Lateef, woff2-only font sources, service-worker v6, and quality/adaptive-cap controls in
`images.mjs` (the antique map at q32: 960 px 176.1 → 69.1 KB; royal artwork at q38 with a 74 bytes/px cap:
Cyrus cover 115.9 → 52.5 KB, Sasanian gallery-1 151.1 → 68.7 KB, Malik-Shah I cover / Seljuk gallery-2
136.6 → 65.2 KB). Full details: `CHANGELOG.md`, `docs/performance-budget.md`, `docs/STATUS.md`.

Measured on the final static export (local owner machine, 2026-12-18):

| Check | Result |
|---|---|
| `perf:budget` (17 pages) | PASS — JS 170.7–175.2/176 KB, CSS 46.2–47/51 KB, HTML 18.6–45.1/60 KB, fonts 88.6–131.8/175 KB, preloaded image 12.2/40 KB |
| Mobile LCP, 20-route sample (1 run each) | all PASS, 1036–2436 ms |
| Mobile LCP, key 3-run medians | `/fa/` 1612, `/fa/works/persepolis/` 2388, `/en/works/persepolis/` 2444, `/fa/explore/` 2296, `/fa/kings/cyrus-the-great/` 1888, `/fa/empires/sasanian/` 2280, `/fa/kings/malik-shah-i/` 2240 ms |
| Mobile LCP, all 31 Persian royal detail pages (1 run each) | all PASS, 1260–2320 ms |
| Desktop LCP, 20-route sample | all PASS, 76–1080 ms; CLS ≤ 0.001 |

Not changed: Lateef 500/600 faces remain the explicit owner typography decision; the hosted Lighthouse
mean-of-3 gate still requires a remote run.

## Reproduce

```bash
npm run build                       # writes apps/web/out
npm run perf:lcp                    # mobile + desktop lab, all sampled pages
npm run perf:lcp -- --pages=/fa/ --profile=mobile --waterfall
npm run perf:profile -- --pages=/fa/          # main-thread trace: longest tasks, hottest JS call sites
npm run perf:profile -- --pages=/fa/ --animations --mutate=".foo{animation:none!important}"
npm run perf:budget                 # bytes gate, now incl. the preloaded image
npx @lhci/cli@0.15.x collect --config=lighthouserc.pr.json   # the gate itself (needs Chrome)
```
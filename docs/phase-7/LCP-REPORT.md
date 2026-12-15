# LCP & TBT report (measured 2026-12-15)

This closes the "LCP < 2.5 s" item of phase 7/8.9 with real numbers from **three** instruments, and states
plainly what is met, what is not, and what the remaining cost is. Nothing here is projected from bytes.

It also records the **Total Blocking Time** pass that followed: it was not LCP that failed the homepage gate
but TBT, and both of its causes are now named and removed (see [TBT](#tbt--the-homepage-brought-to-zero)).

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

## Mobile lab (`npm run perf:lcp`) — home now passes, works detail does not

| Page | LCP | FCP | CLS | LCP element | In flight at LCP |
|---|---|---|---|---|---|
| `/fa/` | **2252 ms ✅** | 2216 ms | 0.039 | hero panorama AVIF 480w (29 KB) | Gulzar 171 KB, logo 240w 12 KB, boot JS 67 KB |
| `/en/` | **1528 ms ✅** | 1492 ms | 0.000 | hero panorama AVIF 480w | boot JS 67 KB |
| `/fa/works/persepolis/` | **3508 ms ❌** | 1560 ms | 0.003 | hero AVIF **1600w** (84 KB) | Gulzar 171 KB, **Amiri-Bold 104 KB, Lateef-Medium 88 KB, Lateef-SemiBold 87 KB** |
| desktop `/fa/` | 368 ms ✅ | 368 ms | 0.000 | hero panorama | — |
| desktop `/fa/works/persepolis/` | 184 ms ✅ | 184 ms | 0.000 | hero AVIF 960w | — |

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

1. **Fonts are the mobile bottleneck on the works detail page.** That page downloads ~450 KB of text faces
   before paint: Gulzar 171 KB (primary nastaliq) + Amiri-Bold 104 KB + Amiri-Regular 104 KB +
   Lateef-Medium 88 KB + Lateef-SemiBold 87 KB. Amiri/Lateef are fallbacks for glyphs Gulzar lacks; Amiri is
   already subset, but **Lateef cannot be subset** (its Reserved Font Name forbids modification, see
   `packages/fonts/scripts/build-fonts.py`), and the header never preloads them. Options that need owner
   design sign-off: (a) put a system Latin face before Lateef/Amiri so Latin runs stop pulling the Arabic
   faces; (b) subset the fallbacks to the glyphs actually used (Amiri only; Lateef is licence-blocked);
   (c) renegotiate which UI weights need the fallback at all. None is a silent change to typography.
2. **Homepage TBT — resolved.** It was 629 ms; the two causes above are removed and it now measures 0–64 ms on
   desktop (see [TBT](#tbt--the-homepage-brought-to-zero)). If it ever regresses, `perf:profile` names the task
   in one run.
3. **Oversized showcase images.** The homepage also loads `persepolis-10-night-panorama-doorways-1600.webp`
   (**347 KB**) and `persian-garden-miniature-garden-1080.webp` (**270 KB**) via the showcase island. They are
   below the fold and do not win LCP, but they are the "full-size image for a thumbnail" case worth trimming
   in the image pass.
4. **Works hero picks 1600w on phones.** `sizes` is legitimately `100vw`; at DPR 2.625 the pipeline's
   (240/480/960/1600/2000) ladder jumps from 960 to 1600 (84 KB vs 55 KB). Adding a ~1080 step needs an
   image-pipeline regeneration, so it is left for the image pass.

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
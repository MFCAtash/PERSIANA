# LCP report (measured 2026-12-15)

This closes the "LCP < 2.5 s" item of phase 7/8.9 with real numbers from **two** instruments, and states
plainly what is met, what is not, and what the remaining cost is. Nothing here is projected from bytes.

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

## Desktop Lighthouse (the gate) — LCP is met

| Page | Perf | **LCP** | TBT | CLS |
|---|---|---|---|---|
| `/fa/` | 69 | **1454 ms ✅** | 629 ms ❌ | 0.000 |
| `/fa/works/persepolis/` | 94 | **1455 ms ✅** | 0 ms ✅ | 0.000 |

**LCP passes on desktop on both sampled pages.** The gate still fails on `/fa/` on **TBT**, not LCP:
a single ~850 ms main-thread long task at ~263 ms, dominated by `styleLayout`/`paint` (the breakdown puts
script evaluation at only ~133 ms). So the phase-7 "open half" was mis-attributed to LCP — the real
remaining homepage cost is **rendering/layout of a large first screen**, plus the fonts and the showcase
images below.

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

## What this pass changed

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
2. **Homepage TBT (~630 ms > 200 ms).** One ~850 ms main-thread task at ~263 ms is mostly layout/paint. The
   likeliest large contributor is the **Gulzar `font-display: swap` reflow** (a 171 KB nastaliq face swapping
   in re-lays out a big Persian page); switching that face to `optional` would remove the late re-layout but
   would drop nastaliq on slow cold visits — a design decision. The rest is the size of the homepage DOM/CSS.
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
npm run perf:budget                 # bytes gate, now incl. the preloaded image
npx @lhci/cli@0.15.x collect --config=lighthouserc.pr.json   # the gate itself (needs Chrome)
```
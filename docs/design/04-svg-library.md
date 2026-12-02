# 2.4 SVG library

Location: `packages/ui/svg-library/`. Generate `node scripts/generate.mjs`; preview `node scripts/preview.mjs` then open `preview.html`; verify `python3 scripts/verify.py` (writes `VERIFICATION.md`).

## Contents (33 files x 3 variants)

| Category | Elements | Kind |
|---|---|---|
| Patterns | `girih-star-8` (primary), `girih-star-12`, `rosette-field`, `stepped-lattice`, `pearl-roundel` | seamless square tiles |
| Friezes | `frieze-stepped`, `-rosette-chain`, `-colonnade`, `-pearl`, `-arcade`, each as `-tile` (repeat-x) and `-strip` (1200 wide) | horizontal repeat |
| Rosettes | `rosette-8`, `-12`, `-16`, `-mark` (24 px), `rosette-loader` (animated) | single |
| Dividers | `divider-stepped`, `-rosette`, `-gold-line` (800x24, fading hairlines) and `-stepped-center`, `-rosette-center` (80x24) | single |
| Frames (ArchitecturalFrame) | `frame-ivan`, `-arch`, `-stepped`, `-roundel`, each as `.clip` (objectBoundingBox clipPath) and `.outline` (non-scaling-stroke overlay) | mask + overlay |

Variants: `<category>/x.svg` uses `currentColor`; `themed/dark/...` bakes Antique Gold `#C5A15B`; `themed/editorial/...` bakes Persian Gold `#A9874E` (the `ornament.primary` token of each theme). `sprite.svg` holds all non-animated static elements as `<symbol id="pf-NAME">`. `manifest.json` lists id, viewBox, bytes, params, description.

Sizes: whole library about 29 KB uncompressed; budgets enforced by `verify.py` (patterns <= 4 KB, friezes <= 1.5 KB, rosettes/dividers <= 2 KB, frames <= 3.5 KB).

## How to use (pick one)

1. **Inline / sprite** (inherits `color`): `<svg class="ornament" aria-hidden="true"><use href="/svg/sprite.svg#pf-rosette-8"/></svg>` with `.ornament{color:var(--color-ornament-primary)}`.
2. **CSS mask** (works for `<img>`-like layout, themeable): `mask:url(/svg/patterns/girih-star-8.svg) center/64px repeat; background:var(--color-ornament-primary); opacity:var(--ornament-opacity-pattern)`.
3. **Baked `<img>`**: `themed/<theme>/...` for places that cannot take CSS (Figma, email, OG images).

All elements are decorative: `aria-hidden="true"`, empty alt, never the only carrier of meaning.

## ArchitecturalFrame recipe

```html
<svg width="0" height="0" aria-hidden="true">  <!-- once per page: paste the <clipPath> from frames/frame-ivan.clip.svg -->
<div class="frame" style="aspect-ratio:3/5">
  <img src="..." alt="..." style="clip-path:url(#persiana-clip-ivan)">
  <i class="outline" style="mask:url(/svg/frames/frame-ivan.outline.svg) 0 0/100% 100%; background:var(--color-ornament-primary)"></i>
</div>
```

Design ratios: ivan 3:5, arch 4:5, stepped 1:1, roundel 1:1. External `clip-path:url(file.svg#id)` references are not reliable across browsers: inline the `<clipPath>` (Phase 4 component does this once per page).
**Arch Reveal**: keep the arch `clip-path` on the parent; animate a child wrapper's `clip-path: inset(100% 0 0 0)` to `inset(0)` over `--duration-slower` with `--ease-standard`; under Reduced Motion use a 150 ms fade.

## Parametric core (for Phase 4 `<PersianPattern>`)

`src/geometry.mjs` exports pure functions: `starPath(cx,cy,R,n,k,rot)` ({n/k} star), `rosettePath`, `petalPath`, `beadsPath`, `steppedMerlonPath`, `archPath`, `circlePath`, `diamondPath`. Component props to expose: `vertices` (8|12), `step`, `strokeWidth` (token `ornament.stroke`), `color` (token), `opacity` (token `ornament.opacity`), `scale`.

## Rules (roadmap 3.4)

At most 2-3 signature elements per page; patterns only at `--ornament-opacity-pattern` (0.10) to `-strong` (0.18) behind content; rosette loader must not rotate under Reduced Motion (built in via media query).

## Verification result ("each element visible in both themes")

`VERIFICATION.md`: 58 renders (29 renderable elements x 2 themes; clip masks excluded) all PASS: ink coverage between 0.2% and 60% and peak contrast >= 3:1 against the theme canvas. Editorial peak contrast for Persian Gold is about 3.0-3.4:1: fine for decoration, not for small text.

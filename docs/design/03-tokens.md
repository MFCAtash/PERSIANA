# 2.3 Design tokens

Single source: `packages/design-tokens/src/tokens.source.json`. Build `node scripts/build.mjs`; verify `node scripts/contrast.mjs` (CI gate: fails the build on any required contrast failure).

## Outputs

| File | Use |
|---|---|
| `dist/tokens.css` | CSS variables; `:root` primitives and scales, `[data-theme="dark"]` and `[data-theme="editorial"]` semantic colours and shadows; `:lang(fa)` overrides; reduced-motion block |
| `dist/tailwind.preset.cjs` | Tailwind preset (colours as `rgb(var(--color-x-rgb) / <alpha-value>)`, so `bg-bg-canvas/80` works in both themes) |
| `dist/tokens.ts` | Typed constants, `ThemeName`, `ColorToken`, `cssColor()` |
| `dist/tokens.dtcg.json` | W3C Design Tokens format |
| `dist/tokens-studio.json` | Tokens Studio (sets `global`, `dark`, `editorial`; two themes) |
| `design/figma/figma-variables.json` + `design/figma/plugin/` | Figma Variables: 7 collections, Theme collection with two modes |
| `dist/contrast-report.md` | 100 computed checks |

Theme is set once on the layout root (`<html data-theme="dark|editorial">`); the default without attribute is dark so unstyled content is never light-on-light.

## Categories

Colour (primitives + 41 semantic roles per theme: bg, text, border, accent, state, focus, status, ornament) · Typography (families for fa/en body/display, 10-step scale with separate Persian line-heights, zero tracking for Persian) · Spacing (4 px base, 0-128) · Layout (container, gutters, columns, section rhythm) · Radius (architectural: small by default) · Border widths · Shadow (per theme) · Motion (durations 100-800 ms, 4 easings, stagger, distances, presets, reduced-motion) · Breakpoints 360/768/1024/1280/1440 · Z-index · Sizes (controls 36/44/52, tap target 44, icons, focus ring) · Ornament (stroke widths, opacities, max 3 per page).

## Contrast: what the numbers force (all computed)

Result: all required checks pass in both themes.

| Finding | Rule |
|---|---|
| Persian Gold `#A9874E` on Ivory is exactly about 3.0:1 | Large display and decoration only, and only on canvas/surface-1 (2.75:1 on Linen) |
| Gold Ink `#7A5F2E` is 5.36:1 on Ivory but 4.01:1 on Sand | Body-size gold text never on Sand (advisory check recorded) |
| Deep Lapis `#234B73` is 2.11:1 on Persian Black | Never used on Dark Luxury; Lapis Light `#6F9BCB` is the dark-theme tertiary |
| Turquoise `#238C91` is 3.59:1 on Ivory, lower on Linen/Sand | Editorial focus ring uses Deep Turquoise `#1B6E73` (>= 4.88:1 on canvas, surface-1 and surface-2); Dark uses Turquoise Light `#3DB4BA` |
| Editorial overlay at 60% gave 4.39:1 | Raised to 66% alpha; image overlays must still be verified per photo |

New primitives added beyond the official palette (all derived, none replace an official colour): Ash, Umber, Linen, Paper, Ink Soft, Gold Light/Deep, Gold Ink Hover/Active, Turquoise Light/Deep, Lapis Light, status light/deep pairs, border and disabled tones. Official colours are unchanged.

## Typography rules

1. Persian: letter-spacing 0 always; larger line-height tokens via `:lang(fa), [dir=rtl]`.
2. Persian digits in Persian copy, Latin digits in English; `tabular-nums` for data.
3. Body >= 16 px mobile; caption >= 13 px.
4. Persian fonts decided (ADR-0008): Amiri = display + body, Lateef Persiana = UI (`--font-ui`). Pairing test: `docs/phase-0/fonts/font-pairing-test.html`. Playfair/Inter self-hosting is Phase 3.

## Figma

See `design/figma/README.md`. Fastest path: Tokens Studio import of `dist/tokens-studio.json` (two themes), or run the generated plugin to create native Variables.

## Done-when check ("contrasts approved")

- [x] `node scripts/contrast.mjs` exits 0 (100 checks, 1 advisory)
- [ ] Owner review of the semantic colour choices (TODO(you))

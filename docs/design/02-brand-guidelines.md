# 2.2 Brand: logo, symbol, favicon (Brand Guidelines v1.0)

Visual sheet: `design/brand/brand-sheet.html`. Build: `node design/brand/scripts/build-brand.mjs`, `python3 design/brand/scripts/rasterize.py`.

## Construction

- **Symbol**: Sasanian *ivan* (double elliptical arch with imposts and a base) holding an eight-pointed *khatam* star `{8/2}` with a centre aperture. Reads as "a doorway into heritage"; star = geometry of the Islamic layer, arch = the Sasanian layer.
- **Wordmark**: PERSIANA constructed from stroked geometric paths (no font dependency, identical everywhere). Wide tracking for a Monumental, Measured feel.
- **Persian lockup** «میراث پارسی»: symbol + text in **Amiri Bold** (ADR-0008) with a 9 KB embedded font subset in `persiana-lockup-fa-*.svg` (regenerate: `python3 design/brand/scripts/make-lockup-font.py`).
- Calligraphy is not used in the logo (roadmap 4.1: SVG calligraphy only for small ornaments).

## Files (`design/brand/logo`, `design/brand/favicon`)

| Asset | on-dark | on-light | mono (currentColor) |
|---|---|---|---|
| Symbol | yes | yes | yes |
| Wordmark | yes | yes | yes |
| Lockup horizontal | yes | yes | yes |
| Lockup stacked | yes | yes | yes |
| Lockup fa | yes | yes | yes |

Favicon set: `favicon.svg` (adapts to light/dark browser UI via `prefers-color-scheme`), `favicon-16/32/48.png`, `favicon.ico` (16/32/48), `apple-touch-icon.png` (180), `icon-192/512.png`, `icon-maskable-512.png` (glyph within 46% safe zone), `safari-pinned-tab.svg`. Copies are in `apps/web/public/`.

HTML head to use in Phase 3:

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="mask-icon" href="/safari-pinned-tab.svg" color="#101010">
```

## Colour

| Ground | Symbol | Wordmark | Ratio (symbol / wordmark) |
|---|---|---|---|
| Dark (`#101010`) | Antique Gold `#C5A15B` | Warm White `#F5F1E8` | 7.81:1 / 16.88:1 |
| Ivory (`#F6F2E9`) | Gold Ink `#7A5F2E` | Dark Ink `#25221D` | 5.36:1 / 14.18:1 |
| Sand (`#DED2BD`) | Gold Ink | Dark Ink | 4.01:1 / 10.61:1 |

Never: Antique Gold on a light ground (about 2.2:1) or Persian Gold for the symbol on light grounds.

## Clear space and minimum size

Clear space **X** = star width (about 27% of symbol width) on all sides. Minimum widths: horizontal lockup 140 px, stacked 96 px, Persian lockup 150 px, symbol 24 px; below 24 px use the favicon construction (thicker strokes, verified at 16 and 32 px).

## Incorrect use

Stretch/skew, off-palette recolour, shadow/glow/outline, on-dark logo on light ground, busy backgrounds, rotation, rearranged lockups, reduced-contrast transparency. All shown in the brand sheet.

## Done-when check ("logo legible on dark and light")

- [x] Dark and light versions use computed pairs >= 3:1 (graphics) and >= 4.5:1 (wordmark text-size)
- [x] Favicon legible at 16 and 32 px (inspected at 4x)
- [ ] **Owner approval of the symbol** and Persian display font licence (TODO(you))
- [ ] Open Graph image (1200x630): deferred until the final fonts are installed (Phase 3/5) so the tagline is not rendered in a stand-in font

---
# v1.1 extension (Phase 2, owner-accepted)

## Logo usage
- Clear space = height of the arch's keystone circle ×2 on all sides. Minimum width: symbol 24 px, lockup 120 px (fa) / 140 px (en).
- Use `on-dark` lockups on Dark Luxury pages, `on-light` on Editorial; `mono` only for single-colour print.
- Don't: recolour, outline, rotate, add shadow/glow, place on busy photos without a scrim, stretch, or retype the Persian text (use the supplied SVG; it embeds an Amiri Bold subset).

## Persian typography in brand use
Display/titles Amiri Bold; supporting lines Lateef (Persiana alias). English: Playfair Display titles, Inter text. Persian digits in Persian text; ZWNJ for half-spaces.

## Social / OG
`design/brand/og/og-fa.png` and `og-en.png` (1200×630, code-drawn from the SVG library, no photographs so no licence dependency). Regenerate from `og-template.html` with Playwright. Avatar: `persiana-symbol-on-dark.svg` on `--color-bg-canvas`.

## Voice tags (visual-verbal)
Monumental → short declarative titles; Measured → sourced numbers only; Luminous → sparing superlatives.

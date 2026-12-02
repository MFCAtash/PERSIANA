# ADR-0008: Persian typefaces = Amiri (display + reading) and Lateef (UI)
Status: accepted · Date: 2026-11-03 (decision: project owner, Phase 0)
## Context
Roadmap §4.1 left the Persian display font open (candidates Estedad / Morabba, licence to be confirmed) and fixed Vazirmatn for Persian body text. The owner supplied **Amiri** and **Lateef** (`Amiri_Lateef.zip`) and decided they are the project's Persian fonts. Both are SIL Open Font License 1.1 (licence files supplied with the fonts), which closes the roadmap §18 item "font licence" for the Persian side.
## Decision
- **Amiri** (400, 700, italics): Persian display (Display, H1–H3) and reading text (body, long-form Heritage text). Persian Latin glyphs inside Persian text fall back to Amiri's own Latin.
- **Lateef** (400/500/600/700 used; all seven weights kept in `src/`): Persian UI text (navigation, buttons, labels, captions, overline, forms), through the CSS alias **'Lateef Persiana'** = Lateef + `size-adjust: 130%`, because Lateef's glyphs are drawn about 30 % smaller than Amiri's at the same font-size (measured: alef/lam height ratio 1.30/1.26).
- Latin stays Inter (body) and Playfair Display (display), as in the roadmap.
- Vazirmatn, Estedad and Morabba are **dropped** (no Vazirmatn fallback in the stack; fallbacks are Noto Naskh Arabic → Tahoma → serif).
- Tokens: `typography.family.faBody/faDisplay = Amiri…`, new `faUi = 'Lateef Persiana'…`; new CSS variable `--font-ui` (+ Tailwind `font-ui`); tokens version 1.1.0.
- Files: `packages/fonts` (sources, subset WOFF, `fonts.css`, licences), copy in `apps/web/public/fonts`. Amiri is subset (no Reserved Font Name); Lateef is **not** subset (Reserved Font Names "Lateef" and "SIL"), only container-converted.
- The Persian lockup `persiana-lockup-fa-*.svg` uses Amiri Bold with an embedded 9 KB subset (identical rendering also inside `<img>`).
## Alternatives considered
Estedad / Morabba (never licence-checked, not supplied); Vazirmatn body (sans UI, no serif contrast with Playfair). Amiri alone (no UI weights; Amiri has only 400/700). Lateef alone as body (small, calligraphic Sindhi/Urdu-leaning design; weaker for long Persian reading).
## Consequences
+ A Naskh serif for Persian pairs naturally with Playfair Display; the heading/body voice becomes literary and "editorial". Lateef gives four UI weights.
+ Both are OFL: free to embed, self-host and bundle. Licence texts ship with every copy.
− Amiri is a calligraphic face with a tall ascender/descender box: Persian line-heights stay large (tokens 1.9 body, 1.35–1.6 display) and must be checked on the real UI. Small sizes (< 14 px) in Amiri are less readable than a sans; that is why UI/caption text uses Lateef.
− Amiri has only two weights: token weights 500/600 map to 400/700 (headings at 600 render Bold).
− Size: Amiri subset ≈ 146 KB per face as WOFF (about 30 % less with WOFF2: install `brotli`); preload only Amiri-Regular. Lateef ≈ 115–120 KB per weight (loaded lazily).
− Lateef's OFL reading (container conversion without glyph change) should be confirmed by the owner; fallback = serve the original TTFs only (`packages/fonts/LICENSES.md`).
## Verification
`docs/phase-0/fonts/font-pairing-test.html` (all Persian letters, ZWNJ, Persian digits, weights, dark and light theme, pairing with Playfair); `python3 packages/fonts/scripts/build-fonts.py`; Phase 3: Lighthouse font budget, visual regression with both fonts, real-text readability check at 16 px on a phone.

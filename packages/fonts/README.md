# @persiana/fonts — Amiri + Lateef (امیری + لطیف)

Persian typography of PERSIANA (decision: `docs/adr/0008-persian-fonts-amiri-lateef.md`).

| Role | Persian | Latin (unchanged) |
|---|---|---|
| Display (Display, H1–H3) | **Amiri 700** | Playfair Display |
| Reading text (body, long-form Heritage text) | **Amiri 400** | Inter |
| UI (nav, buttons, labels, captions, overline, forms) | **Lateef Persiana** 400–700 | Inter |

CSS variables come from the design tokens: `--font-display`, `--font-body`, `--font-ui` (switched by `:lang(fa)` / `[dir=rtl]`).

## Use
```html
<link rel="stylesheet" href="/fonts/fonts.css">      <!-- fonts.css from apps/web/public/fonts -->
<link rel="preload" as="font" type="font/woff2" href="/fonts/web/Amiri-Regular.woff2" crossorigin>  <!-- preload ONLY this one -->
```
Then load `packages/design-tokens/dist/tokens.css`. Persian text: use Persian digits (U+06F0–06F9), ZWNJ (U+200C) for half-spaces, `letter-spacing: 0`.

## Rebuild
```bash
python3 packages/fonts/scripts/build-fonts.py   # needs: pip install fonttools   (+ brotli for .woff2)
npm run fonts:sync                              # copies to apps/web/public/fonts
```
`woff2` files are produced only if `brotli` is installed (`pip install fonttools brotli`). Without it you get `.woff` (about 30 % larger). Install brotli before Phase 3 and commit the `.woff2` files.

## Notes
- Amiri weights: 400/700 (+ italics). Token weights 500/600 map to 400/700 (CSS font matching), so headings (600) render in Amiri Bold.
- Lateef is drawn smaller than Amiri at the same `font-size`; `fonts.css` defines the alias **'Lateef Persiana'** with `size-adjust: 130%`. Never use plain `Lateef` next to Amiri.
- Test page: `docs/phase-0/fonts/font-pairing-test.html`. Licences: `LICENSES.md`.
- Budget (roadmap §8, performance-budget.md): preload only `Amiri-Regular`; Lateef and Amiri Bold load lazily (`font-display: swap`).

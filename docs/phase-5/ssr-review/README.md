# Offline visual review — result (v0.14.0)

Method: real page components → static HTML (React `prerender`) + real CSS → Chromium, 13 routes (+3 works) × fa/en × 6 widths = **156 page views**, measured and viewed (`tools/ssr-render/`). Not covered: anything that needs JavaScript in the browser, the Next router, real MDX. Samples are in this folder; full numbers in `layout-report.json`, problems in `PROBLEMS.md`.

## Found and fixed
| # | Finding (real, seen in rendering) | Fix |
|---|---|---|
| 1 | Work page at 1024 px: three columns squeezed the article to about a third of the screen | 1024–1279: two columns (article + facts); contents block above; sticky ToC only from 1280 |
| 2 | Heart button sat on top of the hero photo, almost invisible | moved to the tools row next to "Copy link / Print" |
| 3 | Breadcrumb links and timeline title links were 16–30 px tall on touch layouts | 44 px targets under 1024 px / coarse pointers, vertically centred |
| 4 | Section markers (Phase 4 `SectionNumber`) were never wired into article headings | `h2` in the MDX components map, number taken from the heading id (same extractor as the ToC) |

After the fixes: 156 of 156 views have no horizontal overflow, no wrapped or overlapping header, no broken image, no console error or 404, exactly one `h1`, and every touch target ≥ 44 px (< 1024 px) / ≥ 24 px (desktop). Fonts (Amiri, Lateef) load on all pages; both themes render.

## Checked and found correct (not bugs)
- Pagination arrows in RTL: computed transforms show previous (right) points right, next (left) points left; mirrored correctly in LTR.
- Header: 6 links at ≥ 1200 px, menu button below; no wrapping at any measured width.
- Persian digits, dir/lang attributes, theme per route (dark/editorial).

## Seen, left for you / later
- Explore map: the selected pin's label overlaps a neighbouring pin (Persepolis/Pasargadae). Cosmetic; fix when the real map data is verified.
- Work page repeats the key facts in the side box and in the "identity" table of the received text (content, not layout).
- Hero photos under 800 px look soft at 1440 px (known risk, needs better images).
- Not visible here: hover/focus states, dialogs (search, lightbox), reveal motion, favourites state → need the real e2e run.

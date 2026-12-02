# Mood board v1.0 and identity keywords

Status: keywords **locked v1.0 pending owner sign-off** (roadmap Phase 2.1). 28 references; photographs are collected separately with a licence record (no image is embedded or linked here).

## Three identity keywords

### Monumental (شکوهمند)
- Means: Scale, symmetry and weight. Few large moves rather than many small ones.
- Translates to: Ivan/arch frames, symmetrical Hero, tall vertical rhythm, generous empty space.
- Avoid: Heavy ornament, bombast, gold everywhere.

### Measured (سنجیده)
- Means: Geometry, proportion and restraint; every ornament has a job.
- Translates to: Grid and column rhythm, 8-fold geometry, hairline strokes, max 2-3 signature elements per page.
- Avoid: Decorative filler, tourist cliches, dense repeated motifs, shallow religious/national symbolism.

### Luminous (درخشان)
- Means: Light as material: gold on black, turquoise glaze, sunlit stone.
- Translates to: Gold ink on near-black, turquoise as the single cool accent, soft glows only on key focal points.
- Avoid: Neon, gradients that muddy text, low-contrast gold on light grounds.

## References and abstraction rules

| # | Reference | Period | What we extract | Abstraction rule | Library study |
|---|---|---|---|---|---|
| 1 | Apadana stairway reliefs, Persepolis | Achaemenid | Processional rhythm: equal intervals, repeated figures read as pattern | Abstract to equal-interval vertical/horizontal beats; never reproduce figures | `frieze-colonnade-tile` |
| 2 | Stepped merlons, Persepolis | Achaemenid | Stepped pyramid crenellation along walls | Reduce to 3 steps up / 3 down, flat fill | `frieze-stepped-tile` |
| 3 | Gate of All Nations, Persepolis | Achaemenid | Monumental portal, strict symmetry | Symmetry and portal proportion for Hero framing | `frame-stepped.outline` |
| 4 | Hundred-Column Hall and Apadana columns | Achaemenid | Tall fluted shafts, regular spacing | Three flutes, capital, base: nothing more | `frieze-colonnade-tile` |
| 5 | Rosette ornament, Persepolis | Achaemenid | Eight-petal rosette as border and accent | Lens petals, one centre dot, hairline stroke | `rosette-8` |
| 6 | Tomb of Cyrus, Pasargadae | Achaemenid | Stepped plinth under a simple chamber | Use the steps, drop the chamber | `stepped-lattice` |
| 7 | Royal tombs, Naqsh-e Rostam | Achaemenid | Cruciform facade cut into rock | Stepped-corner square frame hints at the cross footprint | `frame-stepped.outline` |
| 8 | Taq-e Kasra (Ctesiphon, Iraq) *(Located in Iraq; cited for Sasanian form only, not as an Iranian heritage page.)* | Sasanian | Giant elliptical vault (iwan) as a single gesture | Tall ellipse, springing at about 38% height | `frame-ivan.outline` |
| 9 | Taq-e Bostan grottoes | Sasanian | Arched openings carved in a cliff face | Round arch frame for images and cards | `frame-arch.outline` |
| 10 | Palace of Ardashir, Firuzabad | Sasanian | Iwan plus dome-on-squinch composition | Iwan proportion; dome stays out of MVP | `frame-ivan.outline` |
| 11 | Bishapur | Sasanian | Planned geometry, cross-axial city and halls | Axial symmetry in layouts | `girih-star-8` |
| 12 | Sasanian stucco roundels | Sasanian | Medallions framed by bead borders | Ring of pearls around a plain disc | `pearl-roundel` |
| 13 | Sasanian silverware borders | Sasanian | Bead-and-reel edges | One big bead per four small; hairlines above and below | `frieze-pearl-tile` |
| 14 | Sasanian textile medallions | Sasanian | Circular frames holding a single motif | Roundel frame for avatar/badge/featured image | `frame-roundel.outline` |
| 15 | Shah Mosque, Isfahan | Safavid | Tilework and muqarnas geometry | Girih star lattice, hairline only | `girih-star-8` |
| 16 | Sheikh Lotfollah Mosque dome | Safavid | Radial dome ornament in warm light | Radial rosette, 12 petals around a ring | `rosette-12` |
| 17 | Nasir al-Mulk Mosque, Shiraz | Qajar | Coloured light through glass: the Luminous keyword | Colour is used as light, not as filling | `rosette-field` |
| 18 | Ali Qapu portico | Safavid | Slender columns holding a deep porch | Column rhythm in Editorial layouts | `frieze-colonnade-tile` |
| 19 | Naqsh-e Jahan Square arcades | Safavid | Continuous arcade enclosing a square | Repeating arches along section edges | `frieze-arcade-tile` |
| 20 | Gonbad-e Qabus tower | Ziyarid | A single pure vertical form | Restraint: one strong form, nothing added | `frame-arch.outline` |
| 21 | Soltaniyeh dome | Ilkhanid | Scale of the dome and its calm silhouette | Large radial form, extremely quiet detail | `rosette-16` |
| 22 | Jameh Mosque of Isfahan, brick domes | Seljuk | Structural geometry without glaze | Geometry shown as line, not surface | `girih-star-8` |
| 23 | Topkapi Scroll (girih method) | Timurid/Ottoman-era scroll | How star patterns are constructed from few tiles | Generate patterns with code from vertex count and step | `girih-star-12` |
| 24 | Jameh Mosque of Yazd portal | Ilkhanid-Timurid | Tall portal with turquoise-blue glazing | Turquoise appears only as the single cool accent | `frame-ivan.outline` |
| 25 | Vakil Mosque, Shiraz | Zand | Columns as a forest; spiral flutes | Use as texture reference for Editorial pages only | `frieze-colonnade-tile` |
| 26 | Golestan Palace tilework | Qajar | Floral field with dense colour | Keep the rosette-field, drop the colour density | `rosette-field` |
| 27 | Chogha Zanbil ziggurat | Elamite | Receding stepped mass | Concentric steps as lattice | `stepped-lattice` |
| 28 | Persepolis terrace and stairs | Achaemenid | Wide shallow stairs: rhythm of tread and riser | Step width/height ratio kept constant across stepped elements | `divider-stepped-center` |

## Photo collection checklist (TODO(you))

- [ ] For each reference: one licensed or self-shot photo; record source, author, licence, URL in `content/media-manifest/`.
- [ ] Prefer own photography or openly licensed archives; verify the licence page, do not assume.
- [ ] Never ship a reference photo as UI decoration: references inform, the SVG library ornaments.

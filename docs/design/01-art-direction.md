# 2.1 Art direction and mood board

Status: v1.0 · keywords **locked pending owner sign-off** · Source: Roadmap v4 section 3 and Phase 2

## Identity keywords (locked v1.0)

| Keyword | fa | Meaning | Becomes | Avoid |
|---|---|---|---|---|
| **Monumental** | شکوهمند | Scale, symmetry, weight; few large gestures | Ivan/arch frames, symmetric Hero, tall vertical rhythm, generous empty space | Heavy ornament, bombast, gold everywhere |
| **Measured** | سنجیده | Geometry, proportion, restraint; every ornament has a job | 8-fold geometry, hairline strokes, column rhythm, max 2-3 signature elements per page | Decorative filler, tourist cliches, dense repeats, shallow religious or national symbolism |
| **Luminous** | درخشان | Light as material: gold on black, turquoise glaze, sunlit stone | Gold ink on near-black, turquoise as the single cool accent, soft glow only on focal points | Neon, muddy gradients under text, low-contrast gold on light grounds |

Decision rule for any design question: *does it make the page more Monumental, Measured or Luminous without breaking the other two?* If not, cut it.

## Three styles, one language

Dark Luxury (cinematic frame, gold on black) · Editorial (magazine structure, research readability) · Iranian Architectural Art (the signature). They share one token set and one SVG library; only the theme variables differ (ADR-0003: one fixed theme per page).

## Ancient Iran, abstracted (what we take)

| Source | Take | Becomes (library element) |
|---|---|---|
| Achaemenid stepped merlons | Stepped crenellation | `frieze-stepped`, `divider-stepped` |
| Apadana processions | Equal-interval rhythm (never the figures) | grid rhythm, `frieze-colonnade` |
| Persepolis rosette | Eight-petal rosette | `rosette-8`, `divider-rosette` |
| Fluted columns | Vertical rhythm | `frieze-colonnade`, Editorial column layout |
| Sasanian iwan | Tall elliptical vault | `frame-ivan` (primary ArchitecturalFrame) |
| Sasanian stucco and silver | Pearl roundel and bead border | `pearl-roundel`, `frieze-pearl`, `frame-roundel` |
| Islamic / Safavid layer (secondary) | Girih geometry | `girih-star-8`, `girih-star-12` |

## Mood board

28 references with extraction and abstraction rules: `design/moodboard/moodboard.md` and the visual board `design/moodboard/moodboard.html`. Photographs are deliberately **not** embedded: each needs a cleared licence (Phase 0 audit). Thumbnails are code-drawn abstraction studies from the SVG library.

Note: Taq-e Kasra is in Iraq; it is cited for Sasanian form only.

## Hero and motion (summary)

Cinematic poster always, muted video only on desktop when Reduced Motion and Save-Data allow; ArchitecturalFrame + subtle Frieze; durations 200-800 ms, `cubic-bezier(0.22,1,0.36,1)`; Reduced Motion removes parallax, mask reveal and rotation (token `motion.reducedMotion`). Details in `docs/design/03-tokens.md`.

## Exit check ("keywords locked")

- [x] 3 keywords written with translate/avoid rules
- [x] 28 references with abstraction rules
- [ ] **Owner sign-off on the three keywords** (TODO(you)); after sign-off change status to "locked"
- [ ] Reference photos collected with licence records (TODO(you), Phase 0 audit)

---
# v1.1 extension (Phase 2, owner-accepted)

## Page composition rules
- **Signature budget:** max 3 per page (footer frieze counts). Home: iwan-framed hero + rosette divider + footer frieze. Details: rosette divider + footer frieze. Gallery: footer frieze only. The gate (`design/review/gate.mjs`) counts `data-sig`.
- **One idea per screen:** a headline, one primary action (gold), one supporting visual.
- **Ratio:** 70 % canvas/surface, 20 % text, 8 % gold, 2 % turquoise (focus, links, secondary ornament).
- **Rhythm:** sections use `--section-y`; text columns ≤ `--container-prose`; cards in an auto-fill grid (min 260 px).

## Photography direction
Crop into the iwan arch (4:5) for heroes and cards; keep horizon level; prefer dusk/side light; no heavy filters; scrims only where text sits on photos (`--color-bg-scrim`). Every photo: credit line + licence (Phase 0 register). Watermarked or text-overlaid images are never used in published pages.

## Motion language
Calm and architectural: reveals rise from the base (arch reveal, 800 ms, `cubic-bezier(0.22,1,0.36,1)`); hover = 200 ms; no bounce, no spin except the rosette loader; all motion removed under Reduced Motion (prototype `design/prototype`).

## Iconography
Hairline 1.5 px, miter joins, geometry from the 8-fold grid; icons never carry meaning alone.

## Anti-cliché list
No cypress/crescent clip-art, no calligraphy-as-texture, no gold gradients on text, no stock "Persian carpet" patterns, no figures from reliefs as ornament, no map outlines that imply borders as fact (the map is labelled schematic).

# PERSIANA DESIGN (v1.0, Phase 2.1-2.5)

Status: Phase 2 foundations delivered; Phase 2 later steps (wireframes, hi-fi pages, prototypes, user test round 1, Design Review Gate) are **not** part of this delivery.

| Section | Doc | Artifacts | Gate ("done when") | State |
|---|---|---|---|---|
| 2.1 Art direction, mood board | [design/01-art-direction.md](design/01-art-direction.md) | `design/moodboard/` (28 references, 3 keywords) | Keywords locked | Written; **needs owner sign-off**; photos TODO(you) |
| 2.2 Brand | [design/02-brand-guidelines.md](design/02-brand-guidelines.md) | `design/brand/` logo set, favicon set, brand sheet | Logo legible on dark and light | Checked (ratios + 16/32 px); **needs owner approval** |
| 2.3 Tokens | [design/03-tokens.md](design/03-tokens.md) | `packages/design-tokens/` + Figma variables | Contrasts approved | **Pass** (100 checks, 0 required failures) |
| 2.4 SVG library | [design/04-svg-library.md](design/04-svg-library.md) | `packages/ui/svg-library/` | Every element visible in both themes | **Pass** (58 renders) |
| 2.5 Base components | [design/05-components.md](design/05-components.md) | `design/components/components-sheet.html`, `design/figma/` | All states designed | Spec + rendered states done; **Figma file to be built** |

## One-command checks

```
npm run design:build     # tokens, svg library, brand sheet, moodboard, component sheet
npm run design:check     # contrast gate + svg verification
```

## Principles carried from the roadmap
One fixed theme per page (ADR-0003) · max 2-3 signature elements per page · decoration serves content · no template look · Reduced Motion respected · every colour/spacing/radius/motion value comes from a token.

## Decisions recorded
- ADR-0004: tokens come from one JSON source and are generated into CSS, Tailwind, TS, DTCG, Tokens Studio and Figma.
- ADR-0005: SVG ornaments are generated from code (`geometry.mjs`) and themed through `currentColor` / CSS mask.

## Open items (TODO(you))
1. Sign off keywords (2.1) and the symbol (2.2).
2. ~~Persian font~~ done in Phase 0: Amiri + Lateef (ADR-0008), lockup rebuilt, pairing test done.
3. Collect licensed reference photographs (Phase 0 audit).
4. Build the Figma file (route in `design/figma/README.md`).
5. Open Graph image after final fonts are installed.

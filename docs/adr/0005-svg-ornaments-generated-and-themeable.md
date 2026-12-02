# ADR-0005: SVG ornaments are generated from code and themed via currentColor
Status: accepted (draft) · Date: 2026-11-02
## Context
Signature elements (patterns, friezes, rosettes, dividers, frames) must work in two themes, scale, stay tiny and be parameterised (vertices, stroke, opacity, scale).
## Decision
Elements are produced by pure functions in `packages/ui/svg-library/src/geometry.mjs`. Source SVGs use `currentColor`; themed copies bake the `ornament.primary` colour of each theme; CSS mask is the recommended runtime method. Frames use `objectBoundingBox` clip paths plus a non-scaling-stroke outline overlay. All ornaments are `aria-hidden`.
## Consequences
+ Tiny files (about 29 KB total), same geometry in Phase 4 components, themeable by token. − Clip paths must be inlined once per page; hand-drawn illustration is out of scope (by design).
## Verification
`scripts/verify.py`: visible in both themes (coverage and contrast), size budgets, no stray colours.

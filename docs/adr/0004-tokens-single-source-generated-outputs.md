# ADR-0004: Design tokens: one JSON source, generated outputs
Status: accepted (draft) · Date: 2026-11-02
## Context
Colours, type and motion are consumed by Tailwind, Storybook, runtime CSS, Figma and tests. Hand-maintained copies drift; contrast regressions go unnoticed.
## Decision
`packages/design-tokens/src/tokens.source.json` is the only editable source. A dependency-free Node build generates CSS variables (two `data-theme` blocks), a Tailwind preset, a typed TS module, W3C DTCG JSON, Tokens Studio JSON and Figma variables. Contrast rules live in the same file and `contrast.mjs` fails CI on any required violation.
## Consequences
+ No drift, theme switching is variables only, contrast is a build gate. − Contributors must edit JSON and rebuild; generated `dist/` is committed or built in CI (decide in Phase 3).
## Verification
`node scripts/contrast.mjs` exit code; snapshot of `dist/` in CI diff.

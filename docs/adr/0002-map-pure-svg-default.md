# ADR-0002: Map implementation — pure SVG by default
Status: accepted (draft) · Date: 2026-11-01
## Context
MapLibre without tiles is feasible but adds bundle weight, CSP (worker/blob) complexity, label and border sensitivity, and accessibility effort.
## Decision
Implement the map as pure SVG (provinces from simplified GeoJSON + site markers) with keyboard navigation and an equivalent list. Adopt MapLibre only if a real need (heavy zoom/pan, many markers) is proven and a new ADR covers bundle, CSP and a11y impact.
## Consequences
+ Small bundle, simple CSP, full style control. − Limited zoom/pan; custom interaction code.
## Verification
Bundle budget check; axe + keyboard e2e; visual regression for the Explore page.

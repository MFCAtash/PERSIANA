# ADR-0016: Map clustering (supersedes the deferral in ADR-0014)
Status: accepted · Date: 2026-11-07
## Context
ADR-0014 deferred clustering because ten pins do not overlap. Phase 7.12 asked for it as an optional feature for when the catalogue grows (30 works planned).
## Decision
1. `lib/cluster.ts` is a pure, deterministic grid-free greedy clustering in the map's projected pixel space (radius 26 px of the 660×580 viewBox); input order does not matter.
2. It is **active only from 24 pins** (`CLUSTER_MIN_PINS`). Below that radius is 0 and every pin is drawn individually — so the current map (10 pins) is unchanged.
3. A cluster is a focusable button announcing its count (`Explore.clusterLabel`); activating it, or selecting any of its works from the list, expands it. The list alternative always contains every work, so nothing is reachable only through the map.
4. No library, no network (ADR-0002).
## Consequences
Behaviour for ≥ 24 pins is covered by unit tests of the algorithm only; the visual result needs a browser check once the catalogue exceeds 24 works (add it to `e2e/work-and-map.spec.ts` then).

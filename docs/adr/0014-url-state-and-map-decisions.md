# ADR-0014: Listing URL state without `nuqs`; no map clustering in v1
Status: accepted · Date: 2026-11-05 · Phase 5 (roadmap 5.0)
## Context
Roadmap 5.0 asks for a recorded decision on two technical risks: `nuqs` in a static export, and map clustering.
## Decision
1. **URL state:** the works listing keeps `q, category, type, province, period, sort, page` in the query string with a small typed parser (`src/lib/url-state.ts`, pure and unit-tested). Reason: the site is a static export with no server, the state is read after hydration anyway, and a ~60-line parser removes a dependency and a hydration-adapter risk. The URL contract is the one in `docs/sitemap-and-urls.md`; adopting `nuqs` later changes only the hook, not the URLs. Defaults are omitted; unknown or hostile values fall back to defaults.
2. **Map clustering:** not built. v1 has ten pins on a pure-SVG map (ADR-0002); labels only show for the selected pin and a list alternative exists. Revisit when works exceed ~40 or pins visibly collide.
3. **Favourites:** `localStorage` key `persiana:favorites:v1`, value `{"v":1,"ids":[slugs]}`; read through `useSyncExternalStore` (server snapshot = empty → no hydration mismatch), `storage` event for other tabs, in-memory fallback when storage is blocked.
4. **Filters data:** province and period facets are derived (`src/lib/taxonomy.ts`) from the works' free-text fields. Unmatched text is not offered as a facet and nothing is invented.
## Consequences
Filtered listing pages are one HTML file per locale (state is client-side); filtered views are not separately indexable, which is intended (canonical = the unfiltered page).

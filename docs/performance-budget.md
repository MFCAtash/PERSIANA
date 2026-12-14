# Performance budget (recalibrated 2026-12-15)

Targets: Lighthouse Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 95 · Best Practices ≥ 95 · LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1

| Item | Long-term target | Regression ratchet (`perf-budget.json`) |
|---|---|---|
| Initial JS per page (gzip) | ≈ 150–170 KB | ≤ 185 KB |
| Initial CSS per page (gzip) | ≤ 45 KB | ≤ 65 KB |
| HTML per page (gzip) | ≤ 60 KB | ≤ 60 KB |
| Preloaded font | ≤ 175 KB | ≤ 175 KB |
| Hero image, mobile | ≈ 150 KB (AVIF/WebP) | ≤ 150 KB |
| Hero video, desktop | a few MB, lazy, poster mandatory | — |
| Fonts | subset fa+latin, font-display: swap, preload main font only | — |
| Heavy libs on Home | none without justification | — |

The bytes gate (`npm run perf:budget`, CI build job) enforces the **ratchet**: budgets sit ~4.5% above the
measured export so any regression fails while the long-term target is approached incrementally. Measured
2026-12-15 (13 pages, fa/en, incl. timeline/dynasties/compare/kings/empires): JS ≤ 177 KB, CSS ≤ 63 KB, HTML ≤ 45 KB, hero 7.3 KB.
The typed API client and its zod schemas were moved off the initial bundle (dynamic import in
`apps/web/src/lib/data/source.ts`) — about 32 KB gzip shaved off the default static build.
A2 (2026-12-14): `apps/web/scripts/perf-budget.mjs` now measures first-render transfer weight, so
`<script nomodule>` legacy polyfills (~38 KB gzip) are reported separately and excluded — no supported
browser (Chrome/Edge/Firefox 111+, Safari 16.4+) requests them. App-side, the `@persiana/ui` barrel no
longer leaks unused components into every page: consumers import per-component subpaths
(`@persiana/ui/components/*`), removing ~8 KB gzip of unused UI from the `/fa/` and `/fa/kings/` bundles.
A2b (2026-12-15): on-demand and below-the-fold UI is now code-split with `next/dynamic` (client
boundaries, `ssr: false`), so it is fetched after hydration instead of shipping in first-render JS:
- the **monitoring client** (`src/lib/monitoring/client.ts`) — the instrumentation shim only imports it
  when `NEXT_PUBLIC_VITALS_ENDPOINT` is set at build time, and the error boundaries import the reporter
  on demand; on the default build the whole module is a chunk the browser never requests (~4 KB off every page, no network change);
- the **search dialog** (`@persiana/ui` `SearchDialog`) — mounted only after the button opens it;
- the **lightbox** (`@persiana/ui` `Lightbox`) — mounted only after a thumbnail click (home + gallery);
- the home page **showcase** and **antique map** islands (`HomeShowcaseLazy`, `LazyHeritageMap`) and the
  work-detail map — loaded after hydration with a height-reserving placeholder.
Net effect: `/fa/` 184.2 → 172.8 KB, the shared floor 173.4 → 171.7 KB, the worst measured page
(`/fa/works/`) 184.2 → 177.0 KB. The framework floor (React DOM + the app-router client runtime) is
~137 KB of the total; the remaining path to the 170 KB target is the works-browser listing island
(SSR a static grid, hydrate filters on demand).

Protocol: Lighthouse CI = mean of 3 runs in Docker with fixed throttling; soft threshold in PR (warn < 85),
hard threshold on main/staging. History is stored; the trend goes into the Case Study.

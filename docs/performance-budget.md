# Performance budget (recalibrated 2026-12-14)

Targets: Lighthouse Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 95 · Best Practices ≥ 95 · LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1

| Item | Long-term target | Regression ratchet (`perf-budget.json`) |
|---|---|---|
| Initial JS per page (gzip) | ≈ 150–170 KB | ≤ 240 KB |
| Initial CSS per page (gzip) | ≤ 45 KB | ≤ 65 KB |
| HTML per page (gzip) | ≤ 60 KB | ≤ 60 KB |
| Preloaded font | ≤ 175 KB | ≤ 175 KB |
| Hero image, mobile | ≈ 150 KB (AVIF/WebP) | ≤ 150 KB |
| Hero video, desktop | a few MB, lazy, poster mandatory | — |
| Fonts | subset fa+latin, font-display: swap, preload main font only | — |
| Heavy libs on Home | none without justification | — |

The bytes gate (`npm run perf:budget`, CI build job) enforces the **ratchet**: budgets sit ~8% above the
measured export so any regression fails while the long-term target is approached incrementally. Measured
2026-12-14 (11 pages, fa/en, incl. timeline/dynasties/compare/kings/empires): JS ≤ 225 KB, CSS ≤ 63 KB, HTML ≤ 33 KB, hero 20.5 KB.
The typed API client and its zod schemas were moved off the initial bundle (dynamic import in
`apps/web/src/lib/data/source.ts`) — about 32 KB gzip shaved off the default static build.

Protocol: Lighthouse CI = mean of 3 runs in Docker with fixed throttling; soft threshold in PR (warn < 85),
hard threshold on main/staging. History is stored; the trend goes into the Case Study.

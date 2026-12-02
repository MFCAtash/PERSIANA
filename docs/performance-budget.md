# Performance budget (initial — recalibrate after the Phase 3 vertical slice)

Targets: Lighthouse Performance ≥ 90 · Accessibility ≥ 95 · SEO ≥ 95 · Best Practices ≥ 95 · LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1

| Item | Budget (initial) |
|---|---|
| Initial JS per page (compressed) | ≈ 150–170 KB |
| Hero image, mobile | ≈ 150 KB (AVIF/WebP) |
| Hero video, desktop | a few MB, lazy, poster mandatory |
| Fonts | subset fa+latin, font-display: swap, preload main font only |
| Heavy libs on Home | none without justification |

Protocol: Lighthouse CI = mean of 3 runs in Docker with fixed throttling; soft threshold in PR (warn < 85),
hard threshold on main/staging. History is stored; the trend goes into the Case Study.

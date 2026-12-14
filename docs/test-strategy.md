# Test strategy (summary of roadmap §11)

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest + RTL, Pytest | utils (normalizeFa), hooks, component logic, API services |
| Content | validate-content + unit tests | frontmatter schema, 14 sections, 250–400 words, ≥5 features, ≥3 facts, unique unesco_id, published⇒verified |
| Contract | Schemathesis on openapi.yaml | status codes, schemas, edge inputs, no 500 |
| Parity | custom script after seed | files ↔ DB counts, slugs, ids, verified/confidence |
| E2E | Playwright | nav, Persian search, URL filters, language switch, gallery, video, map + list, favorites, API-down degraded mode |
| a11y | axe-core | Storybook + Playwright |
| Visual | Playwright screenshots, Docker only | 5–6 key pages × fa/en × page theme × 2 breakpoints; animations off |
| Perf/SEO | Lighthouse CI | budgets |
| Links | check-links | offline in PR; nightly real check; allowlist; retries |

Coverage targets (proposal): shared-utils ≥ 90% lines / 85% branches · content scripts ≥ 85% · api ≥ 80%
(each endpoint ≥ 1 test) · web/ui logic ≥ 70% · ratchet gate (no drop > 2%).

## Current coverage (A7 + A7b, 2026-12-15)

The unit layer was extended to the previously unmeasured pure logic, and two e2e gaps were closed:

| Layer | Where | State |
|---|---|---|
| Unit | `apps/web/tests/*` (55 files, 341 tests) | web coverage **99.8% lines** / 92.2% branches (v8) |
| Unit | `packages/{ui,shared-utils,api-client,search}` | 134 / 12 / 14 / 9 tests |
| E2E | `e2e/{navigation,phase5,phase6,phase7,search,ux,a11y,work-and-map,royal,monitoring}.spec.ts` | royal archive + monitoring fail-closed added in A7 |
| Ratchet | `scripts/coverage-ratchet.mjs` + `coverage-baseline.json` | web/ui/shared-utils/api-client baselines locked |

Newly covered in A7: gallery/lightbox, restoration pair, poetry, SEO, narration, listing rows, royal
facts, slideshow timing, FLIP, story-variant, responsive resolvers, caravan routes, heading ids.
Added in A7b: the journal/work loaders (virtual filesystem + error paths), the listing engine's
remaining sorts/filters, typed favourite ids, the story-state store (blocked storage, cross-tab) and
the variant subscription, the royal accessors + loader guards, the content-root override, the
monitoring client defaults (env, window targets, beacon/keepalive-fetch, fail-closed) and the
responsive-manifest degradations.
User tests: round 1 (Phase 2, prototype), round 2 (end of Phase 7, staging), 3–5 people each.

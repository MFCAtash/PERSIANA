# Persiana front end — case study (DRAFT, v0.16.0)
> Status: structure and verifiable facts only. Every **[MEASURE]** placeholder is replaced by `npm run case-study:fill` from a real run (Lighthouse CI history, `perf:budget`, axe, coverage) before this is published. Nothing here claims a result that has not been measured.

## 1. The problem
A bilingual (Persian-first, RTL) cultural-heritage site that must feel authored, not templated, with no back end for v1 and strict honesty about sources: no unsourced claim, no unlicensed image on a public page.

## 2. Decisions that shaped it
- **Files as the source of truth (ADR-0001, ADR-0011):** content is MDX/YAML validated by Zod at build; the database (phase 8) will only be a derived index. A page is listed or indexed only when `published` + `verified` + sourced; the same policy covers works, journal articles and architecture descriptions.
- **Static export, one Design System:** Next.js App Router with `output: export`; tokens (JSON → CSS/Tailwind/TS) → `@persiana/ui` → pages; `npm run ds:audit` fails on any hand-written colour.
- **RTL first:** logical properties, `dir`/`lang` server-rendered per route group (ADR-0010), Amiri/Lateef self-hosted, digit localisation.
- **No network at runtime (`net:audit`), CSP with a documented path from report-only to enforce (ADR-0015).**
- **Pure-SVG map with an accessible list equivalent (ADR-0002); optional clustering from 24 pins (ADR-0016).**
- **Motion that never hides content:** reduced-motion respected, nothing hidden without JS, CLS budget tested.

## 3. What was built (counts from the repository at v0.15.0)
10 routes × 2 languages plus work pages, architecture element pages and a journal pipeline; 9 base components + 5 signature elements; global keyboard search over a static index; favourites; reading UX (scroll-spy contents, progress, print); ~35 unit/integration test files and 10 e2e specs; offline gates `static:check`, `ds:audit`, `net:audit`, `csp:test`, `links:audit`, `phase7:check`.

## 4. Results
| Metric | Target | Measured |
|---|---|---|
| Lighthouse performance / accessibility / SEO | ≥ 90 / ≥ 95 / ≥ 90 | 80 / 99 / 0 (worst of 1 runs on 1 URLs) |
| LCP / CLS / TBT | ≤ 2.5 s / ≤ 0.1 / ≤ 200 ms | 3 s / 0.02 / 50 ms (worst run) |
| JS per page | ≤ 175 KB | 0 KB transferred (Lighthouse, worst run) |
| axe violations | 0 | **[MEASURE]** |
| Unit coverage | thresholds in CI | lines 73.57% · branches 82.02% · functions 88.76% (apps/web logic) |

## 5. What went wrong and was fixed (from the changelog, all true)
Hook components missing `'use client'` would have broken `next build` (guarded by `static:check`); client components were missing message namespaces (guard test added); the schematic map outline was clipped at the south (found by a map test); 4 rendering defects found by reviewing 156 offline page views.

## 6. Limits stated honestly
Content verification and image licences are owner-gated; at the time of writing no work was publishable. English texts do not exist yet.

## 7. What I would do next
Phase 8 back end behind the existing contract (OpenAPI + MSW), phase 9 operations.

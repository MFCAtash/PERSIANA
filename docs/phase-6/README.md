# Phase 6 — Media and advanced interaction (v0.12.0)

Roadmap v6 §Phase 6 → what exists. Like phase 5, this is written but not yet installed, built or browser-tested (see `docs/phase-5/VERIFY.md`).

| Roadmap item | State | Where |
|---|---|---|
| Images without layout shift, credit + licence beside each image | components existed (Phase 3/5); **CLS ≤ 0.1 e2e on every page** added | `ResponsiveImage`, `GalleryGrid`, `e2e/phase6.spec.ts` |
| Custom Lightbox | done (Phase 4) and used on gallery + work pages | `packages/ui` `Lightbox` |
| Video with facade | component done and tested; **no video exists and no video schema yet** (see below) | `packages/ui` `VideoFacade`, `tests/phase6.test.tsx` |
| Timeline | component done; used on Architecture for inscription years (unverified metadata). Per-work timelines need verified dates | `Timeline`, `(editorial)/architecture` |
| Advanced filter + related works | filters done in 5.3; related works now scored (province 3, period 2, category 1, type 0.5) | `lib/related.ts`, work page |
| Motion: Arch Reveal, Page Transition | done; motion only under `prefers-reduced-motion: no-preference`; first paint never animated; without JS nothing hidden | `Reveal`, `PageTransition`, CSS block "Phase 6" |
| CSP Report-Only on staging | policy builder + audit + `_headers` writer, ADR-0015 | `scripts/csp.mjs`, `scripts/lib/csp.mjs`, `npm run csp:test` |
| Second user-test round | protocol written; **needs you and real testers** | `docs/phase-6/USER-TEST-2.md` |

## Fixed on the way
`@persiana/ui` had four hook-using components (`Dialog`, `Lightbox`, `Tabs`, `Tooltip`) without `'use client'`, re-exported through the barrel that Server Components import: `next build` would have failed. Now marked; `static:check` guards it for all files.

## Video: what is missing
`VideoFacade` takes a self-hosted `src`, a poster and a captions file. Before a page can show one you need: the video file + poster + WebVTT captions + credit/licence in the work's `media.yaml` (a `videos:` list and its Zod schema are not added because there is no asset to design against). Without captions the component prints a visible notice.

## Exit criteria (roadmap)
| Criterion | Status |
|---|---|
| No CLS | test written, **not run** |
| Every medium has credit + licence | gallery/lightbox show it; 81 images still "pending" |
| Performance budget | `npm run perf`, **not run** |
| Reports from the second user test | not started |

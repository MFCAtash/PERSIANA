# Front-end / UI / UX roadmap — where we are and what is next (v0.17.0)

Legend: ✔ done and verified · ◐ partly · ✘ not started · ⛔ blocked on owner input.
The tree is built and verified on the owner machine (see the header of `docs/STATUS.md`): build, type-check, tests and audits are green. Where a mark below says "written", read it as "written and built" unless the row says otherwise.

## Where the project is
Phases 0–4 complete; phase 5 (pages) and phase 6 (media/interaction + search/reading UX) **built and verified** — 171 static fa/en pages, `a11y:audit` 168 pages × 3 viewports / 0, `links:audit` 169/0, `perf:budget` PASS. The active work is the owner-blocked content/licence line plus the remaining DevOps/deploy steps (phases 8–11).

## A. Design System and components (packages/ui)
| Item | State |
|---|---|
| 9 base components, 5 signature elements, tokens (fa/en, dark/editorial) | ✔ |
| Timeline, VideoFacade | ✔ (stories + tests) |
| `'use client'` boundaries for hook components | ✔ (build blocker fixed, guarded) |
| Public Storybook | ◐ workflow `deploy-storybook.yml` written; needs project + tag |

## B. Pages (apps/web)
| Page | State |
|---|---|
| Home (hero, featured, map, intro, architecture, gallery strip, journal teaser) | ✔ |
| Works list (search, 4 filters, sort, pagination in URL) | ✔ |
| Work detail (facts, ToC, gallery+Lightbox, related, JSON-LD) | ✔ ; per-work timeline ◐ wired (meta.yaml `timeline:`), needs verified dates ⛔ |
| Architecture (periods derived, elements names only, inscription timeline) | ◐ element descriptions ⛔ |
| Explore (SVG map + list) | ✔ ; clustering written (ADR-0016), active from 24 pins |
| Gallery, Favourites, About, Contact, Privacy, Journal index, 404/500/Loading | ✔ ; texts are drafts ⛔ |
| Journal articles (detail route) | ✔ first verified article live in fa/en (10 works, 12 UNESCO sources) with reading time/progress, native share, reading comfort, code-drawn visual, per-locale OG, sitemap + smoke integration; further articles ⛔ need verified sourced texts |
| Architecture element pages | ◐ routes, derived "mentioned in" list, verified-description loader + Sources list done; sourced texts ⛔ |

## C. UX features
| Feature | State |
|---|---|
| Favourites (cross-tab, SSR-safe) | ✔ |
| Global search dialog (button + "/" key, keyboard, static index) | ✔ (6b) |
| ToC with scroll-spy; contents block on phones | ✔ (6b) |
| Reading progress, copy link, print stylesheet | ✔ (6b) |
| Reveal / page transition, reduced-motion safe | ✔ |
| Responsive 360–1920, RTL/LTR, touch ≥ 44 px | ✔ CSS · ✘ not yet seen in a browser |
| Video on pages | ◐ wiring done (media.yaml `videos:`); no video assets ⛔ |
| Section numbers inside articles (Phase 4 element) | ✔ work pages (rehype plugin, 0.14.0) |

## D. Quality gates
Unit + e2e (matrix, favourites, filters, lightbox, search, reading UX, CLS ≤ 0.1, no network), axe on every route, smoke, perf, CSP audit, DS audit, static check, visual baselines (after review) — all **written, not run**.

## E. Next steps in order
1. **Verify** (you run `verify:phase5` + `review:shots`; I fix what they show). 2. **Visual review** of the screenshots and adjust CSS. 3. **Baselines** in Docker. 4. Content (⛔) in parallel → ≥ 3 works READY. 5. Wire section numbers + video once assets exist. 6. **Phase 7**: Lighthouse, CSP enforce, Figma compare, deploy, v1.0.0 (`docs/release/RELEASE-CHECKLIST.md`).

## F. Phase 7 (v0.16.0) — see `docs/phase-7/README.md`
Numbered 7.0-7.12 with per-step state. New gates: `links:audit`, `sbom`, `journal:status`, `phase7:check`, `e2e:browsers`, `csp:enforce`. Release: `deploy-production.yml` (tag-triggered, gated). Owner conditions: `docs/phase-7/OWNER-DECISIONS.fa.md`.

## G. Measured progress (v0.17.0)
`npm run progress` -> `docs/PROGRESS.md`. Ordered remaining steps with owners: `docs/phase-7/NEXT-STEPS.fa.md`. Per-work research checklists: `npm run content:brief`.

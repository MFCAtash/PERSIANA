# Phase 7 — QA, performance, SEO, a11y, release of v1.0.0 (v0.16.0)

Legend: ✔ written and self-tested offline · ◐ written, needs a real run · ⛔ blocked on owner input · ✘ not possible without network/Figma/domain.
**Nothing in this phase has been run against a real build**: this environment has no network, so `npm install`, `tsc`, `next build`, Playwright, axe, Lighthouse and Docker could not run. What *was* run: every offline gate (`npm run phase7:check`) and the self-tests of the new tools.

| # | Step | State | Where / how |
|---|---|---|---|
| 7.0 | Close verification: install, doctor, first-run, `verify:phase5`, `review:shots`, Docker baselines | ✔ **one command written + dry-run tested** (`npm run phase7:run`) · ✘ the real run needs the owner machine | `STEP-7.0-RUNBOOK.fa.md`; sends back one zip |
| 7.1 | Full unit / integration / e2e + visual regression | ◐ tests exist (+ `architecture-model`, `cluster`); baselines need Docker | `npm test`, `npm run e2e`, `npm run e2e:docker -- --update` |
| 7.2 | Browser/device matrix; links, hreflang, canonical, sitemap audit; axe/Lighthouse on all pages | ✔ tool `links-audit` (self-tested, 9 planted errors found) · ◐ matrix + axe + Lighthouse need a run | `BROWSER-MATRIX.md`, `npm run links:audit`, `npm run e2e:browsers` |
| 7.3 | CSP enforce, dependency audit, SBOM | ✔ `sbom.mjs` (self-tested) + CI step; ◐ `csp:enforce` after a clean report-only period | `npm run sbom`, `npm run csp:enforce`, ADR-0015 |
| 7.4 | Figma ↔ output comparison | ⛔ needs the Figma file (step 2.6) | `FIGMA-COMPARE.md` (per-page table) |
| 7.5 | Domain, HTTPS, production deploy, v1.0.0 | ◐ workflow `deploy-production.yml` written · ⛔ domain/host decision | `DEPLOY-RUNBOOK.md` |
| 7.6 | Public Storybook, README, front-end case study | ✔ `case-study:fill` reads real Lighthouse/perf/coverage/e2e outputs into the case study (self-tested; leaves `[MEASURE]` where no data exists) · ◐ workflow `deploy-storybook.yml` needs project + tag | `npm run case-study:fill`, gate in `phase7:check` |
| 7.7 | Journal article route | ✔ index + installed article route + first verified article in fa/en (10 works, 12 UNESCO sources) with reading time/progress, native share, reading comfort, code-drawn visual, per-locale OG; further articles ⛔ need verified sourced texts | `JOURNAL.md`, `npm run journal:enable` |
| 7.8 | Architecture element descriptions | ✔ loader, policy, page, sources list, template; ⛔ sourced texts | `ARCHITECTURE-ELEMENTS.md` |
| 7.9 | Per-work timeline and video | ✔ already wired (0.14.0); ⛔ verified dates / video files | `TIMELINE-VIDEO-DATA.md` |
| 7.10 | English text per work | ✔ rules + glossary + gate; ⛔ approved Persian text first | `EN-TRANSLATION-GUIDE.md` |
| 7.11 | User test round 2 on staging | ⛔ needs a staging URL and testers | `docs/phase-6/USER-TEST-2.md` |
| 7.12 | Map clustering | ✔ pure algorithm + tests + wired in `ExploreMap`; **inactive below 24 pins** (10 works today → map unchanged) | ADR-0016 |

## What v0.16.0 added
- `npm run phase7:run` (`scripts/phase7-run.mjs`): the whole chain 7.0-7.3 + 7.6 in order (install, lint, typecheck, unit + coverage ratchet, build, smoke, links/hreflang/sitemap, perf, CSP, SBOM, npm audit, Storybook, Playwright + axe, Lighthouse CI, screenshots, case-study fill, gates). Never stops at the first failure (`--stop` to change), options `--quick --browsers --docker --only= --dry-run`. Output: `docs/phase-7/phase7-return-pack.zip`.
- `npm run case-study:fill` (`scripts/case-study-fill.mjs`): fills the Results table only from real outputs (`.lighthouseci/lhr-*.json`, `docs/phase-3/perf-report.md`, `apps/web/coverage/coverage-summary.json`, e2e status). Worst run is reported, not the average; a failed e2e never produces an axe claim.
- `phase7:check` gained gates: Lighthouse thresholds per run (perf >= 90, a11y >= 95, LCP <= 2.5 s, CLS <= 0.1, TBT <= 200 ms), coverage baseline, Storybook build, case study with no `[MEASURE]`.
- Self-tests: `test-case-study-fill.mjs` (it caught a real bug: CLS 0.04 was shown as 0). Everything runs offline; the *real* run still needs the owner machine.

## What cannot be done by code (and was not faked)
7.4 needs the Figma file; 7.7 has its first verified article and awaits further sourced/verified texts; 7.8-7.10 still need sourced/verified text and video files (no content was invented); 7.11 needs a staging URL and testers; the real numbers for 7.1-7.3 and 7.6 need the install + build + browser run above.

## One command for the state of all gates
`npm run phase7:check` — PASS / FAIL / SKIP table. `FAIL [owner]` = waiting for owner action (content, licences, lockfile); `SKIP` = needs install/build/browser. It never prints a fake PASS.

## Owner conditions (release is impossible without them)
See `OWNER-DECISIONS.fa.md`: ≥ 3 verified works, 81 image licences, About/Privacy/Contact approval + contact address, domain and host.

## UI / design additions in this version
Journal index with cards, article page (contents + reading progress + print + sources list), architecture element page that renders a verified description with a visible sources list, map cluster bubble (focusable, announces its count), `Sources` component. All CSS uses tokens only (`ds:audit` = 0).

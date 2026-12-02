# PERSIANA — میراث پارسی
Persian cultural-heritage website (Persian first, English second). Front-end only for v1.0.0. Pilot: 10 UNESCO works.
**Version 0.16.0 · Phases 5-6b written, phase 7 tooling written and self-tested offline (nothing installed/built/browser-run yet; start with `npm run phase7:run`, see `docs/phase-7/STEP-7.0-RUNBOOK.fa.md`) · earlier: Phase 3 written (API client + MSW, static search, Storybook, Playwright, CI, preview deploy, image pipeline) (Next.js monorepo, next-intl, content layer; run `npm install` first) · Phase 0 done as far as possible without owner input · Phase 2 (design) developed through 2.11; Figma file and user test are owner steps.** Status: `docs/STATUS.md`.

## Fonts
Amiri (Persian display + reading) and Lateef (Persian UI), SIL OFL. Latin: Inter + Playfair Display. See `packages/fonts/README.md`.

## Quick start
Prerequisites: `docs/phase-0/PREREQUISITES.md` (Node 22, Python 3.10+, git).
```bash
pip install -r requirements.txt
npm run design:build && npm run design:check
npm run env:check:write       # reachability of npm/GitHub/fonts/Figma/CDN/hosts
npm run phase0:check          # what is still open in Phase 0
```

## Design deliverables (Phase 2)
`design/pages/index.html` (9 pages × fa/en) · `design/wireframes/wireframes.html` · `design/prototype/index.html` · `design/components/*.html` · `docs/design/11-design-review-gate.md`

## Web app (Phase 3)
`apps/web` — see `docs/phase-3/README.md`. `npm install` · `npm run dev` · `npm run build`.

## Layout
`docs/` roadmap, PRD, ADRs, design docs · `packages/design-tokens` · `packages/fonts` · `packages/ui/svg-library` · `design/` brand, components, moodboard, Figma · `content/heritage/<slug>/` texts + media · `scripts/` tools · `deploy/` host templates.

## Open items (owner)
F1/F2 files · photo licences · run `env:check` · confirm host + domain. See `docs/phase-0/phase0-exit-check.md`.
Licence/credits: `NOTICE.md`. Contributing: `CONTRIBUTING.md`.

## Phase 7 (release tooling)
`docs/phase-7/README.md` (steps 7.0-7.12) · `npm run phase7:run` (whole verification chain, one zip back) · `npm run phase7:check` (all gates) · `npm run case-study:fill` · `npm run links:audit` · `npm run sbom` · `npm run journal:status` · owner conditions: `docs/phase-7/OWNER-DECISIONS.fa.md` · front-end case study draft: `docs/case-study/`.

# PERSIANA — میراث پارسی
Persian cultural-heritage website (Persian first, English second). Front-end only for v1.0.0. Pilot: 10 UNESCO works.
**Version 0.17.0 — built and verified on the owner machine (2026-12-15, branch `release/p0-hygiene`): `typecheck` 0 errors, 510 JS tests (web 341, ui 134, api-client 14, shared-utils 12, search 9; web coverage 99.8% lines), `a11y:audit` 166 pages / 0 axe violations, `links:audit` 167/0, `smoke` 62/0, `static:check` 253/0, `build` OK (167 static fa/en pages), `perf:budget` PASS against the 185 KB JS ratchet (`/fa/` 172.8). Stack: Next.js 16 monorepo (App Router, fully static export, next-intl, a static content layer, the `@persiana/ui` design system). `npm install`, then `npm run dev` / `npm run build`.** Open and owner-blocked: English royal prose + work bodies (0/10 published), image licences (0/81 verified), fixed pages/email/domain, Figma + user test, Cloudflare deploy target. Status: `docs/STATUS.md`; audit snapshot: `docs/PROJECT-AUDIT.fa.md`.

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

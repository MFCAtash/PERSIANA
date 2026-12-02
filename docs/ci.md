# CI/CD overview (Phase 3)
| Workflow | When | What |
|---|---|---|
| `ci.yml` | push to main, every PR | **quality** (tokens + contrast, ui.css sync, content/API contracts, lint, typecheck, unit tests with coverage thresholds, coverage ratchet, design gate) → **build** (static export, perf budget, artifact) → **e2e** (Playwright in the pinned image: navigation, search, work/map, axe; visual only if baselines are committed) → **lighthouse** (PR warn / main fail) |
| `security.yml` | PR, main, weekly | `npm audit` (high for runtime deps, critical for dev), gitleaks secret scan, dependency review |
| `deploy-preview.yml` | PR | preview on Cloudflare Pages (`pr-<n>` branch), noindex headers, URL comment. Needs variables `DEPLOY_TARGET=cloudflare`, `CF_PAGES_PROJECT` and secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (not for forks) |
| `deploy-staging.yml` | push to main | same project, branch `staging` (noindex) |
| `phase0-checks.yml` | push/PR | informational Phase 0 status |
`dependabot.yml` groups Next/React, Storybook and test tooling.
## Thresholds
Unit coverage (lines/branches): shared-utils 90/85, search 90/85, api-client 80/70, ui 70/60, web logic 70/60; ratchet: no metric may drop by more than 2 points (`coverage-baseline.json`, update with `node scripts/coverage-ratchet.mjs --update` after a reviewed change).
## One-time setup
1. `npm install` → commit `package-lock.json` (CI uses `npm ci`).  2. `npx msw init apps/web/public --save` (dev mocks).  3. After the first green build: `node scripts/coverage-ratchet.mjs --update`; `sh scripts/e2e-docker.sh --update` and commit `apps/web/e2e/__screenshots__` after reviewing the images.  4. Set the repository variables/secrets above only when ADR-0009 is accepted.
Match `PLAYWRIGHT_TAG` (ci.yml, Dockerfile) to the installed `@playwright/test` version.

# Phase 3 — frontend foundation & vertical slice (v0.9.0)
## Delivered (roadmap 3.1–3.11)
| Step | Where |
|---|---|
| 3.1 Monorepo | npm workspaces: `apps/web`, `packages/{design-tokens,fonts,ui,shared-utils,api-client,search}` |
| 3.2 Tokens + fonts | root layouts import `tokens.css` + `ui.css`; `<html data-theme>` server-rendered (ADR-0010) |
| 3.3 i18n | next-intl `/fa` (RTL) `/en` (LTR), no middleware |
| 3.4 Content layer | Zod, loader, MDX/MD, validators (ADR-0011) |
| 3.5 API client + MSW + adapter | `packages/api-client`, `apps/web/src/lib/data/source.ts` (ADR-0012) |
| 3.6 Static search + GeoJSON | `packages/search`, `scripts/build-search-docs.ts`, `WorksBrowser` |
| 3.7 Storybook + component tests | `packages/ui/.storybook`, `src/stories`, `tests/*.test.tsx` (RTL + axe) |
| 3.8 Playwright | `apps/web/e2e/*.spec.ts`, `playwright.config.ts`, `docker/playwright.Dockerfile`, `scripts/e2e-docker.sh` |
| 3.9 CI | `.github/workflows/*`, `lighthouserc.*.json`, `docs/ci.md` |
| 3.10 Preview deploy | `deploy-preview.yml`, `deploy-staging.yml`, `deploy/cloudflare-pages/*` |
| 3.11 Slice + budget | image pipeline, `<ResponsiveImage>`, JSON-LD, OG, `perf-budget.json`, ADR-0013 |
## First run (needs network; dependencies are NOT installed in this delivery)
```bash
npm install                      # commit package-lock.json
npx msw init apps/web/public --save
npm run tokens:build && npm run ui:css && npm run api:fixtures
npm run content:validate && npm run api:contract
npm run dev                      # /fa/  /en/        (apps/web/.env.example → .env.local)
npm run lint && npm run typecheck && npm test
npm run build && npm run perf    # out/ + budget table
npm run storybook                # http://localhost:6006
npm run e2e                      # needs `npm run build` first; browsers: npx playwright install chromium
npm run e2e:docker -- --update   # visual baselines (Docker), review before commit
```
## Verified offline in the delivery environment
Python: content validator (10 works, 0 errors), fixtures 12/12, **OpenAPI contract** (5 fixtures valid + 4 rejection self-tests), workflows/YAML/JSON syntax. Node (compiled with tsc + a Vitest shim): shared-utils 12/12, **search 9/9**, map 3/3; coverage ratchet pass/fail paths; perf-budget pass/fail paths; **sharp image pipeline on a real photo**; message parity (74 keys); TypeScript syntax of all sources.
## NOT verified (no network → no Next/React/Zod/MSW/Storybook/Playwright installed)
`next build`, ESLint, Vitest suites that import those packages (api-client, web, ui), Storybook, Playwright runs and visual baselines (none exist yet), Lighthouse, the preview deploy. Expect small first-run fixes; send the error output.
## Pages
`/{fa,en}/` home · `/works/` (search + filter) · `/works/<slug>/` ×10 · `/explore/` · `404.html`. All `noindex` until `npm run content:release` passes and `NEXT_PUBLIC_ALLOW_INDEXING=true`.
## Exit criteria (roadmap)
Slice renders in both languages ✔ (written) · performance budget defined + measured on first build ⏳ · no backend dependency ✔.

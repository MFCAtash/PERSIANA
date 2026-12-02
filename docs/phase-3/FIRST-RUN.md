# First run — steps A and B

Nothing in Phase 3 or Phase 4 has been executed with real `npm install` yet (the authoring environment had no network). This guide is the shortest path from "files on disk" to "green build".

## Fast path
```bash
npm run doctor           # preflight: Node, Python + packages, git, Docker, gh, disk, npm registry reachable
npm run first-run        # A0–A6: doctor → install → msw → tokens/css/fixtures → lint/typecheck/test → build → smoke audit → perf
npm run first-run:b      # same + B: storybook build, Playwright browsers, e2e, coverage baseline
npm run first-run:docker # same + B9 visual baselines in Docker (slow; review images before committing)
```
It stops at the first failing step (later steps depend on it) and writes **`docs/phase-3/first-run-report.md`** (your home path is scrubbed). Send that file back. `--keep-going` runs everything regardless.

Requirements: Node ≥ 20.9 (22 recommended, `.nvmrc`), Python ≥ 3.12 (`pip install -r requirements.txt`), Docker only for visual baselines.

Already verified without npm (so they should pass for you too): `tokens:build`, `tokens:contrast`, `ui:css`, `api:fixtures`, `api:contract`, `content:validate`.

### What the smoke audit checks (`npm run smoke`, after `npm run build`)
For `/fa` and `/en`: home, works, explore and every pilot work page — `lang`/`dir`, fixed `data-theme` (dark vs editorial), exactly one `<h1>`, non-empty `<title>`, `noindex` while content is unverified, no `undefined`/`NaN`/`[object Object]` in visible text, and every local link/image/script/stylesheet target exists in the export. It replaces the "open /fa/ and /en/ and look" check with a repeatable one (you should still look). It also runs in CI after the build.

## Step A (manual equivalents)
| # | Command | Expect |
|---|---|---|
| A1 | `npm install` | creates `package-lock.json` → **commit it** (CI uses `npm ci`) |
| A2 | `npx msw init apps/web/public --save` | creates `public/mockServiceWorker.js` → commit |
| A3 | `npm run tokens:build && npm run ui:css && npm run api:fixtures` | `tokens.css`, `ui.css`, fixtures regenerate with no diff beyond timestamps |
| A4 | `npm run dev` | open `/fa/` and `/en/`: header, theme per route, work pages, search, map |
| A5 | `npm run lint && npm run typecheck && npm test` | ui package now has ~90 more tests (components, signature, axe) |
| A6 | `npm run build && npm run smoke && npm run perf` | static export in `apps/web/out`; smoke audit; perf budget check |

## Step B
| # | Command | Notes |
|---|---|---|
| B8 | `npm run build-storybook` then `npm run storybook` | every story runs axe with `test: 'error'`; toggle Theme × Direction in the toolbar |
| B8 | `npm run e2e` | Playwright; first run needs `npx playwright install --with-deps chromium` |
| B9 | `sh scripts/e2e-docker.sh --update` | creates visual baselines in the pinned Playwright image. **Review the images in git before committing** |
| B10 | `node scripts/coverage-ratchet.mjs --update` | after `npm test` is green; commit `coverage-baseline.json`. CI then fails if any metric drops by more than 2 points |
| B11 | Cloudflare Pages | see below |

## Definition of done for this step
`npm run first-run:b` ends with 0 failing steps · `/fa/` and `/en/` look right in `npm run dev` · `package-lock.json`, `mockServiceWorker.js`, `coverage-baseline.json` and (after review) the visual baselines are committed · a PR shows a preview URL comment.

## B11 — Cloudflare Pages previews (ADR-0009)
Decide first with `npm run env:check` from your own network (and one inside the target audience); the ADR stays "proposed" until that report exists.
1. Cloudflare dashboard → Workers & Pages → create a **Pages project** (direct upload; the workflow deploys with wrangler). Note the project name.
2. Create an API token with permission *Account → Cloudflare Pages → Edit*; copy the Account ID.
3. Fastest: `CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… CF_PAGES_PROJECT=<name> npm run cf:setup -- --repo owner/name` (needs the GitHub CLI; secrets go through stdin, never to disk). By hand: GitHub → Settings → Secrets and variables → Actions:
   - Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
   - Variables: `DEPLOY_TARGET=cloudflare`, `CF_PAGES_PROJECT=<project name>`
4. Open any PR → `deploy-preview.yml` builds, copies `_headers`/`_redirects`, adds `X-Robots-Tag: noindex`, deploys to `pr-<n>.<project>.pages.dev` and comments the URL.
5. Check: `curl -I https://pr-1.<project>.pages.dev/fa/` shows the CSP-Report-Only and cache headers; open on mobile data and Wi-Fi. Then set ADR-0009 to "accepted" and update `docs/DEVOPS.md`.

## Likely first-run issues (and the fix)
- **Peer-dependency warnings** (React 19 / Next 16 / Storybook 9): `npm install --legacy-peer-deps` only if a real conflict blocks install; report it instead of hiding it.
- **`next build` type errors in `apps/web`**: expected on first contact; send the report.
- **Storybook fonts missing**: `npm run fonts:sync` then restart.
- **Visual diffs on a non-Docker machine**: ignore; baselines are only valid from the Docker image.

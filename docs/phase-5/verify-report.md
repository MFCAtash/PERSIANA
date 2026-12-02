# Phase 5 verification report
Generated: 2026-12-02T23:09:27.461Z · node v24.21.0 · mode: full

**13 passed, 3 failed, 0 skipped**

| Step | Status | Time |
|---|---|---|
| Offline cross-check (imports, exports, message keys, CSS classes) (`static`) | PASS | 0s |
| Design-System-only audit (no hand-written colours/classes) (`ds`) | PASS | 0s |
| No outbound network (source) (`net-src`) | PASS | 0s |
| CSP helpers unit tests (`csp`) | PASS | 0s |
| Environment preflight (`doctor`) | FAIL | 4s |
| Tokens up to date + contrast gate (`tokens`) | PASS | 1s |
| Lint (`lint`) | PASS | 13s |
| Typecheck (`typecheck`) | PASS | 8s |
| Unit tests (Vitest, all workspaces) (`test`) | PASS | 11s |
| Coverage ratchet (`coverage`) | PASS | 0s |
| Build static export (prebuild: validate content, assets, images, search index) (`build`) | PASS | 345s |
| Smoke audit of the export (lang/dir/theme/h1/robots/sitemap/links) (`smoke`) | PASS | 0s |
| CSP audit of the export (inline script hashes vs host limits) (`csp-audit`) | PASS | 0s |
| No outbound network (export) (`net-out`) | PASS | 0s |
| Performance budget (bytes) (`perf`) | FAIL | 1s |
| Playwright e2e + axe (every route, fa/en) (`e2e`) | FAIL | 6s |

## ✘ doctor — Environment preflight
```
> persiana@0.17.0 doctor
> node scripts/doctor.mjs

✔ Node ≥ 20.9 (22 recommended, .nvmrc) — v24.21.0
✔ npm — 11.19.0
✔ Python ≥ 3.12 (fixtures, contract checks) — Python 3.13.5
✘ Python packages (pip install -r requirements.txt) — missing
    → pip install -r requirements.txt
✔ git — git version 2.49.0.windows.1
✔ Docker (visual baselines, step B9) — Docker version 29.8.1, build 4a63305
! Docker daemon running — not reachable
    → Start Docker Desktop / the service.
✔ GitHub CLI (setup-cloudflare.mjs can set secrets for you) — gh version 2.104.0 (2026-11-12)
✔ package-lock.json present (CI uses npm ci) — yes
✔ node_modules installed — yes
✔ Free disk ≥ 3 GB — 16.5 GB
✔ configured npm registry reachable — https://registry.npmjs.org/ → HTTP 200

1 required check(s) failed — fix them, then run npm run first-run.
(node:13824) [DEP0190] DeprecationWarning: Passing args to a child process with shell option true can lead to security vulnerabilities, as the arguments are not escaped, only concatenated.
(Use `node --trace-deprecation ...` to show where the warning was created)
```

## ✘ perf — Performance budget (bytes)
```
> persiana@0.17.0 perf
> npm run perf:budget -w @persiana/web


> @persiana/web@0.1.0 perf:budget
> node scripts/perf-budget.mjs

✘ /fa/                       JS 239.7/170KB  CSS 30.2/45KB  HTML 21.7/60KB  fonts 0/175KB  hero 20.5/150KB
✘ /en/                       JS 239.7/170KB  CSS 30.2/45KB  HTML 20.3/60KB  fonts 0/175KB  hero 20.5/150KB
✘ /fa/works/                 JS 243.1/170KB  CSS 30.2/45KB  HTML 20.9/60KB  fonts 0/175KB  hero 20.5/150KB
✘ /fa/works/persepolis/      JS 240.9/170KB  CSS 30.2/45KB  HTML 25.5/60KB  fonts 0/175KB  hero 20.5/150KB
✘ /en/works/persepolis/      JS 240.9/170KB  CSS 30.2/45KB  HTML 19.5/60KB  fonts 0/175KB  hero 20.5/150KB
✘ /fa/explore/               JS 239.5/170KB  CSS 30.2/45KB  HTML 12/60KB  fonts 0/175KB  hero 0/150KB
PERF BUDGET FAIL (6)
npm error Lifecycle script `perf:budget` failed with error:
npm error code 1
npm error path C:\Users\atash\Desktop\2026.2027\persiana\apps\web
npm error workspace @persiana/web@0.1.0
npm error location C:\Users\atash\Desktop\2026.2027\persiana\apps\web
npm error command failed
npm error command C:\Windows\system32\cmd.exe /d /s /c node scripts/perf-budget.mjs
```

## ✘ e2e — Playwright e2e + axe (every route, fa/en)
```
TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"
    at eval (<anonymous>:1:1)
::error ::TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"%0A    at eval (<anonymous>:1:1)

TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"
    at eval (<anonymous>:1:1)
::error ::TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"%0A    at eval (<anonymous>:1:1)

TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"
    at eval (<anonymous>:1:1)
::error ::TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"%0A    at eval (<anonymous>:1:1)

TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"
    at eval (<anonymous>:1:1)
::error ::TypeError: Module "file:///C:/Users/atash/Desktop/2026.2027/persiana/apps/web/src/lib/routes.json" needs an import attribute of "type: json"%0A    at eval (<anonymous>:1:1)


::notice title=🎭 Playwright Run Summary::
npm error Lifecycle script `test:e2e` failed with error:
npm error code 1
npm error path C:\Users\atash\Desktop\2026.2027\persiana\apps\web
npm error workspace @persiana/web@0.1.0
npm error location C:\Users\atash\Desktop\2026.2027\persiana\apps\web
npm error command failed
npm error command C:\Windows\system32\cmd.exe /d /s /c playwright test
```

Send this file back for triage. Visual review (screenshots) is a separate step: `npm run review:shots`.

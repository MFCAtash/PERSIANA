# Phase 7 run report

Date: 2026-12-10T12:12:14.951Z · Node v24.21.0 · win32/x64 · lockfile: yes

**1 passed · 1 failed · 0 skipped**

| Step | Id | What | Result | Time |
|---|---|---|---|---|
| 7.1 | `e2e` | Playwright e2e + axe on every route, fa/en | FAIL | 68s |
| 7.6 | `casestudy` | Fill measured numbers into the case study (only where data exists) | PASS | 0s |

## ✘ e2e — Playwright e2e + axe on every route, fa/en (last 60 lines)
```
> persiana@0.17.0 e2e
> npm run test:e2e -w @persiana/web


> @persiana/web@0.1.0 test:e2e
> npx playwright test

::error ::Error: Timed out waiting 60000ms from config.webServer.
::notice title=🎭 Playwright Run Summary::
[truthful] total=0 passed=0 failed=0 skipped=0 pwStatus=failed => exit 0

npm error Lifecycle script `test:e2e` failed with error:
npm error code 1
npm error path <repo>\apps\web
npm error workspace @persiana/web@0.1.0
npm error location <repo>\apps\web
npm error command failed
npm error command C:\Windows\system32\cmd.exe /d /s /c npx playwright test
```

Send the whole `phase7-return-pack.zip`. Do not guess at causes: the first failing step usually explains the later ones.

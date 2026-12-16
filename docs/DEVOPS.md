# DevOps

Environments, pipeline and operations. The operative, command-level runbook (Persian) is
[`docs/phase-9/DEVOPS.fa.md`](phase-9/DEVOPS.fa.md); deployment specifics are in
[`docs/phase-7/DEPLOY-RUNBOOK.md`](phase-7/DEPLOY-RUNBOOK.md), the staging rehearsal in
[`docs/phase-8/STAGING.fa.md`](phase-8/STAGING.fa.md) and monitoring in
[`docs/MONITORING.fa.md`](MONITORING.fa.md).

## Environments
local (docker compose) · preview (per PR) · staging (main) · production (tag, manual approval)

## Pipeline
PR: lint → typecheck → unit+coverage → validate-content → storybook+a11y → contract+parity → e2e → visual → lighthouse (soft) → security scan → build+SBOM
main → staging: deploy, smoke, lighthouse (hard)
tag vX.Y.Z → promote same image → approval → production → smoke

## Decisions (owner)
Git/CI/runner: GitHub + GitHub Actions (hosted runners) — proposed, confirm with `npm run env:check`.
Registry: GitHub Container Registry (phase 9). Hosting (v1.0.0, static): **Cloudflare Pages — proposed**
(ADR-0009); fallback VPS + Nginx (`deploy/nginx/persiana.conf`). API: container from `apps/api/Dockerfile`,
either the file repository or, with `compose.prod.yml`, PostgreSQL/PostGIS + Nginx (`deploy/nginx/api-proxy.conf`).
Domain/DNS/CDN: **not chosen yet — owner decision**. Monthly cost: domain only (≈ one yearly renewal); hosting free tier.
Phase 0 environment test: `npm run env:check`.

## Operations
Healthcheck: `GET /health`, `/health/ready` · Monitoring: uptime probe + optional alert webhook (`docs/MONITORING.fa.md`).
Backup: content tree + SHA-256 manifest, 7 daily + 4 weekly retention, optional `pg_dump` in the same slot
(`npm run backup`). Restore: verify-first, non-destructive replace (`npm run restore`). Restore drill before launch
(RPO ≤ 24 h, RTO ≤ 2 h). Rollback: redeploy the previous tag through the same production gate (`npm run rollback`);
backward-compatible migrations. Secrets: environment secrets / SOPS, `.env.example` in repo.
Security: CSP enforced (ADR-0015/0017), dependency audit + pip-audit, secret scan, SBOM, Trivy image scan.

## Operation tooling (implemented, tested offline)
Every script below runs with no Docker daemon, no database and no cloud account; `npm run ops:test` and
`npm run selftest:tools` cover them.

| Task | Command | Test |
|---|---|---|
| Content/DB backup + rotation | `npm run backup` (`--dry-run`, `--json`, `--require-db`) | `scripts/test-backup.mjs` (12) |
| Restore + verify | `npm run restore -- --from=… [--verify-only\|--force\|--restore-db]` | same |
| Release rollback | `npm run rollback` (`--list`, `--to=`, `--execute`) | `scripts/test-rollback.mjs` (6) |
| Uptime + webhook alert | `node scripts/uptime-check.mjs --webhook=…` | `scripts/test-uptime.mjs` |
| Production stack (postgis+api+nginx) | `docker compose -f compose.prod.yml config` | `scripts/test-compose.mjs` (9) |
| Workflow validation (all files) | `npm run workflows:test` | itself (9) |
| Container image scan | `.github/workflows/container-scan.yml` | never run (needs a daemon; no remote) |
| Release-readiness report | `npm run release:readiness` | `scripts/test-release-readiness.py` (6) |

## Still blocked on the outside (not done — honestly)
No git remote, no Cloudflare account/token, no domain, Docker daemon offline: **no workflow, image or compose
stack in this repository has actually run.** See the table at the end of `docs/phase-9/DEVOPS.fa.md`.

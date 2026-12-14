# DEVOPS (skeleton v0.1 — details in roadmap §10.5 and §23)

## Environments
local (docker compose) · preview (per PR) · staging (main) · production (tag, manual approval)

## Pipeline
PR: lint → typecheck → unit+coverage → validate-content → storybook+a11y → contract+parity → e2e → visual → lighthouse (soft) → security scan → build+SBOM
main → staging: deploy, smoke, lighthouse (hard)
tag vX.Y.Z → promote same image → approval → production → smoke

## Decisions (fill after Phase 0 — TODO(you))
Git/CI/runner: GitHub + GitHub Actions (hosted runners) — proposed, confirm with `npm run env:check`   Registry: GitHub Container Registry (Phase 9)
Hosting (v1.0.0, static): **Cloudflare Pages — proposed** (ADR-0009); fallback VPS + Nginx (`deploy/nginx/persiana.conf`)
Domain/DNS/CDN: **not chosen yet — owner decision**   Monthly cost: domain only (≈ one yearly renewal); hosting free tier
Phase 0 environment test: `npm run env:check` (roadmap §18 item "practical access to npm, GitHub, CDN, hosts, DNS")

## Operations
Healthcheck: GET /health, /health/ready · Backup: daily pg_dump, 7 daily + 4 weekly, encrypted off-site
Restore drill before launch (RPO ≤ 24h, RTO ≤ 2h) · Rollback: redeploy previous tag; backward-compatible migrations
Secrets: environment secrets / SOPS, .env.example in repo · Monitoring: uptime + disk/TLS/backup alerts
Runbook: docs/deployment/runbook.md · Security: CSP enforced (`Content-Security-Policy`, ADR-0015/0017), dependency audit, secret scan, SBOM.

# 7.5 Domain, HTTPS, production deploy, v1.0.0

## Decisions needed from the owner
1. **Domain** (registrar, DNS provider). 2. **Host** — the workflows assume Cloudflare Pages (static, free HTTPS, `_headers`/`_redirects`). Any static host works; then replace the `wrangler` step.

## One-time setup (Cloudflare Pages)
1. Create a Pages project (direct upload). `vars.CF_PAGES_PROJECT` = its name; secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (script: `npm run cf:setup`).
2. GitHub **Environments**: `staging` and `production`; add required reviewers to `production`.
3. Repository variables: `DEPLOY_TARGET=cloudflare`, `PRODUCTION_SITE_URL=https://<domain>`, `CONTACT_EMAIL=<address>`, optional `CF_STORYBOOK_PROJECT`.
4. Attach the custom domain in Pages; add the DNS record it shows; HTTPS certificate is automatic. Redirect `www` ↔ apex in one direction only.

## Release procedure
1. `npm run phase7:check` and `docs/release/RELEASE-CHECKLIST.md` — every box ticked with evidence.
2. Update `CHANGELOG.md`; set version `1.0.0` in `package.json`; commit.
3. `git tag v1.0.0 && git push origin v1.0.0` → workflow **deploy-production**: content gates (`content-queue --mvp` plus `content:release --gate=$CONTENT_GATE`; `CONTENT_GATE` is a repository variable, `release` by default or `mvp` for the phase-5 criterion), build with `NEXT_PUBLIC_ALLOW_INDEXING=true`, export audits (`links-audit --indexing`, `net-audit`, `ds-audit`, `smoke`), CSP **enforce**, refuses to publish if an `X-Robots-Tag` line is present or if `.well-known/security.txt` still has `example.org`, SBOM, then deploy (needs approval on the `production` environment). The `_redirects`/`_headers`/`security.txt` assembly is one step (`node scripts/deploy-assets.mjs`), shared with preview and staging.
4. After deploy: `curl -I https://<domain>/fa/` shows CSP (enforce), nosniff, referrer-policy, frame-ancestors; open one page of each type; submit `sitemap.xml` in the search consoles.

## Rollback
Cloudflare Pages keeps every deployment: promote the previous one in the dashboard (seconds), or re-run the workflow on the previous tag. A bad release is fixed forward with a new patch tag.

## What this does NOT cover (phase 9)
Monitoring/alerting, backups, runner/registry replacement. The static site has no state to back up beyond the git repository. The read-only API can be self-hosted for staging with `compose.staging.yml` (file repository); the full local round-trip is already proven in `docs/phase-8/STAGING.fa.md`.

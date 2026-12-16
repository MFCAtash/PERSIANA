# آمادگی اتصال و استقرار (تولید خودکار)

اجرا: `npm run deploy:preflight` · نسخهٔ ماشینی: `npm run deploy:preflight -- --json` · تاریخ: 2026-12-16T11:53:51.311Z

**NO-GO** — 7 سالم · 8 ناموفق · 1 هشدار · 2 رد‌شده (از 18)

| گروه | بررسی | وضعیت | توضیح | راه‌حل |
|---|---|---|---|---|
| repo | git remote | ⛔ | no remote configured | git remote add origin <url>  (or `gh repo create --source=. --push`) |
| repo | working tree | ⚠️ | uncommitted changes | commit or stash before tagging a release |
| tools | Node.js ≥ 20 | ✅ | v24.21.0 |  |
| tools | Python 3 ≥ 3.10 | ✅ | 3.13.5 |  |
| tools | docker + compose | ✅ | CLI present |  |
| tools | Docker daemon | ⛔ | not reachable | start Docker Desktop (or the docker service); the image build and compose stack need it |
| tools | GitHub CLI (authenticated) | ✅ | ready |  |
| deploy | DEPLOY_TARGET | ⛔ | unset | set the repository variable DEPLOY_TARGET=cloudflare (the deploy jobs only run then) |
| deploy | CLOUDFLARE_API_TOKEN | ⛔ | missing | gh secret set CLOUDFLARE_API_TOKEN  (see docs/phase-9/DEPLOY-CONNECT.fa.md) |
| deploy | CLOUDFLARE_ACCOUNT_ID | ⛔ | missing | gh secret set CLOUDFLARE_ACCOUNT_ID  (see docs/phase-9/DEPLOY-CONNECT.fa.md) |
| deploy | CF_PAGES_PROJECT | ⛔ | missing | gh secret set CF_PAGES_PROJECT  (see docs/phase-9/DEPLOY-CONNECT.fa.md) |
| host | PRODUCTION_SITE_URL | ⛔ | empty | set the repository variable to the final https origin, e.g. https://persiana.example  (not example.org) |
| host | CONTACT_EMAIL | ⛔ | empty | set the repository variable to a monitored disclosure address (security.txt uses it) |
| assets | security.txt placeholders | ✅ | template only — production fills Contact/Canonical | the production job fails if placeholders are still shipped |
| compose | compose.prod.yml | ✅ | valid |  |
| compose | compose.staging.yml | ✅ | valid |  |
| online | DNS resolves the site | ⏭️ | run with --online |  |
| online | API readiness | ⏭️ | run with --online |  |

## اقدام‌های بعدی (به ترتیب)

1. git remote add origin <url>  (or `gh repo create --source=. --push`)
2. start Docker Desktop (or the docker service); the image build and compose stack need it
3. set the repository variable DEPLOY_TARGET=cloudflare (the deploy jobs only run then)
4. gh secret set CLOUDFLARE_API_TOKEN  (see docs/phase-9/DEPLOY-CONNECT.fa.md)
5. gh secret set CLOUDFLARE_ACCOUNT_ID  (see docs/phase-9/DEPLOY-CONNECT.fa.md)
6. gh secret set CF_PAGES_PROJECT  (see docs/phase-9/DEPLOY-CONNECT.fa.md)
7. set the repository variable to the final https origin, e.g. https://persiana.example  (not example.org)
8. set the repository variable to a monitored disclosure address (security.txt uses it)

> این فایل چیزی را «انجام‌شده» نمی‌نویسد؛ فقط واقعیت محیط را گزارش می‌دهد. جزئیات: `docs/phase-9/DEPLOY-CONNECT.fa.md`.

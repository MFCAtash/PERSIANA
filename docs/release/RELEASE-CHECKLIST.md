# v1.0.0 release checklist (phase 7)
Tick only with evidence (a command output, a report file or a screenshot). Nothing here is done yet.

## 1. Content gate (owner)
- [ ] choose the launch gate: repository variable `CONTENT_GATE` = `release` (default) or `mvp`
- [ ] every published work: claims resolved, `fa.mdx`, `status: published`, `verified: true`  → `python3 scripts/content-queue.py --mvp`
- [ ] coordinates verified (`_geo.yaml verified: true`) — **required by `release`, not by `mvp`**
- [ ] every shown image: licence verified → `npm run content:release --gate=release` (or `--gate=mvp` for an MVP launch)
- [ ] English text for each published work (otherwise its EN page stays noindex and is not in the sitemap)
- [ ] About / Privacy / Contact texts approved; contact address set

## 2. Technical gate
- [ ] `npm run verify:phase5` all PASS (clean install, fresh clone)
- [ ] Lighthouse CI (`npm run lighthouse`) meets budgets on all pages, both languages
- [ ] axe: zero violations on every route (e2e `a11y.spec.ts`)
- [ ] CLS ≤ 0.1 (`phase6.spec.ts`)
- [ ] `npm run net:audit` clean on the real export
- [ ] visual baselines reviewed and committed; matches comps/Figma
- [ ] hreflang/canonical/sitemap checked with indexing ON in a staging build (`NEXT_PUBLIC_ALLOW_INDEXING=true`)

## 3. Security
- [ ] `node scripts/csp.mjs` audit reviewed; report-only period clean
- [ ] CSP sent enforced (`Content-Security-Policy`) — `policy()` defaults to enforce; smoke + e2e pass again
- [ ] headers present on staging: `curl -I` shows CSP, nosniff, referrer-policy, frame-ancestors

## 4. Deploy
- [ ] domain + HTTPS; `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ALLOW_INDEXING=true`, `NEXT_PUBLIC_CONTACT_EMAIL` set in the production environment only
- [ ] remove the `X-Robots-Tag: noindex` line that preview/staging workflows append (production workflow must not add it)
- [ ] production deploy from the tag; previous deploy kept for rollback
- [ ] public Storybook and the front-end case study published

## 5. After release
- [ ] submit sitemap in the search consoles; check one page of each type is indexed as canonical
- [ ] announce; keep `CHANGELOG.md` and `docs/STATUS.md` current

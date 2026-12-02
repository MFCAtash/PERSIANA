# ADR-0010: Route groups as root layouts (fixed theme per page) and static i18n without middleware
Status: accepted · Date: 2026-11-03 · Phase 3
## Context
ADR-0003: one fixed theme per page, rendered on the server without flash. ADR-0009: static export, any host. next-intl normally uses a middleware/proxy for locale detection, which does not run in a static export.
## Decision
- `src/app/[locale]/(dark)/layout.tsx` and `(editorial)/layout.tsx` are **two root layouts** (no top-level `app/layout.tsx`). Each renders `<html lang dir data-theme>` through `LocaleShell`. Dark: home, works list, explore (gallery, 404 later). Editorial: work detail (architecture, journal, about later). Moving between groups is a full document load, which is acceptable because the theme changes anyway.
- i18n: next-intl with `localePrefix: 'always'`, `generateStaticParams` for every locale, `setRequestLocale(locale)` in every layout/page. **No middleware/proxy.** `/` is redirected by `public/index.html` (+ `deploy/…/_redirects`). Locale switch = `<Link href={pathname} locale={other}>`.
- `404`: hand-written `public/404.html` (bilingual, dark) served by the host; it links `/assets/tokens.css` and `/assets/ui.css` copied by `sync-assets` (hashed Next chunks cannot be linked).
- Logical CSS properties only (`inline-start`, `margin-inline`…): RTL/LTR are mirror images; the design gate checks this on the comps.
## Consequences
+ Correct theme and direction in the first byte; zero client theme code; host-agnostic output.
− Cross-group navigation is not a soft navigation. − Next's internal `/_not-found` for multiple root layouts must be confirmed in the first real build (fallback: `experimental.globalNotFound` + `global-not-found.tsx`).
## Verification (first `npm run build` on a machine with network)
`apps/web/out/fa/index.html` has `data-theme="dark"`, `/fa/works/persepolis/index.html` has `data-theme="editorial"`, `<html lang="fa" dir="rtl">`, `/en/…` has `dir="ltr"`; no `middleware`/`proxy` in the build output.

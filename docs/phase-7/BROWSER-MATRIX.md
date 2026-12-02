# 7.2 Browser / device matrix and page-quality gates

## Automated (Playwright, against the static export)
| Project | Engine | Runs | Command |
|---|---|---|---|
| chromium (default) | Desktop Chrome | all specs incl. visual (Docker) | `npm run e2e` |
| firefox | Desktop Firefox | all except visual | `npm run e2e:browsers` |
| webkit | Desktop Safari engine | all except visual | ″ |
| android-phone | Pixel 7 emulation | all except visual | ″ |
| iphone | iPhone 14 emulation | all except visual | ″ |
Install engines once: `npx playwright install --with-deps`. Visual baselines are Chromium-in-Docker only (pixels differ per engine/OS by design).

## Lighthouse (all pages, both languages)
`lighthouserc.main.json` now lists every indexable static route × fa/en plus three works (3 runs each; hard thresholds: performance ≥ 0.9, accessibility ≥ 0.95, CLS ≤ 0.1, TBT ≤ 200 ms, script ≤ 175 KB). `lighthouserc.pr.json` stays small (soft check on PRs).

## axe
`e2e/a11y.spec.ts` covers every route in `routes.json`; works and the search dialog are covered in their own specs. Target: zero violations.

## Manual real-device pass (cannot be automated; 15 minutes)
| Device / browser | Check |
|---|---|
| iPhone Safari (latest) | RTL layout, header menu, Lightbox swipe, search dialog keyboard, 100vh/safe-area |
| Android Chrome | same + font loading (Amiri/Lateef), print preview of a work |
| Desktop Firefox | focus rings, scroll-spy ToC, map keyboard |
| Desktop Safari | font rendering of Persian, `backdrop`/CSS features |
| Screen reader (VoiceOver or NVDA) | home → works → one work → map list alternative |
Record findings in `docs/phase-7/browser-results.md` (device, version, finding, fix).

## Links / SEO
`npm run build && npm run links:audit` (add `:indexing` with `NEXT_PUBLIC_ALLOW_INDEXING=true` before release): internal links and anchors, canonical, hreflang reciprocity, one `<h1>`, `<html lang dir>`, sitemap URLs exist and are not noindex.

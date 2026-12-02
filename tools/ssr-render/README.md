# SSR visual-review harness (offline)

Renders the **real page components** of `apps/web` to static HTML with React's `prerender`, bundles the **real CSS**, then opens every page in Chromium at 360/390/768/1024/1440/1920 px in fa and en and measures layout.
It exists because `next build` needs the network; it is a stand-in for `npm run review:shots`, not a replacement.

| It proves | It cannot prove |
|---|---|
| server-rendered markup, CSS, RTL/LTR, themes, fonts, images, overflow, header wrapping, touch-target sizes, console/404 errors | client behaviour (effects, events, hydration), the Next router, real MDX (a `marked` stand-in is used), `next/image`, metadata/head tags |

Run: `node scripts/review-ssr.mjs [outDir]` (needs Node 20+, `tsx`, `react`, `react-dom`, `marked` (`npm i --no-save marked`), Python 3 with `playwright` + Chromium).
Stand-ins for `next-intl`, `next/*`, `github-slugger`, `next-mdx-remote` live in `stubs/`. Output: `<outDir>/<locale>/<width>/<page>.jpg`, `layout-report.json`, `PROBLEMS.md`.

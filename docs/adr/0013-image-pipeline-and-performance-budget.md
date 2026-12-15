# ADR-0013: Build-time image pipeline and the performance budget
Status: accepted · Date: 2026-11-04 · Phase 3 (roadmap 3.11; full pipeline in Phase 6)
## Decision
- `next/image` is not used for content photos (static export has no optimizer). `scripts/lib/images.mjs` (sharp) emits AVIF/WebP/JPEG at 480/960/1600 px — never upscaled; the original width is added when clearly larger than the last step — plus a 16 px blur placeholder, and a per-work `manifest.json`. Only `status: approved` images are processed. `<ResponsiveImage>` renders `<picture>` with intrinsic width/height (no CLS); the LCP image is eager + `fetchpriority=high`, the rest lazy.
- Budget (`apps/web/perf-budget.json`, checked by `npm run perf:budget`, reported in `docs/phase-3/perf-report.md`): JS ≤ 170 KB gz, CSS ≤ 45, HTML ≤ 60, preloaded font ≤ 175 (only Amiri-Regular; WOFF2 will shrink it ~30 %), hero (smallest AVIF) ≤ 150. Lighthouse CI adds LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms: PR = warn at 0.85, main = fail at 0.90, accessibility ≥ 0.95 always blocking.
## Measured offline
Pipeline on a real photo (495×619): AVIF 19 KB, WebP 28 KB, JPEG 38 KB at 480 px in 2.5 s. The budget script is tested on a synthetic export (pass and fail paths). Real numbers come from the first `npm run build`.
## Caveat
Source photos are small (e.g. 495–720 px): they are never enlarged, so heroes will look soft on desktop until ≥ 2400 px licensed photos are supplied (Phase 0 register).

## Amendments
- 2026-12-15: the ladder is now **240/480/960/1080/1280/1600 px** (A1 added the 240 step; the image pass added 1080/1280 so a phone at DPR 2.625 and a 1366 desktop showcase can name a candidate near their display size). The `480/960/1600` wording above is the original decision, kept as history.

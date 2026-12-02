# 7.9 Per-work timeline and video (data needed)
The rendering is finished (0.14.0): `Timeline` and `VideoFacade` on the work page. They show **nothing** until verified data exists. Schema and examples: `docs/phase-6/CONTENT-SCHEMA-ADDITIONS.md`.

## Timeline (`meta.yaml: timeline:`)
An event appears only with `verified: true` **and** `source` **and** a title+label in the page language. Provide dates from a cited source (not from the draft text). Persian-only events are hidden on `/en` until `title_en` and `label_en` exist.

## Video (`media.yaml: videos:`)
Self-hosted only (`.mp4`/`.webm` in `content/heritage/<slug>/videos/`, poster image, `.vtt` captions per language). Shown only when `status: approved`. Without a verified licence the credit reads "pending"; without captions a visible notice appears. Run `npm run sync` then `npm run content:validate` (checks files exist).

## Checklist per item
[ ] source/licence recorded · [ ] captions fa (and en) · [ ] poster · [ ] size reasonable (CSP `media-src 'self'`; no embeds) · [ ] `npm run build` + e2e `phase6.spec.ts` (CLS ≤ 0.1).

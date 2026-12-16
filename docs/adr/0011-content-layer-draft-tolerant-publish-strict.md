# ADR-0011: Content layer — files are the source of truth; draft-tolerant, publish-strict validation
Status: accepted · Date: 2026-11-03 · Phase 3
## Context
Content arrives as received drafts (`fa.draft.md`) that cannot satisfy the full schema (no unesco_id, coordinates, voice, sources yet). The final texts (`fa.mdx`, F1/F2) will. The build must never ship a broken page, and must never present an unverified text as verified.
## Decision
- Loader (`apps/web/src/lib/content`): `_pilot.yaml` (order) + per-work `meta.yaml`, `media.yaml`, body = `<locale>.mdx` if present else `<locale>.draft.md`; positions from `_geo.yaml` (approximate, `verified:false`).
- **Zod** (authoritative, `schema.ts`): identity fields are always required (slug, locale, names, category, status, verified, confidence). `status: published` additionally requires unesco_id, unesco_year, serial, province, coordinates, period, voice, ≥1 source and `verified: true`.
- `.draft.md` is compiled as **markdown** (`format: 'md'`), `.mdx` as MDX: a stray `<` or `{` in a received text cannot break the build.
- Build gate: `prebuild` runs `content:validate` (Zod via tsx). `npm run content:validate` (Python, PyYAML only) runs the same rules without npm — kept in sync by `content-schema/fixtures/cases.json`, tested by both implementations.
- Release gate (not in build): `npm run content:release` (`--gate=release`, the default) fails while any work is unpublished/unverified, coordinates are approximate or an approved image has no verified licence. `--gate=mvp` is the phase-5 criterion (≥3 *published* READY works, coordinates not required); `deploy-production` selects the final mode with the `CONTENT_GATE` repository variable. Until the release gate passes every page is `noindex` (`NEXT_PUBLIC_ALLOW_INDEXING=false`).
- English bodies do not exist yet: the page renders names, facts and a "translation pending" notice; it never machine-translates.
- Unverified image licences are shown as "source and licence: pending", never invented.
## Consequences
+ Work-in-progress builds; publication is blocked by data, not by memory. − Two validators to keep aligned (mitigated by shared fixtures).

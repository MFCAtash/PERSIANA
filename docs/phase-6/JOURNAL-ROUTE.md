# Journal article route — ready, but not switched on (v0.14.0)

The loader (`apps/web/src/lib/journal.ts`), the frontmatter schema/policy (`journal-model.ts`, tested) and the section-number renderer exist.
The **route file is deliberately not in `src/app` yet**: with `output: 'export'` a dynamic route whose `generateStaticParams()` returns `[]`
(no articles exist) has not been build-tested here, and an unverified build break is worse than a missing page.

## Switch on (when the first article is published and verified)
1. Put the article at `content/journal/<slug>/fa.mdx` (frontmatter: see `journal-model.ts`; needs `status: published`, `verified: true`, ≥ 1 source).
2. Create `apps/web/src/app/[locale]/(editorial)/journal/[slug]/page.tsx`:
   - `generateStaticParams`: `routing.locales.flatMap(l => listArticles(l).map(a => ({ locale: l, slug: a.fm.slug })))`, `export const dynamicParams = false`
   - body: `renderBody({ locale, file, format: 'mdx', frontmatter: <not needed>, source }, { sectionNumbers: true })` (cast the `Body` shape as `load.ts` does), breadcrumb Home → Journal → title, ToC via `extractToc`, `ReadingProgress`, `ArticleTools`.
   - metadata: `pageMetadata({ path: '/journal/<slug>/', type: 'article', indexable: true })`.
3. In `journal/page.tsx` list `listArticles(locale)` as cards; keep "coming soon" when the list is empty.
4. Run `npm run build`; if Next rejects the route while only one article exists, report it.

> **v0.15.0:** the template and switch now exist — follow `docs/phase-7/JOURNAL.md` (`npm run journal:enable`).

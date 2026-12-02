# 7.7 Journal articles

**State:** the index lists articles (cards) and the article page template exists. The route file is installed only when an article is listable, because an empty `generateStaticParams()` under `output: 'export'` was never build-tested (`docs/phase-6/JOURNAL-ROUTE.md`).

## Publishing the first article
1. `cp -r content/journal/_template content/journal/<slug>`; rename `fa.mdx`; fill the frontmatter (slug = folder name).
2. Write the text; every claim needs a source in `sources:`. Set `status: published` and `verified: true` **only after** you checked each claim.
3. `npm run journal:status` (shows what is listable) → `npm run journal:enable` (installs `…/journal/[slug]/page.tsx` from `apps/web/templates/journal-article-page.tsx`) → `npm run build`.
4. If Next rejects the route with a single article, send the error; `npm run journal:disable` removes the route.

## Policy (same as works, ADR-0011)
An article is listed, linked and indexed only if `published` + `verified` + ≥ 1 source. `journal:status` exits 1 when the route and the articles disagree (listable article without route ⇒ 404 links; route without any article ⇒ untested empty params). CI runs it.

## What the page shows
Breadcrumb · title · date · copy link / print · contents with scroll-spy (phones: collapsible) · reading progress · numbered sections · **Sources list** · related works (`related_works: [slug]`) · JSON-LD `Article` + `BreadcrumbList`.

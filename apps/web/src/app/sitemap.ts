import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getWorks } from '@/lib/content';
import { listArticles } from '@/lib/journal';
import { getEmpires, getKings } from '@/lib/royal';
import { indexingAllowed, SITE_URL, STATIC_ROUTES } from '@/lib/seo';

export const dynamic = 'force-static';

/**
 * Sitemap (roadmap 5.12). Empty until the release gate: NEXT_PUBLIC_ALLOW_INDEXING=true after `npm run content:release` passes.
 * Afterwards: indexable static routes + PUBLISHED works/kings/governments that have a body in that language (a pending translation is not listed)
 * + journal articles that are listable in both locales (the article route is generated per locale).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!indexingAllowed()) return [];
  const url = (loc: string, p: string) => `${SITE_URL}/${loc}${p}`;
  const alt = (p: string) => ({ languages: { fa: url('fa', p), en: url('en', p), 'x-default': url('fa', p) } });
  const statics = STATIC_ROUTES.filter((r) => r.indexable).flatMap((r) => routing.locales.map((l) => ({ url: url(l, r.path), alternates: alt(r.path) })));
  const works = getWorks()
    .filter((w) => w.meta.status === 'published')
    .flatMap((w) => routing.locales.filter((l) => w.bodies[l] !== null).map((l) => ({ url: url(l, `/works/${w.slug}/`), alternates: alt(`/works/${w.slug}/`) })));
  const kings = getKings()
    .filter((k) => k.meta.status === 'published')
    .flatMap((k) => routing.locales.filter((l) => k.bodies[l] !== null).map((l) => ({ url: url(l, `/kings/${k.slug}/`), alternates: alt(`/kings/${k.slug}/`) })));
  const empires = getEmpires()
    .filter((e) => e.meta.status === 'published')
    .flatMap((e) => routing.locales.filter((l) => e.bodies[l] !== null).map((l) => ({ url: url(l, `/empires/${e.slug}/`), alternates: alt(`/empires/${e.slug}/`) })));
  const articlesByLocale = Object.fromEntries(routing.locales.map((l) => [l, new Set(listArticles(l).map((a) => a.fm.slug))]));
  const articleSlugs = [...(articlesByLocale.fa ?? [])].filter((slug) => articlesByLocale.en?.has(slug));
  const articles = articleSlugs.flatMap((slug) =>
    routing.locales.map((l) => ({ url: url(l, `/journal/${slug}/`), alternates: alt(`/journal/${slug}/`) })),
  );
  return [...statics, ...works, ...kings, ...empires, ...articles];
}

import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { getWorks } from '@/lib/content';
import { indexingAllowed, SITE_URL, STATIC_ROUTES } from '@/lib/seo';

export const dynamic = 'force-static';

/**
 * Sitemap (roadmap 5.12). Empty until the release gate: NEXT_PUBLIC_ALLOW_INDEXING=true after `npm run content:release` passes.
 * Afterwards: indexable static routes + PUBLISHED works that have a body in that language (a pending translation is not listed).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!indexingAllowed()) return [];
  const url = (loc: string, p: string) => `${SITE_URL}/${loc}${p}`;
  const alt = (p: string) => ({ languages: { fa: url('fa', p), en: url('en', p), 'x-default': url('fa', p) } });
  const statics = STATIC_ROUTES.filter((r) => r.indexable).flatMap((r) => routing.locales.map((l) => ({ url: url(l, r.path), alternates: alt(r.path) })));
  const works = getWorks()
    .filter((w) => w.meta.status === 'published')
    .flatMap((w) => routing.locales.filter((l) => w.bodies[l] !== null).map((l) => ({ url: url(l, `/works/${w.slug}/`), alternates: alt(`/works/${w.slug}/`) })));
  return [...statics, ...works];
}

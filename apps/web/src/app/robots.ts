import type { MetadataRoute } from 'next';
import { indexingAllowed, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-static';

/** Closed by default (noindex everywhere + Disallow). Opens only with NEXT_PUBLIC_ALLOW_INDEXING=true. */
export default function robots(): MetadataRoute.Robots {
  return indexingAllowed()
    ? { rules: { userAgent: '*', allow: '/', disallow: ['/fa/favorites/', '/en/favorites/'] }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } };
}

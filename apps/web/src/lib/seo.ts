import type { Metadata } from 'next';
import routes from './routes.json';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const ALLOW = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';

/** Static (non-work) routes with their fixed theme (ADR-0003). Single source for sitemap, smoke test and e2e. */
export const STATIC_ROUTES = routes as { path: string; theme: 'dark' | 'editorial'; indexable: boolean }[];

/** Until the release gate passes every page is noindex; unpublished works stay noindex even afterwards. */
export function robotsFor(published: boolean) {
  return ALLOW && published ? { index: true, follow: true } : { index: false, follow: false };
}
export const indexingAllowed = (): boolean => ALLOW;

/** hreflang alternates for a locale-less path like "/works/persepolis/" */
export function alternatesFor(path: string, locale: string) {
  return {
    canonical: `/${locale}${path}`,
    languages: { fa: `/fa${path}`, en: `/en${path}`, 'x-default': `/fa${path}` },
  };
}

/** Per-route default from routes.json (favourites is never indexable). Work pages decide for themselves (published + translated). */
export const routeIndexable = (path: string): boolean => STATIC_ROUTES.find((r) => r.path === path)?.indexable ?? false;

/**
 * Metadata for one page (roadmap 5.12): title, description, canonical + hreflang, Open Graph (pre-built image), robots.
 * `indexable` (default: routes.json) must be false for: unverified content, a page whose translation is pending, personal pages (favourites).
 */
export function pageMetadata(o: { locale: string; path: string; title: string; description?: string; indexable?: boolean; type?: 'website' | 'article'; image?: string; imageAlt?: string }): Metadata {
  // Never emit an empty meta description: fall back to a truthful, non-claiming line.
  const description = (o.description && o.description.trim().length > 0) ? o.description.trim() : o.title;
  return {
    title: o.title,
    description,
    alternates: alternatesFor(o.path, o.locale),
    robots: robotsFor(o.indexable ?? routeIndexable(o.path)),
    openGraph: {
      title: o.title,
      description,
      type: o.type ?? 'website',
      locale: o.locale === 'fa' ? 'fa_IR' : 'en_US',
      url: `/${o.locale}${o.path}`,
      images: [{ url: o.image ?? `/og/og-${o.locale}.png`, width: 1200, height: 630, ...(o.imageAlt ? { alt: o.imageAlt } : {}) }],
    },
  };
}

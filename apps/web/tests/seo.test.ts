import { describe, expect, it, vi } from 'vitest';
import { alternatesFor, indexingAllowed, pageMetadata, robotsFor, routeIndexable } from '../src/lib/seo';

describe('seo helpers', () => {
  it('builds canonical + hreflang alternates for a locale-less path', () => {
    expect(alternatesFor('/works/persepolis/', 'fa')).toEqual({
      canonical: '/fa/works/persepolis/',
      languages: { fa: '/fa/works/persepolis/', en: '/en/works/persepolis/', 'x-default': '/fa/works/persepolis/' },
    });
  });

  it('reads per-route indexability from routes.json', () => {
    expect(routeIndexable('/works/')).toBe(true);
    expect(routeIndexable('/favorites/')).toBe(false); // personal pages are never indexable
    expect(routeIndexable('/design/')).toBe(false);
    expect(routeIndexable('/does-not-exist/')).toBe(false);
  });

  it('is noindex while the release gate has not passed (the default)', () => {
    expect(indexingAllowed()).toBe(false);
    expect(robotsFor(true)).toEqual({ index: false, follow: false });
    expect(robotsFor(false)).toEqual({ index: false, follow: false });
  });

  it('never emits an empty description (falls back to the title)', () => {
    const m = pageMetadata({ locale: 'fa', path: '/about/', title: 'درباره', description: '   ' });
    expect(m.description).toBe('درباره');
  });

  it('defaults the Open Graph type, image and locale/url', () => {
    const m = pageMetadata({ locale: 'en', path: '/about/', title: 'About' });
    expect(m.openGraph).toMatchObject({
      type: 'website',
      locale: 'en_US',
      url: '/en/about/',
      images: [{ url: '/og/og-en.png', width: 1200, height: 630 }],
    });
  });

  it('honours an explicit indexable flag, type, image and alt', () => {
    const m = pageMetadata({ locale: 'en', path: '/works/persepolis/', title: 'Persepolis', indexable: false, type: 'article', image: '/og/custom.png', imageAlt: 'Persepolis at dawn' });
    expect(m.robots).toEqual({ index: false, follow: false });
    expect(m.openGraph).toMatchObject({ type: 'article', images: [expect.objectContaining({ url: '/og/custom.png', alt: 'Persepolis at dawn' })] });
  });
});

describe('seo helpers with indexing explicitly allowed', () => {
  it('indexes only published pages when NEXT_PUBLIC_ALLOW_INDEXING=true', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_ALLOW_INDEXING', 'true');
    try {
      const seo = await import('../src/lib/seo');
      expect(seo.indexingAllowed()).toBe(true);
      expect(seo.robotsFor(true)).toEqual({ index: true, follow: true });
      expect(seo.robotsFor(false)).toEqual({ index: false, follow: false }); // unpublished stays hidden
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

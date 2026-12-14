import { describe, expect, it, vi } from 'vitest';

// The gallery reads the generated media manifest from disk; here it is a fixed entry.
const { entry } = vi.hoisted(() => ({
  entry: {
    width: 1700,
    height: 1000,
    blur: 'data:image/webp;base64,AAA',
    variants: {
      avif: [{ w: 960, src: 'a-960.avif', bytes: 9 }],
      webp: [{ w: 960, src: 'a-960.webp', bytes: 9 }],
      jpeg: [
        { w: 480, src: 'a-480.jpg', bytes: 4 },
        { w: 1600, src: 'a-1600.jpg', bytes: 16 },
      ],
    },
  },
}));
vi.mock('@/lib/media-manifest', () => ({ getManifestEntry: () => entry }));

import { galleryRefs, gallerySources, lightboxItem, lightboxLabels } from '../src/lib/gallery';
import { image, work } from './factories';

const approved = image({ file_name: 'a.jpg', role: 'hero', alt_fa: 'تخت جمشید', license_verified: true, author: 'میراث', license: 'CC BY', source_url: 'https://example.org/a' });
const pending = image({ file_name: 'b.jpg' });
const rejected = image({ file_name: 'c.jpg', status: 'rejected' });
const w = work({ slug: 'persepolis', images: [approved, pending, rejected] });

describe('gallery refs', () => {
  it('keeps only approved images, in work order, keyed by work/file', () => {
    const refs = galleryRefs([w]);
    expect(refs.map((r) => r.id)).toEqual(['persepolis/a.jpg', 'persepolis/b.jpg']);
    expect(refs.every((r) => r.work.slug === 'persepolis')).toBe(true);
  });

  it('flattens across works', () => {
    const other = work({ slug: 'pasargadae', images: [image({ file_name: 'x.jpg' })] });
    expect(galleryRefs([w, other]).map((r) => r.id)).toEqual(['persepolis/a.jpg', 'persepolis/b.jpg', 'pasargadae/x.jpg']);
  });
});

describe('gallery sources', () => {
  it('builds the responsive srcsets under the work media folder', () => {
    const s = gallerySources({ id: 'persepolis/a.jpg', work: w, image: approved });
    expect(s.jpeg).toBe('/media/persepolis/a-480.jpg 480w, /media/persepolis/a-1600.jpg 1600w');
    expect(s.avif).toBe('/media/persepolis/a-960.avif 960w');
    expect(s.blur).toBe(entry.blur);
  });
});

describe('lightbox item', () => {
  it('exposes credit and source only when the licence is verified', () => {
    const verified = lightboxItem({ id: 'persepolis/a.jpg', work: w, image: approved }, 'fa');
    expect(verified.src).toBe('/media/persepolis/a-1600.jpg'); // largest JPEG
    expect(verified.alt).toBe('تخت جمشید');
    expect(verified.caption).toBe('persepolis');
    expect(verified.credit).toBe('میراث — CC BY');
    expect(verified.license).toBe('CC BY');
    expect(verified.sourceUrl).toBe('https://example.org/a');
  });

  it('never invents a credit while the licence is pending', () => {
    const item = lightboxItem({ id: 'persepolis/b.jpg', work: w, image: pending }, 'en');
    expect(item.credit).toBeUndefined();
    expect(item.license).toBeUndefined();
    expect(item.sourceUrl).toBeUndefined();
    expect(item.alt).toBe('persepolis'); // no alt text → work name
  });
});

describe('lightbox labels', () => {
  it('maps each label key through the translator', () => {
    const t = (k: string) => `x:${k}`;
    expect(lightboxLabels(t)).toEqual({
      close: 'x:close',
      next: 'x:next',
      prev: 'x:prev',
      dialog: 'x:dialog',
      creditMissing: 'x:creditMissing',
      creditPrefix: 'x:creditPrefix',
      licensePrefix: 'x:licensePrefix',
      source: 'x:source',
    });
  });
});

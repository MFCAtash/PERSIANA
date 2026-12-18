import { describe, expect, it } from 'vitest';
import { pictureData, responsiveFrom, responsiveFromEntry, type ManifestEntry } from '@/lib/media';

const v = (w: number, ext: string) => ({ w, src: `p-${w}.${ext}`, bytes: w * 10 });
const entry: ManifestEntry = { width: 1700, height: 1000, blur: 'data:image/webp;base64,AAA', variants: { avif: [v(960, 'avif'), v(480, 'avif')], webp: [v(480, 'webp'), v(960, 'webp')], jpeg: [v(960, 'jpg'), v(480, 'jpg'), v(1600, 'jpg')] } };

describe('pictureData', () => {
  const p = pictureData(entry, '/media/persepolis');
  it('builds ascending srcsets per format', () => {
    expect(p.avif).toBe('/media/persepolis/p-480.avif 480w, /media/persepolis/p-960.avif 960w');
    expect(p.jpeg.split(', ')).toHaveLength(3);
  });
  it('falls back to the largest JPEG and keeps intrinsic size for CLS', () => {
    expect(p.fallback).toBe('/media/persepolis/p-1600.jpg');
    expect([p.width, p.height]).toEqual([1700, 1000]);
  });
  it('needs at least one jpeg', () => {
    expect(() => pictureData({ ...entry, variants: { ...entry.variants, jpeg: [] } }, '/x')).toThrow('no JPEG');
  });
});

describe('responsiveFrom', () => {
  it('builds the picture sources from a manifest entry, keyed by original file name', () => {
    const r = responsiveFrom({ 'cover.jpg': entry }, 'cover.jpg', '/media/royal/kings/cyrus-the-great');
    expect(r?.avif).toBe('/media/royal/kings/cyrus-the-great/p-480.avif 480w, /media/royal/kings/cyrus-the-great/p-960.avif 960w');
    expect(r?.jpeg.split(', ')).toHaveLength(3);
    expect(r?.blur).toBe('data:image/webp;base64,AAA');
  });

  it('returns undefined when the manifest, the file or the jpeg variants are missing', () => {
    expect(responsiveFrom(undefined, 'cover.jpg', '/x')).toBeUndefined();
    expect(responsiveFrom({}, 'cover.jpg', '/x')).toBeUndefined();
    expect(responsiveFrom({ 'cover.jpg': entry }, 'other.jpg', '/x')).toBeUndefined();
    expect(responsiveFrom({ 'cover.jpg': { ...entry, variants: { ...entry.variants, jpeg: [] } } }, 'cover.jpg', '/x')).toBeUndefined();
  });

  it('filters candidates by maxWidth and falls back to the smallest variant when none fits', () => {
    const capped = responsiveFromEntry(entry, '/media/x', 1000);
    expect(capped?.avif).toBe('/media/x/p-480.avif 480w, /media/x/p-960.avif 960w');
    expect(capped?.jpeg).toBe('/media/x/p-480.jpg 480w, /media/x/p-960.jpg 960w');
    const tiny = responsiveFromEntry(entry, '/media/x', 300);
    expect(tiny?.avif).toBe('/media/x/p-480.avif 480w');
    expect(tiny?.webp).toBe('/media/x/p-480.webp 480w');
    expect(tiny?.jpeg).toBe('/media/x/p-480.jpg 480w');
  });

  it('returns undefined instead of throwing on a malformed manifest entry', () => {
    expect(responsiveFromEntry({ ...entry, variants: null as never }, '/media/x')).toBeUndefined();
  });
});

import { describe, expect, it, vi } from 'vitest';

const { manifest } = vi.hoisted(() => ({
  manifest: {
    'cover.jpg': { width: 1200, height: 800, blur: 'data:image/webp;base64,AAA', variants: { avif: [{ w: 960, src: 'cover-960.avif', bytes: 9 }], webp: [{ w: 960, src: 'cover-960.webp', bytes: 9 }], jpeg: [{ w: 1600, src: 'cover-1600.jpg', bytes: 16 }] } },
  },
}));

// responsive.ts reads `public/media/<dir>/manifest.json`; here the read is fixed.
vi.mock('node:fs', () => ({ default: { existsSync: () => true, readFileSync: () => JSON.stringify(manifest) } }));

import { heroResponsive, mapsResponsive, royalResponsive } from '../src/lib/responsive';

const jpeg = '/media/royal/kings/cyrus-the-great/cover-1600.jpg 1600w';

describe('royalResponsive', () => {
  it('builds srcsets for a king or empire cover', () => {
    const king = royalResponsive('/royal/kings/cyrus-the-great/cover.jpg');
    expect(king?.jpeg).toBe(jpeg);
    expect(king?.avif).toBe('/media/royal/kings/cyrus-the-great/cover-960.avif 960w');
    expect(royalResponsive('/royal/empires/achaemenid/cover.jpg')?.jpeg).toBe('/media/royal/empires/achaemenid/cover-1600.jpg 1600w');
  });

  it('returns undefined for a missing src or a path that does not match the royal shape', () => {
    expect(royalResponsive(undefined)).toBeUndefined();
    expect(royalResponsive('/hero/x.jpg')).toBeUndefined();
    expect(royalResponsive('/royal/kings/only-slug')).toBeUndefined();
    expect(royalResponsive('/royal/unknown/cyrus/cover.jpg')).toBeUndefined();
  });
});

describe('heroResponsive and mapsResponsive', () => {
  it('builds srcsets for hero and map images', () => {
    expect(heroResponsive('/hero/cover.jpg')?.jpeg).toBe('/media/hero/cover-1600.jpg 1600w');
    expect(mapsResponsive('/maps/cover.jpg')?.jpeg).toBe('/media/maps/cover-1600.jpg 1600w');
  });

  it('returns undefined when the path or the manifest entry does not match', () => {
    expect(heroResponsive('/maps/cover.jpg')).toBeUndefined();
    expect(mapsResponsive('/hero/cover.jpg')).toBeUndefined();
    expect(heroResponsive('/hero/missing.jpg')).toBeUndefined();
  });
});

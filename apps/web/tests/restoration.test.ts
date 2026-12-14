import { describe, expect, it, vi } from 'vitest';

const { entry } = vi.hoisted(() => ({
  entry: {
    width: 1200,
    height: 800,
    blur: 'data:image/webp;base64,AAA',
    variants: {
      avif: [{ w: 960, src: 'x-960.avif', bytes: 9 }],
      webp: [{ w: 960, src: 'x-960.webp', bytes: 9 }],
      jpeg: [{ w: 1600, src: 'x-1600.jpg', bytes: 16 }],
    },
  },
}));
vi.mock('@/lib/media-manifest', () => ({ getManifestEntry: () => entry }));

import { restorationPair } from '../src/lib/restoration';
import { image, work } from './factories';

const pair = work({
  slug: 'takht-e-soleyman',
  images: [
    image({ file_name: 'old.jpg', role: 'archival', notes: 'وضعیت پیشین بنا' }),
    image({ file_name: 'new.jpg', role: 'photo', notes: 'وضعیت امروز' }),
  ],
});

describe('restoration pair', () => {
  it('finds a before/after pair from Persian notes', () => {
    const r = restorationPair(pair, 'fa');
    expect(r?.before.src).toBe('/media/takht-e-soleyman/x-1600.jpg');
    expect(r?.after.src).toBe('/media/takht-e-soleyman/x-1600.jpg');
    expect(r?.labels).toEqual({ before: 'پیشین', after: 'امروز', slider: 'مقایسهٔ پیشین و امروز' });
  });

  it('finds the pair from English role/notes text and localizes the labels', () => {
    const en = work({
      slug: 'bisotun',
      images: [image({ file_name: 'then.jpg', role: 'historical record' }), image({ file_name: 'now.jpg', role: 'present day' })],
    });
    const r = restorationPair(en, 'en');
    expect(r).not.toBeNull();
    expect(r?.labels.before).toBe('Before');
    expect(r?.labels.after).toBe('Today');
  });

  it('returns null when either side is missing (nothing is invented)', () => {
    const onlyBefore = work({ slug: 'x', images: [image({ file_name: 'old.jpg', role: 'historical' })] });
    expect(restorationPair(onlyBefore, 'fa')).toBeNull();
    expect(restorationPair(work({ slug: 'empty' }), 'fa')).toBeNull();
  });

  it('ignores images that are not owner-approved', () => {
    const notApproved = work({
      slug: 'y',
      images: [image({ file_name: 'old.jpg', role: 'historical', status: 'needs-review' }), image({ file_name: 'new.jpg', role: 'today' })],
    });
    expect(restorationPair(notApproved, 'fa')).toBeNull();
  });
});

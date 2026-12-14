import { describe, expect, it } from 'vitest';
import { listingItem } from '../src/lib/listing-items';
import { work } from './factories';

describe('work → listing row', () => {
  it('maps an ancient UNESCO work with coordinates', () => {
    const w = work({
      slug: 'persepolis',
      order: 3,
      coordinates: [52.89, 29.94],
      periodFa: 'هخامنشی (کتیبهٔ اصلی)',
      meta: { name_fa: 'تخت جمشید', name_en: 'Persepolis', category: 'cultural', serial: false, province: 'فارس', unesco_year: 1979 },
    });
    const li = listingItem(w, 'fa');
    expect(li).toMatchObject({ slug: 'persepolis', order: 3, name: 'تخت جمشید', category: 'cultural', type: 'single', year: 1979, unesco: true, lng: 52.89, lat: 29.94 });
    expect(li.provinces).toEqual(['fars']);
    expect(li.periods).toEqual(['achaemenid']);
    expect(li.eras).toEqual(['ancient']);
  });

  it('marks a serial, non-UNESCO work without coordinates', () => {
    const w = work({ slug: 'iranian-garden', periodFa: 'صفوی', meta: { name_en: 'The Persian Garden', serial: true, province: 'یزد' } });
    const li = listingItem(w, 'en');
    expect(li.type).toBe('serial');
    expect(li.year).toBeNull();
    expect(li.unesco).toBe(false);
    expect(li.name).toBe('The Persian Garden');
    expect(li.eras).toEqual(['islamic']);
    expect(li.lng).toBeUndefined();
    expect(li.lat).toBeUndefined();
  });

  it('treats an unrecognized province as no facet', () => {
    const li = listingItem(work({ slug: 'x', meta: { province: 'سرزمین ناشناخته' } }), 'fa');
    expect(li.provinces).toEqual([]);
  });
});

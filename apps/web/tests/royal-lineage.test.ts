import { describe, expect, it } from 'vitest';
import { buildLineage } from '../src/lib/royal/lineage';
import type { Empire, King } from '../src/lib/royal/types';

const king = (slug: string, order: number, empire: string, dynasty: string, reign: string): King =>
  ({
    slug,
    bodies: { fa: null, en: null },
    meta: {
      slug,
      order,
      empire,
      dynasty_fa: dynasty,
      dynasty_en: dynasty,
      name_fa: `fa:${slug}`,
      name_en: `en:${slug}`,
      reign_fa: reign,
      reign_en: reign,
      era_fa: 'e',
      era_en: 'E',
      summary_fa: 's',
      status: 'published',
      verified: true,
    },
  }) as unknown as King;

const empire = (slug: string, order: number, kings: string[]): Empire =>
  ({
    slug,
    bodies: { fa: null, en: null },
    kings,
    meta: {
      slug,
      order,
      name_fa: `fa:${slug}`,
      name_en: `en:${slug}`,
      type_fa: 'گونه',
      type_en: 'Type',
      span_fa: '۵۵۰ تا ۳۳۰ پیش از میلاد',
      span_en: '550–330 BCE',
      founder_fa: 'f',
      era_fa: 'e',
      era_en: 'E',
      summary_fa: 's',
      status: 'published',
      verified: true,
    },
  }) as unknown as Empire;

const empires = [empire('achaemenid', 1, ['a', 'b']), empire('empty', 2, []), empire('qajar', 3, ['c'])];
const kings = [king('b', 2, 'achaemenid', 'Achaemenid', 'r-b'), king('a', 1, 'achaemenid', 'Achaemenid', 'r-a'), king('c', 3, 'qajar', 'Qajar', 'r-c')];

describe('royal dynasty lineage', () => {
  it('groups kings under their government and keeps the archive order', () => {
    const lanes = buildLineage(kings, empires, 'en');
    expect(lanes.map((l) => l.slug)).toEqual(['achaemenid', 'qajar']); // "empty" is dropped
    expect(lanes[0]?.kings.map((k) => k.slug)).toEqual(['a', 'b']); // sorted by `order`, not input order
  });

  it('uses the dynasty as the lane title and the government name as its link title', () => {
    const [lane] = buildLineage(kings, empires, 'en');
    expect(lane?.dynasty).toBe('Achaemenid');
    expect(lane?.title).toBe('en:achaemenid');
    expect(lane?.href).toBe('/empires/achaemenid');
    expect(lane?.meta).toBe('Type · 550–330 BCE');
    expect(lane?.kings[0]).toEqual({ slug: 'a', name: 'en:a', href: '/kings/a', reign: 'r-a' });
  });

  it('switches every label with the locale', () => {
    const [lane] = buildLineage(kings, empires, 'fa');
    expect(lane?.dynasty).toBe('Achaemenid');
    expect(lane?.title).toBe('fa:achaemenid');
    expect(lane?.meta).toBe('گونه · ۵۵۰ تا ۳۳۰ پیش از میلاد');
    expect(lane?.kings[0]?.name).toBe('fa:a');
  });
});

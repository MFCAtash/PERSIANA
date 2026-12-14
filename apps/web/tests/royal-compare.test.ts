import { describe, expect, it } from 'vitest';
import { buildCompare, compareRows } from '../src/lib/royal/compare';
import type { Empire, King } from '../src/lib/royal/types';

const king = (
  slug: string,
  empire: string,
  over: Partial<King['meta']> = {},
): King =>
  ({
    slug,
    bodies: { fa: null, en: null },
    meta: {
      slug,
      order: 1,
      name_fa: `fa:${slug}`,
      name_en: `en:${slug}`,
      dynasty_fa: 'دودمان',
      dynasty_en: 'Dynasty',
      empire,
      reign_fa: 'reign-fa',
      reign_en: 'reign-en',
      era_fa: 'era-fa',
      era_en: 'era-en',
      summary_fa: 'summary-fa',
      status: 'published',
      verified: true,
      ...over,
    },
  }) as unknown as King;

const empire = (slug: string, kings: string[]): Empire =>
  ({
    slug,
    bodies: { fa: null, en: null },
    kings,
    meta: {
      slug,
      order: 1,
      name_fa: `fa:${slug}`,
      name_en: `en:${slug}`,
      type_fa: 'گونه',
      type_en: 'Type',
      span_fa: 'span-fa',
      span_en: 'span-en',
      founder_fa: 'founder-fa',
      capital_fa: 'capital-fa',
      era_fa: 'era-fa',
      era_en: 'era-en',
      summary_fa: 'summary-fa',
      status: 'published',
      verified: true,
    },
  }) as unknown as Empire;

const empires = [empire('achaemenid', ['a', 'b']), empire('qajar', ['c'])];
const kings = [king('a', 'achaemenid'), king('b', 'achaemenid', { title_en: 'King of kings' }), king('c', 'qajar')];

describe('royal comparison', () => {
  it('builds one item per king and per government in archive order', () => {
    const data = buildCompare(kings, empires, 'en');
    expect(data.kings.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(data.empires.map((i) => i.id)).toEqual(['achaemenid', 'qajar']);
  });

  it('resolves the government name into a king fact and keeps fixed rows per kind', () => {
    const data = buildCompare(kings, empires, 'en');
    expect(data.kings[0]?.facts.map((f) => f.key)).toEqual(['Dynasty', 'Reign', 'Government', 'Era']);
    expect(data.kings[0]?.facts.find((f) => f.key === 'Government')?.value).toBe('en:achaemenid');
    // the optional title only appears when the archive has one
    expect(data.kings[1]?.facts.map((f) => f.key)).toContain('Title');
    expect(data.kings[0]?.facts.map((f) => f.key)).not.toContain('Title');
    expect(data.empires[0]?.facts.map((f) => f.key)).toEqual(['Type', 'Period', 'Founder', 'Capital(s)', 'Era']);
  });

  it('aligns rows by label and flags the differing ones', () => {
    const data = buildCompare(kings, empires, 'en');
    const rows = compareRows(data.kings[0], data.kings[1]);
    // Title is present only on b, so the union carries it (blank on a)
    expect(rows.map((r) => r.key)).toEqual(['Dynasty', 'Reign', 'Government', 'Era', 'Title']);
    expect(rows.find((r) => r.key === 'Title')).toEqual({ key: 'Title', a: '', b: 'King of kings', differ: true });
    // a and b share dynasty, reign, government and era
    expect(rows.filter((r) => r.differ).map((r) => r.key)).toEqual(['Title']);
    expect(compareRows(undefined, data.kings[0])).toEqual([]);
  });

  it('switches every label with the locale and falls back for a summary', () => {
    const fa = buildCompare(kings, empires, 'fa');
    expect(fa.kings[0]?.name).toBe('fa:a');
    expect(fa.kings[0]?.facts.map((f) => f.key)).toEqual(['دودمان', 'دورهٔ حکومت', 'حکومت', 'دورهٔ تاریخی']);
    expect(fa.empires[0]?.facts.map((f) => f.key)).toEqual(['گونه', 'دوره', 'بنیان‌گذار', 'پایتخت(ها)', 'دورهٔ تاریخی']);
    const en = buildCompare([king('x', 'achaemenid', { summary_en: undefined })], empires, 'en');
    expect(en.kings[0]?.summary).toBe('summary-fa');
  });

  it('derives a monogram from the name when none is set', () => {
    const data = buildCompare([king('z', 'qajar', { name_en: 'Nader' })], empires, 'en');
    expect(data.kings[0]?.monogram).toBe('N');
  });
});

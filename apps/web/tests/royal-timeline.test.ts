import { describe, expect, it } from 'vitest';
import { chronologicalSpans, filterTimeline, ribbonSegments } from '../src/lib/royal/timeline';

const empires = [
  {
    slug: 'late',
    era: 'Modern',
    start: 1789,
    end: 1979,
    kings: [
      { slug: 'k1', era: 'Modern' },
      { slug: 'k2', era: 'Middle' },
    ],
  },
  {
    slug: 'early',
    era: 'Ancient',
    start: -550,
    end: -330,
    kings: [{ slug: 'k3', era: 'Ancient' }],
  },
];

describe('chronologicalSpans', () => {
  it('orders governments by start year and does not mutate the input', () => {
    const ordered = chronologicalSpans(empires);
    expect(ordered.map((e) => e.slug)).toEqual(['early', 'late']);
    expect(empires.map((e) => e.slug)).toEqual(['late', 'early']);
  });
});

describe('ribbonSegments', () => {
  it('weights each segment by its real span (earliest first)', () => {
    expect(ribbonSegments(empires).map((s) => [s.item.slug, s.years])).toEqual([
      ['early', 220],
      ['late', 190],
    ]);
  });

  it('keeps a zero-length or inverted span visible and non-negative', () => {
    expect(ribbonSegments([{ start: 10, end: 10 }])[0]?.years).toBe(1);
    expect(ribbonSegments([{ start: 20, end: 10 }])[0]?.years).toBe(10);
  });

  it('drops non-finite entries', () => {
    expect(ribbonSegments([{ start: Number.NaN, end: 10 }])).toEqual([]);
  });
});

describe('filterTimeline', () => {
  it('returns every government and all its kings when no filter is active', () => {
    const shown = filterTimeline(empires, 'all', 'all');
    expect(shown.map((s) => [s.empire.slug, s.kings.length])).toEqual([
      ['late', 2],
      ['early', 1],
    ]);
  });

  it('narrows to one government', () => {
    const shown = filterTimeline(empires, 'all', 'early');
    expect(shown.map((s) => s.empire.slug)).toEqual(['early']);
  });

  it('keeps a government whose king matches the era and filters its kings', () => {
    const shown = filterTimeline(empires, 'Middle', 'all');
    expect(shown).toHaveLength(1);
    expect(shown[0]?.empire.slug).toBe('late');
    expect(shown[0]?.kings.map((k) => k.slug)).toEqual(['k2']);
  });

  it('combines the era and government filters', () => {
    expect(filterTimeline(empires, 'Middle', 'early')).toEqual([]);
  });
});

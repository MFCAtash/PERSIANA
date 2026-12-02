import { describe, expect, it } from 'vitest';
import type { ListingItem } from '../src/lib/listing';
import { relatedScore, relatedTo } from '../src/lib/related';

const w = (slug: string, order: number, o: Partial<ListingItem> = {}): ListingItem => ({ slug, order, name: slug, category: 'cultural', type: 'single', provinces: [], periods: [], year: null, ...o });

describe('related works', () => {
  const all = [
    w('a', 1, { provinces: ['fars'], periods: ['achaemenid'] }),
    w('b', 2, { provinces: ['fars'], periods: ['achaemenid'] }),
    w('c', 3, { provinces: ['fars'] }),
    w('d', 4, { periods: ['achaemenid'] }),
    w('n', 5, { category: 'natural', type: 'serial' }),
  ];
  it('scores province > period > category > type', () => {
    expect(relatedScore(all[0]!, all[1]!)).toBe(3 + 2 + 1 + 0.5);
    expect(relatedScore(all[0]!, all[4]!)).toBe(0);
  });
  it('best first, never itself, stable ties', () => {
    expect(relatedTo('a', all).map((x) => x.slug)).toEqual(['b', 'c', 'd']);
  });
  it('limits and ignores unrelated works', () => {
    expect(relatedTo('a', all, 2)).toHaveLength(2);
    expect(relatedTo('n', all)).toEqual([]);
  });
  it('unknown slug → nothing', () => expect(relatedTo('zzz', all)).toEqual([]));
});

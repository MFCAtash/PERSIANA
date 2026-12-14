import { describe, expect, it } from 'vitest';
import { applyListing, facet, type ListingItem } from '../src/lib/listing';
import { DEFAULT_STATE } from '../src/lib/url-state';

/** The listing engine's less-travelled branches: distance, name, relevance fallback, era/UNESCO, `all`. */
const it_ = (slug: string, order: number, over: Partial<ListingItem> = {}): ListingItem => ({
  slug,
  order,
  name: slug,
  category: 'cultural',
  type: 'single',
  provinces: [],
  periods: [],
  year: 2000 + order,
  ...over,
});

describe('listing engine', () => {
  it('options.all returns the whole filtered list on a single page', () => {
    const all = Array.from({ length: 8 }, (_, i) => it_(`w${i + 1}`, i + 1));
    const r = applyListing(all, DEFAULT_STATE, 'fa', null, { all: true });
    expect(r.items).toHaveLength(8);
    expect(r.page).toBe(1);
    expect(r.pageCount).toBe(1);
  });

  it('filters by era and by UNESCO status', () => {
    const all = [
      it_('a', 1, { eras: ['ancient'], unesco: true }),
      it_('b', 2, { eras: ['islamic'], unesco: false }),
      it_('c', 3, { eras: ['ancient'] }),
    ];
    expect(applyListing(all, { ...DEFAULT_STATE, era: 'ancient' }, 'fa').items.map((w) => w.slug)).toEqual(['a', 'c']);
    expect(applyListing(all, { ...DEFAULT_STATE, unesco: true }, 'fa').items.map((w) => w.slug)).toEqual(['a']);
    expect(applyListing(all, { ...DEFAULT_STATE, era: 'islamic', unesco: true }, 'fa').items).toEqual([]);
  });

  it('relevance sort without a rank falls back to content order', () => {
    const all = [it_('b', 2), it_('a', 1)];
    expect(applyListing(all, { ...DEFAULT_STATE, sort: 'relevance' }, 'fa').items.map((w) => w.slug)).toEqual(['a', 'b']);
  });

  it('sorts by localised name', () => {
    const all = [it_('b', 2, { name: 'beta' }), it_('a', 1, { name: 'Alpha' })];
    expect(applyListing(all, { ...DEFAULT_STATE, sort: 'name' }, 'en').items.map((w) => w.slug)).toEqual(['a', 'b']);
  });

  it('sorts by distance from the reader, unmapped works last', () => {
    const reader = { lat: 35.7, lng: 51.4 };
    const all = [
      it_('far', 1, { lat: 29.6, lng: 52.5 }), // Shiraz
      it_('near', 2, { lat: 35.8, lng: 51.5 }), // Tehran
      it_('unknown', 3),
    ];
    const r = applyListing(all, { ...DEFAULT_STATE, sort: 'distance', ...reader }, 'fa');
    expect(r.items.map((w) => w.slug)).toEqual(['near', 'far', 'unknown']);
  });

  it('ignores distance sort when the reader position is unknown', () => {
    const all = [it_('b', 2, { lat: 29.6, lng: 52.5 }), it_('a', 1, { lat: 35.8, lng: 51.5 })];
    expect(applyListing(all, { ...DEFAULT_STATE, sort: 'distance' }, 'fa').items.map((w) => w.slug)).toEqual(['b', 'a']);
  });

  it('facet counts for periods ignore the period filter itself', () => {
    const all = [it_('a', 1, { periods: ['achaemenid'] }), it_('b', 2, { periods: ['achaemenid', 'sasanian'] }), it_('c', 3, { periods: ['sasanian'] })];
    const p = facet(all, 'periods', { ...DEFAULT_STATE, period: 'achaemenid' });
    expect(p).toEqual([
      { value: 'achaemenid', count: 2 },
      { value: 'sasanian', count: 2 },
    ]);
  });

  it('facet honours the other filters (category/type)', () => {
    const all = [it_('a', 1, { category: 'natural', provinces: ['fars'] }), it_('b', 2, { provinces: ['fars'] })];
    expect(facet(all, 'provinces', { ...DEFAULT_STATE, category: 'natural' })).toEqual([{ value: 'fars', count: 1 }]);
  });
});

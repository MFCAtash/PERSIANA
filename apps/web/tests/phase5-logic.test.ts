import { describe, expect, it } from 'vitest';
import { FAVORITES_KEY, MAX_FAVORITES, onlyKnown, parseFavorites, serializeFavorites, toggleFavorite } from '../src/lib/favorites';
import { applyListing, facet, PAGE_SIZE, type ListingItem } from '../src/lib/listing';
import { periodKeys, periodLabel, provinceKeys, provinceLabel, provinceLine } from '../src/lib/taxonomy';
import { DEFAULT_STATE, parseListingState, serializeListingState, withChange } from '../src/lib/url-state';

const item = (slug: string, order: number, over: Partial<ListingItem> = {}): ListingItem => ({
  slug, order, name: slug, category: 'cultural', type: 'single', provinces: [], periods: [], year: 2000 + order, ...over,
});

describe('taxonomy', () => {
  it('splits composite provinces', () => {
    expect(provinceKeys('گلستان، مازندران و گیلان')).toEqual(['golestan', 'mazandaran', 'gilan']);
    expect(provinceKeys('آذربایجان غربی و آذربایجان شرقی')).toEqual(['west-azerbaijan', 'east-azerbaijan']);
    expect(provinceKeys('جایی ناشناخته')).toEqual([]);
    expect(provinceKeys(undefined)).toEqual([]);
  });
  it('finds periods by stem, several per work', () => {
    expect(periodKeys('هخامنشی')).toEqual(['achaemenid']);
    expect(periodKeys('ساسانی (دوره اوج)؛ با لایه‌های ماد، هخامنشی، اشکانی و ایلخانی')).toEqual(['median', 'achaemenid', 'parthian', 'sasanian', 'ilkhanid']);
    expect(periodKeys('زیست‌بوم کهن (حدود ۲۵ تا ۵۰ میلیون سال)')).toEqual([]);
  });
  it('province line is localised', () => {
    expect(provinceLine('فارس، اصفهان و یزد', 'en')).toBe('Fars, Isfahan, Yazd');
    expect(provinceLine('فارس', 'fa')).toBe('فارس');
  });
  it('falls back to the raw key for an unknown label, and returns nothing for an unmatched line', () => {
    expect(provinceLabel('unknown', 'en')).toBe('unknown');
    expect(periodLabel('unknown', 'fa')).toBe('unknown');
    expect(provinceLine('جایی ناشناخته', 'en')).toBe('');
    expect(provinceLine(undefined, 'fa')).toBe('');
  });
});

describe('url state', () => {
  it('defaults are omitted', () => {
    expect(serializeListingState(DEFAULT_STATE)).toBe('');
  });
  it('round-trips', () => {
    const s = { ...DEFAULT_STATE, q: 'تخت', category: 'cultural' as const, province: 'fars', sort: 'year' as const, page: 2 };
    expect(parseListingState(serializeListingState(s))).toEqual(s);
  });
  it('serialises every non-default filter in a stable order', () => {
    const s = {
      ...DEFAULT_STATE,
      q: ' تخت ',
      category: 'cultural' as const,
      type: 'serial' as const,
      province: 'fars',
      period: 'achaemenid',
      era: 'ancient' as const,
      unesco: true,
      near: true,
      sort: 'distance' as const,
      page: 3,
    };
    const encoded = serializeListingState(s);
    expect(encoded).toBe('?q=%D8%AA%D8%AE%D8%AA&category=cultural&type=serial&province=fars&period=achaemenid&era=ancient&unesco=1&near=1&sort=distance&page=3');
    expect(parseListingState(encoded)).toEqual({ ...s, q: 'تخت' });
  });
  it('bad input falls back without throwing', () => {
    const s = parseListingState('?category=evil&sort=drop&page=-3&province=A B&type=x');
    expect(s).toEqual(DEFAULT_STATE);
    expect(parseListingState('?page=abc').page).toBe(1);
  });
  it('a filter change resets the page, a page change keeps filters', () => {
    const s = { ...DEFAULT_STATE, category: 'cultural' as const, page: 3 };
    expect(withChange(s, { type: 'serial' }).page).toBe(1);
    expect(withChange(s, { page: 2 })).toEqual({ ...s, page: 2 });
  });
});

describe('listing', () => {
  const all = Array.from({ length: 8 }, (_, i) => item(`w${i + 1}`, i + 1, { category: i === 7 ? 'natural' : 'cultural', type: i % 2 ? 'serial' : 'single', provinces: i < 3 ? ['fars'] : ['yazd'], periods: i < 2 ? ['achaemenid'] : [] }));
  it('pages and counts', () => {
    const r = applyListing(all, DEFAULT_STATE, 'fa');
    expect(r.total).toBe(8);
    expect(r.items).toHaveLength(PAGE_SIZE);
    expect(r.pageCount).toBe(2);
    expect(applyListing(all, { ...DEFAULT_STATE, page: 99 }, 'fa').page).toBe(2);
  });
  it('filters combine (AND)', () => {
    expect(applyListing(all, { ...DEFAULT_STATE, category: 'natural' }, 'fa').items.map((w) => w.slug)).toEqual(['w8']);
    expect(applyListing(all, { ...DEFAULT_STATE, province: 'fars', type: 'serial' }, 'fa').items.map((w) => w.slug)).toEqual(['w2']);
  });
  it('search rank decides order and membership', () => {
    const r = applyListing(all, { ...DEFAULT_STATE, q: 'x' }, 'fa', ['w5', 'w2']);
    expect(r.items.map((w) => w.slug)).toEqual(['w5', 'w2']);
    expect(applyListing(all, { ...DEFAULT_STATE, q: 'x' }, 'fa', null).total).toBe(8);
  });
  it('sorts by year', () => {
    const r = applyListing([item('b', 2, { year: 1990 }), item('a', 1, { year: 2010 }), item('c', 3, { year: null })], { ...DEFAULT_STATE, sort: 'year' }, 'en');
    expect(r.items.map((w) => w.slug)).toEqual(['b', 'a', 'c']);
  });
  it('facet counts ignore the facet’s own filter', () => {
    const f = facet(all, 'provinces', { ...DEFAULT_STATE, province: 'fars' });
    expect(f).toEqual([{ value: 'yazd', count: 5 }, { value: 'fars', count: 3 }]);
  });
});

describe('favorites storage', () => {
  it('key is versioned', () => expect(FAVORITES_KEY).toMatch(/:v2$/));
  it('parses tolerantly and migrates v1 work slugs', () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('not json')).toEqual([]);
    expect(parseFavorites('[1,2]')).toEqual([]);
    expect(parseFavorites('{"v":1,"ids":["persepolis","persepolis","<script>",5,"bisotun"]}')).toEqual(['work:persepolis', 'work:bisotun']);
    expect(parseFavorites('{"v":2,"ids":["king:cyrus","empire:achaemenid","junk:x","<script>","work:bisotun"]}')).toEqual(['king:cyrus', 'empire:achaemenid', 'work:bisotun']);
  });
  it('round-trips and toggles', () => {
    expect(parseFavorites(serializeFavorites(['work:a', 'king:b']))).toEqual(['work:a', 'king:b']);
    expect(toggleFavorite(['work:a'], 'king:b')).toEqual(['work:a', 'king:b']);
    expect(toggleFavorite(['work:a', 'king:b'], 'work:a')).toEqual(['king:b']);
    expect(toggleFavorite(['work:a'], 'Bad Id!')).toEqual(['work:a']);
    expect(toggleFavorite(['work:a'], 'king:Bad!')).toEqual(['work:a']);
  });
  it('is capped', () => {
    const many = Array.from({ length: MAX_FAVORITES + 5 }, (_, i) => `work:w${i}`);
    expect(parseFavorites(serializeFavorites(many))).toHaveLength(MAX_FAVORITES);
  });
  it('drops ids that no longer exist', () => expect(onlyKnown(['work:a', 'king:gone'], new Set(['work:a']))).toEqual(['work:a']));
});

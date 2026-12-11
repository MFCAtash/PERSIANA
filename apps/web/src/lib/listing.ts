/** Pure filtering / sorting / paging of the works list (roadmap 5.3). The page renders cards on the server; the browser only decides which to show. */
import type { Locale } from '@persiana/shared-utils';
import type { ListingState } from './url-state';

export const PAGE_SIZE = 6;

export interface ListingItem {
  slug: string;
  /** content order (intake order) */
  order: number;
  name: string;
  category: string;
  type: 'single' | 'serial';
  provinces: string[];
  periods: string[];
  year: number | null;
  /** Advanced filters. Optional so hand-written test fixtures stay valid. */
  eras?: string[];
  unesco?: boolean;
  lat?: number;
  lng?: number;
}
export interface ListingResult { items: ListingItem[]; total: number; page: number; pageCount: number }

/**
 * `rank` = slugs in search-relevance order (null/undefined when there is no query or the index has not loaded yet).
 * `options.all` returns the whole (already filtered) list on one page: the unfiltered catalogue shows every
 * work, and paging at PAGE_SIZE only applies once the reader sorts or filters.
 */
export function applyListing(all: ListingItem[], state: ListingState, locale: Locale, rank?: readonly string[] | null, options: { all?: boolean } = {}): ListingResult {
  let list = all.filter((w) =>
    (state.category === 'all' || w.category === state.category) &&
    (state.type === 'all' || w.type === state.type) &&
    (!state.province || w.provinces.includes(state.province)) &&
    (!state.period || w.periods.includes(state.period)) &&
    (state.era === 'all' || (w.eras ?? []).includes(state.era)) &&
    (!state.unesco || w.unesco === true));

  const ranked = state.q.trim() && rank ? rank : null;
  if (ranked) {
    const pos = new Map(ranked.map((s, i) => [s, i]));
    list = list.filter((w) => pos.has(w.slug));
    if (state.sort === 'relevance') list = [...list].sort((a, b) => (pos.get(a.slug) ?? 0) - (pos.get(b.slug) ?? 0));
  } else if (state.sort === 'relevance') {
    list = [...list].sort((a, b) => a.order - b.order);
  }
  if (state.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, locale));
  if (state.sort === 'year') list = [...list].sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.order - b.order);
  if (state.sort === 'distance' && state.lat !== undefined && state.lng !== undefined) {
    const d = (w: ListingItem) => {
      if (w.lat === undefined || w.lng === undefined) return Infinity;
      const r = Math.PI / 180;
      const dLat = (w.lat - state.lat!) * r;
      const dLng = (w.lng - state.lng!) * r;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(state.lat! * r) * Math.cos(w.lat * r) * Math.sin(dLng / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    };
    list = [...list].sort((a, b) => d(a) - d(b) || a.order - b.order);
  }

  const total = list.length;
  if (options.all) return { items: list, total, page: 1, pageCount: 1 };
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, state.page), pageCount);
  return { items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, pageCount };
}

/** Facet values with counts, over the items that match every OTHER filter (so counts never promise empty results). */
export function facet(all: ListingItem[], key: 'provinces' | 'periods', state: ListingState): { value: string; count: number }[] {
  const pool = all.filter((w) =>
    (state.category === 'all' || w.category === state.category) &&
    (state.type === 'all' || w.type === state.type) &&
    (key === 'provinces' || !state.province || w.provinces.includes(state.province)) &&
    (key === 'periods' || !state.period || w.periods.includes(state.period)) &&
    (state.era === 'all' || (w.eras ?? []).includes(state.era)) &&
    (!state.unesco || w.unesco === true));
  const counts = new Map<string, number>();
  for (const w of pool) for (const v of w[key]) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

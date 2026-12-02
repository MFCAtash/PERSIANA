/**
 * Listing filters in the URL (roadmap 5.3 "nuqs"; ADR-0014 explains why this is a tiny typed parser instead of the nuqs package).
 * Contract (docs/sitemap-and-urls.md): q, category, type, province, period, sort (relevance|name|year), page.
 * Defaults are omitted from the URL; unknown or malformed values fall back to the default, never throw.
 */
export const CATEGORIES = ['all', 'cultural', 'natural', 'intangible', 'tentative'] as const;
export const TYPES = ['all', 'single', 'serial'] as const;
export const SORTS = ['relevance', 'name', 'year', 'distance'] as const;
export const ERAS = ['all', 'ancient', 'islamic'] as const;
export type Category = (typeof CATEGORIES)[number];
export type WorkType = (typeof TYPES)[number];
export type SortKey = (typeof SORTS)[number];
export type Era = (typeof ERAS)[number];

export interface ListingState {
  q: string; category: Category; type: WorkType; province: string; period: string;
  era: Era; unesco: boolean; near: boolean; sort: SortKey; page: number;
  /** Optional browser geolocation, used by the distance sort; never serialised. */
  lat?: number; lng?: number;
}
export const DEFAULT_STATE: ListingState = { q: '', category: 'all', type: 'all', province: '', period: '', era: 'all', unesco: false, near: false, sort: 'relevance', page: 1 };

const oneOf = <T extends string>(list: readonly T[], v: string | null, d: T): T => (v !== null && (list as readonly string[]).includes(v) ? (v as T) : d);
const keyLike = (v: string | null): string => (v && /^[a-z0-9-]{1,40}$/.test(v) ? v : '');

export function parseListingState(search: string | URLSearchParams): ListingState {
  const p = typeof search === 'string' ? new URLSearchParams(search) : search;
  const page = Number.parseInt(p.get('page') ?? '', 10);
  return {
    q: (p.get('q') ?? '').slice(0, 80),
    category: oneOf(CATEGORIES, p.get('category'), 'all'),
    type: oneOf(TYPES, p.get('type'), 'all'),
    province: keyLike(p.get('province')),
    period: keyLike(p.get('period')),
    era: oneOf(ERAS, p.get('era'), 'all'),
    unesco: p.get('unesco') === '1',
    near: p.get('near') === '1',
    sort: oneOf(SORTS, p.get('sort'), 'relevance'),
    page: Number.isFinite(page) && page >= 1 && page <= 999 ? page : 1,
  };
}

/** "" when everything is default, otherwise "?a=b&c=d" (stable key order). */
export function serializeListingState(s: ListingState): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set('q', s.q.trim());
  if (s.category !== 'all') p.set('category', s.category);
  if (s.type !== 'all') p.set('type', s.type);
  if (s.province) p.set('province', s.province);
  if (s.period) p.set('period', s.period);
  if (s.era !== 'all') p.set('era', s.era);
  if (s.unesco) p.set('unesco', '1');
  if (s.near) p.set('near', '1');
  if (s.sort !== 'relevance') p.set('sort', s.sort);
  if (s.page > 1) p.set('page', String(s.page));
  const out = p.toString();
  return out ? `?${out}` : '';
}

/** Any change to a filter resets paging; a page change alone keeps the filters. */
export function withChange(s: ListingState, change: Partial<ListingState>): ListingState {
  const next = { ...s, ...change };
  return 'page' in change ? next : { ...next, page: 1 };
}

/**
 * Favourites (roadmap 5.10) — pure storage logic. Only work slugs are stored; no personal data, no cookies, nothing leaves the browser.
 * Key is versioned: a future format change bumps `v1` → `v2` and old data is ignored, never mis-read.
 */
export const FAVORITES_KEY = 'persiana:favorites:v1';
export const FAVORITES_EVENT = 'persiana:favorites-changed';
export const MAX_FAVORITES = 200;
const SLUG = /^[a-z0-9-]{1,80}$/;

/** Tolerant: null, bad JSON, wrong shape, duplicates, junk ids → cleaned list (never throws). */
export function parseFavorites(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    const ids = data && typeof data === 'object' && !Array.isArray(data) ? (data as { ids?: unknown }).ids : null;
    if (!Array.isArray(ids)) return [];
    return [...new Set(ids.filter((x): x is string => typeof x === 'string' && SLUG.test(x)))].slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}
export const serializeFavorites = (ids: readonly string[]): string => JSON.stringify({ v: 1, ids: [...new Set(ids)].slice(0, MAX_FAVORITES) });

export function toggleFavorite(ids: readonly string[], id: string): string[] {
  if (!SLUG.test(id)) return [...ids];
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-MAX_FAVORITES);
}
/** Keeps only ids that still exist as works (a removed work must not leave a ghost entry). */
export const onlyKnown = (ids: readonly string[], known: ReadonlySet<string>): string[] => ids.filter((i) => known.has(i));

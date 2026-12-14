/**
 * Favourites (roadmap 5.10) — pure storage logic. Works, kings and governments are stored by a typed id
 * (`work:persepolis`, `king:cyrus-the-great`, `empire:achaemenid`); no personal data, no cookies, nothing leaves the browser.
 * v2 adds the kind prefix. v1 payloads (bare work slugs) are still read and are understood as works; they are never mis-read.
 */
export const FAVORITES_KEY = 'persiana:favorites:v2';
export const LEGACY_FAVORITES_KEY = 'persiana:favorites:v1';
export const FAVORITES_EVENT = 'persiana:favorites-changed';
export const MAX_FAVORITES = 200;

export type FavoriteKind = 'work' | 'king' | 'empire';
const SLUG = /^[a-z0-9-]{1,80}$/;
const TYPED = /^(work|king|empire):([a-z0-9-]{1,80})$/;

export const favoriteId = (kind: FavoriteKind, slug: string): string => `${kind}:${slug}`;

/** `"king:cyrus"` → `{ kind: 'king', slug: 'cyrus' }`; anything else → null. */
export function parseFavoriteId(id: string): { kind: FavoriteKind; slug: string } | null {
  const match = TYPED.exec(id);
  if (!match) return null;
  const [, kind, slug] = match;
  return kind && slug ? { kind: kind as FavoriteKind, slug } : null;
}

/** Tolerant: null, bad JSON, wrong shape, duplicates, junk ids → cleaned list (never throws). Bare v1 slugs become work ids. */
export function parseFavorites(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    const ids = data && typeof data === 'object' && !Array.isArray(data) ? (data as { ids?: unknown }).ids : null;
    if (!Array.isArray(ids)) return [];
    const cleaned = ids.flatMap((x): string[] => {
      if (typeof x !== 'string') return [];
      return TYPED.test(x) ? [x] : SLUG.test(x) ? [`work:${x}`] : [];
    });
    return [...new Set(cleaned)].slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}
export const serializeFavorites = (ids: readonly string[]): string => JSON.stringify({ v: 2, ids: [...new Set(ids)].slice(0, MAX_FAVORITES) });

export function toggleFavorite(ids: readonly string[], id: string): string[] {
  if (!TYPED.test(id)) return [...ids];
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-MAX_FAVORITES);
}
/** Keeps only ids that still exist (a removed work/king/government must not leave a ghost entry). */
export const onlyKnown = (ids: readonly string[], known: ReadonlySet<string>): string[] => ids.filter((i) => known.has(i));

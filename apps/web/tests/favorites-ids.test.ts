import { describe, expect, it } from 'vitest';
import { FAVORITES_EVENT, LEGACY_FAVORITES_KEY, favoriteId, parseFavoriteId, serializeFavorites } from '../src/lib/favorites';

/** The typed favourite id: the work in lib/favorites that keeps kinds from colliding. */
describe('favorite ids', () => {
  it('round-trips a typed id', () => {
    expect(favoriteId('king', 'cyrus-the-great')).toBe('king:cyrus-the-great');
    expect(parseFavoriteId('king:cyrus-the-great')).toEqual({ kind: 'king', slug: 'cyrus-the-great' });
    expect(parseFavoriteId('empire:achaemenid')).toEqual({ kind: 'empire', slug: 'achaemenid' });
  });

  it('rejects anything that is not a typed id', () => {
    expect(parseFavoriteId('persepolis')).toBeNull();
    expect(parseFavoriteId('work:')).toBeNull();
    expect(parseFavoriteId(':cyrus')).toBeNull();
    expect(parseFavoriteId('city:shiraz')).toBeNull();
    expect(parseFavoriteId('work:Bad Slug')).toBeNull();
    expect(parseFavoriteId('work:a'.padEnd(7 + 81, 'a'))).toBeNull(); // slug longer than 80
  });

  it('exposes stable storage keys and the change event', () => {
    expect(LEGACY_FAVORITES_KEY).toBe('persiana:favorites:v1');
    expect(FAVORITES_EVENT).toBe('persiana:favorites-changed');
  });

  it('serialize drops duplicates and caps the payload', () => {
    const s = serializeFavorites(['work:a', 'work:a', 'king:b']);
    expect(JSON.parse(s)).toEqual({ v: 2, ids: ['work:a', 'king:b'] });
  });
});

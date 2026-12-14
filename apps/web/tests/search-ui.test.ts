import { describe, expect, it } from 'vitest';
import type { Hit } from '@persiana/search';
import { hasPage, hitHref, linkable, moveIndex } from '../src/lib/search-ui';

const hit = (slug: string, kind: Hit['kind']): Hit => ({ slug, kind, title: slug, score: 1 });

describe('search dialog helpers', () => {
  it('links heritage works, kings and empires; other kinds have no page', () => {
    expect(hasPage(hit('a', 'heritage'))).toBe(true);
    expect(hasPage(hit('cyrus', 'king'))).toBe(true);
    expect(hasPage(hit('sasanian', 'empire'))).toBe(true);
    expect(
      linkable([hit('a', 'heritage'), hit('b', 'article'), hit('c', 'architecture'), hit('cyrus', 'king'), hit('sasanian', 'empire')]).map((h) => h.slug),
    ).toEqual(['a', 'cyrus', 'sasanian']);
  });
  it('builds locale-less hrefs per kind (the i18n Link adds the locale)', () => {
    expect(hitHref({ slug: 'persepolis', kind: 'heritage' })).toBe('/works/persepolis');
    expect(hitHref({ slug: 'cyrus-the-great', kind: 'king' })).toBe('/kings/cyrus-the-great');
    expect(hitHref({ slug: 'sasanian', kind: 'empire' })).toBe('/empires/sasanian');
  });
  it('arrow navigation stays inside the list and returns to the input', () => {
    expect(moveIndex(-1, 1, 3)).toBe(0);
    expect(moveIndex(0, 1, 3)).toBe(1);
    expect(moveIndex(2, 1, 3)).toBe(2);
    expect(moveIndex(0, -1, 3)).toBe(-1);
    expect(moveIndex(-1, 1, 0)).toBe(-1);
  });
});

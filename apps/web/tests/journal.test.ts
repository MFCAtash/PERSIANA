import { describe, expect, it } from 'vitest';
import { isListable, JournalFrontmatterSchema, sortArticles } from '@/lib/journal-model';

const fm = (o: Record<string, unknown> = {}) => JournalFrontmatterSchema.parse({ slug: 'a', locale: 'fa', title: 'T', status: 'published', verified: true, sources: [{ title: 's', tier: 1 }], ...o });

describe('journal model', () => {
  it('lists only published + verified + sourced articles', () => {
    expect(isListable(fm())).toBe(true);
    expect(isListable(fm({ status: 'reviewed' }))).toBe(false);
    expect(isListable(fm({ verified: false }))).toBe(false);
    expect(isListable(fm({ sources: [] }))).toBe(false);
  });
  it('rejects bad slugs and dates', () => {
    expect(JournalFrontmatterSchema.safeParse({ slug: 'Bad Slug', locale: 'fa', title: 't', status: 'draft', verified: false }).success).toBe(false);
    expect(JournalFrontmatterSchema.safeParse({ slug: 'a', locale: 'fa', title: 't', status: 'draft', verified: false, published_at: '1405/08/15' }).success).toBe(false);
  });
  it('sorts newest first, undated last, stable by slug', () => {
    const l = [{ slug: 'b' }, { slug: 'a', published_at: '2026-01-01' }, { slug: 'c', published_at: '2026-06-01' }, { slug: 'a2' }];
    expect(sortArticles(l).map((x) => x.slug)).toEqual(['c', 'a', 'a2', 'b']);
  });
});

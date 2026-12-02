import { describe, expect, it } from 'vitest';
import { buildDocs, dice, search, type RawDoc } from '../src';

const raw: RawDoc[] = [
  { slug: 'persepolis', kind: 'heritage', title: 'تخت جمشید', aliases: ['پارسه', 'Parsa', 'Persepolis'], province: 'فارس', period: 'هخامنشی', category: 'cultural' },
  { slug: 'pasargadae', kind: 'heritage', title: 'پاسارگاد', aliases: ['Pasargadae'], province: 'فارس', period: 'هخامنشی', category: 'cultural' },
  { slug: 'naqsh-e-jahan', kind: 'heritage', title: 'میدان نقش جهان', aliases: ['Naqsh-e Jahan'], province: 'اصفهان', period: 'صفوی', category: 'cultural' },
  { slug: 'hyrcanian-forests', kind: 'heritage', title: 'جنگل‌های هیرکانی', province: 'گیلان', category: 'natural' },
];
const docs = buildDocs(raw);
const top = (q: string, o = {}) => search(docs, q, o).map((h) => h.slug);

describe('search', () => {
  it('finds by exact and prefix title', () => {
    expect(top('تخت جمشید')[0]).toBe('persepolis');
    expect(top('تخ')[0]).toBe('persepolis');
  });
  it('folds Arabic letterforms, diacritics, ZWNJ and digits', () => {
    expect(top('تَخت')[0]).toBe('persepolis');
    expect(top('جنگلهای هیرکانی')[0]).toBe('hyrcanian-forests'); // without ZWNJ
    expect(top('جنگل‌های هیرکانی')[0]).toBe('hyrcanian-forests');
  });
  it('matches aliases and Latin names case-insensitively', () => {
    expect(top('parsa')[0]).toBe('persepolis');
    expect(top('PERSEPOLIS')[0]).toBe('persepolis');
    expect(top('پارسه')[0]).toBe('persepolis');
  });
  it('matches province / period (all terms must match)', () => {
    expect(top('فارس').sort()).toEqual(['pasargadae', 'persepolis']);
    expect(top('صفوی اصفهان')).toEqual(['naqsh-e-jahan']);
    expect(top('صفوی فارس')).toEqual([]);
  });
  it('ranks title above province matches', () => {
    expect(top('فارس')).not.toContain('naqsh-e-jahan');
    const hits = search(docs, 'پاسارگاد');
    expect(hits[0]!.slug).toBe('pasargadae');
  });
  it('filters by category', () => {
    expect(top('گ', { category: 'natural' })).toEqual(['hyrcanian-forests']);
  });
  it('typo tolerance only when nothing matched', () => {
    expect(top('تخت جمشیذ')[0]).toBe('persepolis'); // one wrong letter
    expect(top('zzzzzz')).toEqual([]);
  });
  it('empty or whitespace query returns nothing; limit is honoured', () => {
    expect(top('   ')).toEqual([]);
    expect(search(docs, 'ا', { limit: 1 })).toHaveLength(1);
  });
  it('dice basics', () => {
    expect(dice('abc', 'abc')).toBe(1);
    expect(dice('', 'abc')).toBe(0);
  });
});

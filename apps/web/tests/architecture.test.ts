import { describe, expect, it } from 'vitest';
import { ARCH_ELEMENTS, getElement, worksMentioning } from '@/lib/architecture';

describe('architecture elements', () => {
  it('keys are unique URL-safe slugs', () => {
    const keys = ARCH_ELEMENTS.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    keys.forEach((k) => expect(k).toMatch(/^[a-z]+(-[a-z]+)*$/));
  });
  it('getElement', () => {
    expect(getElement('iwan')?.fa).toBe('ایوان');
    expect(getElement('nope')).toBeUndefined();
  });
  it('worksMentioning matches the term as a word start, not inside another word', () => {
    const iwan = getElement('iwan')!;
    const works = [
      { work: { slug: 'a' }, text: 'در این بنا یک ایوان بزرگ هست' },
      { work: { slug: 'b' }, text: 'کتابخانه و بنای دیگر' },
      { work: { slug: 'c' }, text: 'ایوان' },
      { work: { slug: 'd' }, text: 'تایوان' }, // contains the letters but is another word
      { work: { slug: 'e' }, text: '' },
    ];
    expect(worksMentioning(iwan, works).map((w) => w.slug)).toEqual(['a', 'c']);
  });
});

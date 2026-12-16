import { describe, expect, it } from 'vitest';
import { countWords, formatDate, readingMinutes } from '@/lib/reading';

describe('reading helpers', () => {
  it('counts words without counting markdown syntax, code or URLs', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('سلام دنیا')).toBe(2);
    expect(countWords('## عنوان\n\nمتن **مهم** و [پیوند](https://example.org/a-b).')).toBe(5);
    expect(countWords('```\nconst x = 1;\n```\nمتن')).toBe(1);
    expect(countWords('<Cite n={3} /> متن')).toBe(1);
    expect(countWords('![تصویر](https://example.org/a.jpg) متن')).toBe(1);
  });

  it('returns whole minutes and never zero for a non-empty body', () => {
    expect(readingMinutes('', 'fa')).toBe(0);
    expect(readingMinutes('یک واژه', 'fa')).toBe(1);
    expect(readingMinutes('word '.repeat(180), 'fa')).toBe(1);
    expect(readingMinutes('word '.repeat(181), 'fa')).toBe(2);
    expect(readingMinutes('word '.repeat(200), 'en')).toBe(1);
    expect(readingMinutes('word '.repeat(201), 'en')).toBe(2);
  });

  it('formats dates in the Persian and Gregorian calendars', () => {
    expect(formatDate('2026-12-16', 'fa')).toBe('۲۵ آذر ۱۴۰۵');
    expect(formatDate('2026-12-16', 'en')).toBe('16 December 2026');
    expect(formatDate('not-a-date', 'en')).toBe('not-a-date');
  });
});

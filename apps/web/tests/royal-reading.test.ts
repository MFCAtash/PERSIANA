import { describe, expect, it } from 'vitest';
import { royalToc, TIMELINE_SECTION_ID } from '../src/lib/royal/reading';
import type { RoyalBody } from '../src/lib/royal/types';

const body = (source: string): RoyalBody => ({ locale: 'fa', file: 'fa.md', format: 'md', source });

describe('royal record contents', () => {
  it('lists the body level-2 headings with the renderer section ids', () => {
    const toc = royalToc(body('متن سرآغاز بدون سرصفحه.\n\n## زندگینامه\n\nمتن.\n\n## میراث\n'));
    expect(toc).toEqual([
      { id: 'sec-1', label: 'زندگینامه' },
      { id: 'sec-2', label: 'میراث' },
    ]);
  });

  it('appends the timeline heading last, matching the article order', () => {
    const toc = royalToc(body('## یک\n\n## دو\n'), 'گاه‌شمار زندگی و حکومت');
    expect(toc.map((h) => h.label)).toEqual(['یک', 'دو', 'گاه‌شمار زندگی و حکومت']);
    expect(toc.at(-1)?.id).toBe(TIMELINE_SECTION_ID);
  });

  it('returns only the timeline entry when the locale has no body', () => {
    expect(royalToc(null, 'گاه‌شمار')).toEqual([{ id: TIMELINE_SECTION_ID, label: 'گاه‌شمار' }]);
  });

  it('returns nothing for a body without sections and no timeline', () => {
    expect(royalToc(body('فقط یک بند متن.')).length).toBe(0);
    expect(royalToc(null, null)).toEqual([]);
  });

  it('ignores headings inside code fences, like the renderer', () => {
    const source = '## واقعی\n\n```\n## درون کد\n```\n';
    expect(royalToc(body(source))).toEqual([{ id: 'sec-1', label: 'واقعی' }]);
  });
});

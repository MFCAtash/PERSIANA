import { describe, expect, it } from 'vitest';
import { extractToc, splitLeadHeading } from '@/lib/toc';

describe('toc', () => {
  const md = '# عنوان\n\n## تاریخچه\ntext\n```\n## not a heading\n```\n## تاریخچه\n### sub\n## معماری\n';
  it('extracts level-2 headings, skips fences, de-duplicates ids like rehype-slug', () => {
    const t = extractToc(md);
    expect(t.map((h) => h.label)).toEqual(['تاریخچه', 'تاریخچه', 'معماری']);
    expect(t[0]!.id).not.toBe(t[1]!.id);
  });
  it('splits the lead heading', () => {
    expect(splitLeadHeading(md).title).toBe('عنوان');
    expect(splitLeadHeading('no heading').title).toBeNull();
  });
});

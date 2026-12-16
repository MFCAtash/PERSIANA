import { describe, expect, it } from 'vitest';
import { liveFactLines, type LiveFactLabels } from '@/lib/work-facts';

const labels: LiveFactLabels = {
  unescoId: 'UNESCO ID',
  province: 'Province',
  period: 'Period',
  type: 'Type',
  inscribed: 'Inscribed',
  criteria: 'Criteria',
  confidence: 'Confidence',
};

const detail = {
  unesco_id: 114,
  province: { name: { fa: 'فارس', en: 'Fars' } },
  period: { name: { fa: 'هخامنشی', en: 'Achaemenid' } },
  category: 'cultural',
  unesco_year: 1979,
  criteria: ['i', 'iii', 'vi'],
  confidence: 'confirmed',
};

describe('liveFactLines', () => {
  it('derives localized facts from the canonical record', () => {
    expect(liveFactLines(detail, 'en', labels, 'Cultural')).toEqual([
      { label: 'UNESCO ID', value: '114' },
      { label: 'Province', value: 'Fars' },
      { label: 'Period', value: 'Achaemenid' },
      { label: 'Type', value: 'Cultural' },
      { label: 'Inscribed', value: '1979' },
      { label: 'Criteria', value: 'i, iii, vi' },
      { label: 'Confidence', value: 'confirmed' },
    ]);
  });

  it('localizes digits for Persian and marks unverified confidence', () => {
    const lines = liveFactLines({ ...detail, confidence: 'unverified' }, 'fa', labels, 'فرهنگی');
    expect(lines[0]?.value).toBe('۱۱۴');
    expect(lines.at(-1)).toMatchObject({ value: 'unverified', warning: true });
  });

  it('omits optional fields the record does not carry (never invents a gap filler)', () => {
    const lines = liveFactLines({ unesco_id: 1, category: 'natural', confidence: 'probable' }, 'en', labels, 'Natural');
    expect(lines.map((f) => f.label)).toEqual(['UNESCO ID', 'Type', 'Confidence']);
    expect(lines.every((f) => !f.warning)).toBe(true);
  });
});

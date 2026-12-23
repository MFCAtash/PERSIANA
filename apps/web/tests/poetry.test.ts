import { describe, expect, it } from 'vitest';
import { EPIGRAPH_SLUGS, epigraphFor } from '../src/lib/poetry';
import { work } from './factories';

describe('work epigraphs', () => {
  it('returns the Persian couplet and the poet name in Persian', () => {
    const p = epigraphFor(work({ slug: 'persepolis' }), 'fa');
    expect(p.verse).toContain('پی افکندم');
    expect(p.poet).toBe('فردوسی');
    expect(p.translation).toBeUndefined();
  });

  it('maps a second verified couplet and gives the English UI a translation', () => {
    const p = epigraphFor(work({ slug: 'pasargadae' }), 'en');
    expect(p.verse).toContain('مرغ باغ ملکوتم');
    expect(p.poet).toBe('Hafez');
    expect(p.translation).toBeTruthy();
  });

  it('covers all ten heritage works with final verses', () => {
    expect(EPIGRAPH_SLUGS.sort()).toEqual(
      [
        'armenian-monastic-ensembles',
        'bisotun',
        'chogha-zanbil',
        'hyrcanian-forests',
        'naqsh-e-jahan',
        'pasargadae',
        'persepolis',
        'persian-garden',
        'shushtar-hydraulic-system',
        'takht-e-soleyman',
      ].sort(),
    );
    for (const slug of EPIGRAPH_SLUGS) {
      const fa = epigraphFor(work({ slug }), 'fa');
      const en = epigraphFor(work({ slug }), 'en');
      expect(fa.verse, slug).toContain(' / ');
      expect(fa.poet, slug).toBeTruthy();
      expect(en.poet, slug).not.toBe(fa.poet);
      expect(en.translation, slug).toBeTruthy();
    }
  });

  it('falls back to the first couplet without inventing an attribution', () => {
    const p = epigraphFor(work({ slug: 'unknown-work' }), 'fa');
    expect(p.poet).toBe('سعدی');
    expect(p.verse).toContain('بنی آدم');
  });
});

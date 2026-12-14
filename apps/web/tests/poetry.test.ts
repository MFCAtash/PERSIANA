import { describe, expect, it } from 'vitest';
import { epigraphFor } from '../src/lib/poetry';
import { work } from './factories';

describe('work epigraphs', () => {
  it('returns the Persian couplet and the poet name in Persian', () => {
    const p = epigraphFor(work({ slug: 'persepolis' }), 'fa');
    expect(p.verse).toContain('بنی آدم');
    expect(p.poet).toBe('سعدی');
    expect(p.translation).toBeUndefined();
  });

  it('maps a second verified couplet and gives the English UI a translation', () => {
    const p = epigraphFor(work({ slug: 'pasargadae' }), 'en');
    expect(p.verse).toContain('توانا بود');
    expect(p.poet).toBe('Ferdowsi');
    expect(p.translation).toBeTruthy();
  });

  it('falls back to the first couplet without inventing an attribution', () => {
    const p = epigraphFor(work({ slug: 'unknown-work' }), 'fa');
    expect(p.poet).toBe('سعدی');
    expect(p.verse).toContain('بنی آدم');
  });
});

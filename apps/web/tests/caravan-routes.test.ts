import { describe, expect, it } from 'vitest';
import { CARAVAN_ROUTES } from '../src/lib/caravan-routes';
import { loadAll } from '../src/lib/content/load';

describe('caravan routes (E-09)', () => {
  it('has unique ids and non-empty slugs', () => {
    const ids = CARAVAN_ROUTES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of CARAVAN_ROUTES) {
      expect(r.slugs.length, r.id).toBeGreaterThan(0);
      expect(r.id).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('references only works that exist in the content set', () => {
    const known = new Set(loadAll().works.map((w) => w.slug));
    for (const r of CARAVAN_ROUTES) {
      for (const slug of r.slugs) expect(known.has(slug), `${r.id} → ${slug}`).toBe(true);
    }
  });

  it('carries both titles and a Persian summary', () => {
    for (const r of CARAVAN_ROUTES) {
      expect(r.title_fa.length, r.id).toBeGreaterThan(0);
      expect(r.title_en.length, r.id).toBeGreaterThan(0);
      expect(r.summary_fa.length, r.id).toBeGreaterThan(0);
      expect(r.province_fa.length, r.id).toBeGreaterThan(0);
    }
  });
});

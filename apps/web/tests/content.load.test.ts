import { describe, expect, it } from 'vitest';
import { loadAll } from '@/lib/content/load';

describe('real content loads and validates', () => {
  const { works, issues } = loadAll();
  it('has no errors', () => {
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
  });
  it('loads the ten pilot works in order with unique slugs', () => {
    expect(works).toHaveLength(10);
    expect(new Set(works.map((w) => w.slug)).size).toBe(10);
    expect(works.map((w) => w.order)).toEqual([...works.map((w) => w.order)].sort((a, b) => a - b));
  });
  it('every work has a Persian body, a position and at least one image', () => {
    for (const w of works) {
      expect(w.bodies.fa, w.slug).not.toBeNull();
      expect(w.coordinates, w.slug).not.toBeNull();
      expect(w.media.images.length, w.slug).toBeGreaterThan(0);
    }
  });
  it('every work has an English draft body while the draft/unverified status stays intact', () => {
    for (const w of works) {
      expect(w.bodies.en, w.slug).not.toBeNull();
      expect(w.bodies.en?.format, w.slug).toBe('md');
      expect(w.bodies.en?.file.endsWith('en.draft.md'), w.slug).toBe(true);
      expect(w.bodies.en?.frontmatter.locale, w.slug).toBe('en');
      expect(w.bodies.en?.frontmatter.status, w.slug).toBe('draft');
      expect(w.bodies.en?.frontmatter.verified, w.slug).toBe(false);
      expect(w.meta.status, w.slug).toBe('draft');
      expect(w.meta.verified, w.slug).toBe(false);
    }
  });
  it('fills the owner-supplied period/civilization from the pilot list onto each work', () => {
    const persepolis = works.find((w) => w.slug === 'persepolis');
    expect(persepolis?.meta.period).toBe('هخامنشی');
    expect(persepolis?.meta.civilization).toBe('هخامنشیان');
    const hyrcanian = works.find((w) => w.slug === 'hyrcanian-forests');
    expect(hyrcanian?.meta.period).toContain('زیست‌بوم');
    expect(hyrcanian?.meta.civilization).toBeUndefined();
  });
});

// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadVariant = () => import('../src/lib/stories/variant');
type VariantModule = Awaited<ReturnType<typeof loadVariant>>;

let mod: VariantModule;

beforeEach(async () => {
  vi.resetModules();
  window.localStorage.clear();
  for (const key of ['data-story-hero', 'data-story-card', 'data-story-layout']) document.documentElement.removeAttribute(key);
  mod = await loadVariant();
});

describe('story variants (browser)', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(mod.readVariants()).toEqual(mod.DEFAULT_VARIANTS);
  });

  it('normalizes stored choices and rejects unknown values', () => {
    window.localStorage.setItem(mod.VARIANT_KEY, JSON.stringify({ hero: 'c', card: 'zzz', layout: 'b' }));
    expect(mod.readVariants()).toEqual({ hero: 'c', card: 'a', layout: 'b' });
  });

  it('falls back to the defaults when stored JSON is corrupt', () => {
    window.localStorage.setItem(mod.VARIANT_KEY, '{not json');
    expect(mod.readVariants()).toEqual(mod.DEFAULT_VARIANTS);
  });

  it('persists a choice, applies it to the document and returns the merged value', () => {
    const next = mod.setStoryVariant('hero', 'b');
    expect(next).toEqual({ hero: 'b', card: 'a', layout: 'a' });
    expect(document.documentElement.dataset.storyHero).toBe('b');
    expect(JSON.parse(window.localStorage.getItem(mod.VARIANT_KEY) ?? '{}')).toEqual({ hero: 'b', card: 'a', layout: 'a' });
  });

  it('applyVariants writes all three data attributes', () => {
    mod.applyVariants({ hero: 'c', card: 'd', layout: 'b' });
    expect(document.documentElement.dataset).toMatchObject({ storyHero: 'c', storyCard: 'd', storyLayout: 'b' });
  });
});

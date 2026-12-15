import { describe, expect, it } from 'vitest';
import { preloadTarget, shouldPreload, SHOWCASE_SIZES } from '@/components/stories/hero-showcase/useShowcaseEffects';

describe('showcase preloader', () => {
  it('preloads only the next frame, wrapping at the end', () => {
    const frames = ['a', 'b', 'c'] as const;
    expect(preloadTarget(frames, 0)).toBe('b');
    expect(preloadTarget(frames, 1)).toBe('c');
    expect(preloadTarget(frames, 2)).toBe('a');
  });

  it('has nothing to preload for an empty or single-frame reel', () => {
    expect(preloadTarget([], 0)).toBeNull();
    expect(preloadTarget(['a'], 0)).toBeNull();
  });

  it('opts out on save-data and 2g/slow-2g connections', () => {
    expect(shouldPreload()).toBe(true);
    expect(shouldPreload({})).toBe(true);
    expect(shouldPreload({ saveData: true })).toBe(false);
    expect(shouldPreload({ effectiveType: 'slow-2g' })).toBe(false);
    expect(shouldPreload({ effectiveType: '2g' })).toBe(false);
    expect(shouldPreload({ effectiveType: '3g' })).toBe(true);
    expect(shouldPreload({ effectiveType: '4g' })).toBe(true);
  });

  it('names the viewer slot so a preload cannot pick a second rendition', () => {
    expect(SHOWCASE_SIZES).toBe('(min-width: 1200px) 1104px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 32px)');
  });
});

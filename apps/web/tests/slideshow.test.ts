import { describe, expect, it } from 'vitest';
import { nextSlideIndex, normalizeSlideshowConfig, slideDurationMs, slideshowConfig, slideshowProgress } from '../src/lib/stories/slideshow';

describe('slideshow config normalization', () => {
  it('returns the canonical config for empty input', () => {
    expect(normalizeSlideshowConfig()).toEqual(slideshowConfig);
  });

  it('clamps every timing value into its allowed window', () => {
    const c = normalizeSlideshowConfig({ minDuration: 500, maxDuration: 90000, autoplayDuration: 999999, transitionDuration: 999999, preloadTimeoutMs: 1 });
    expect(c.minDuration).toBe(1000);
    expect(c.maxDuration).toBe(30000);
    expect(c.autoplayDuration).toBe(30000); // never above maxDuration
    expect(c.transitionDuration).toBe(2500); // capped at min(2500, autoplayDuration)
    expect(c.preloadTimeoutMs).toBe(1000);
  });

  it('never lets maxDuration fall below minDuration', () => {
    const c = normalizeSlideshowConfig({ minDuration: 8000, maxDuration: 2000 });
    expect(c.minDuration).toBe(8000);
    expect(c.maxDuration).toBe(8000);
  });

  it('falls back on an unknown enum value instead of throwing', () => {
    const c = normalizeSlideshowConfig({ transitionType: 'swoosh' as never, playbackMode: 'reverse' as never });
    expect(c.transitionType).toBe('crossfade');
    expect(c.playbackMode).toBe('sequential');
  });

  it('falls back on non-numeric or non-finite timing values', () => {
    const c = normalizeSlideshowConfig({ minDuration: Number.NaN, maxDuration: 'fast' as never });
    expect(c.minDuration).toBe(slideshowConfig.minDuration);
    expect(c.maxDuration).toBe(slideshowConfig.maxDuration);
  });

  it('coerces the boolean flags', () => {
    const c = normalizeSlideshowConfig({ autoplay: 0 as never, loop: 1 as never, enableProgress: '' as never });
    expect(c.autoplay).toBe(false);
    expect(c.loop).toBe(true);
    expect(c.enableProgress).toBe(false);
  });
});

describe('slide duration', () => {
  it('uses the config default for non-finite input and clamps otherwise', () => {
    const c = slideshowConfig;
    expect(slideDurationMs(undefined, c)).toBe(c.autoplayDuration);
    expect(slideDurationMs(Number.NaN, c)).toBe(c.autoplayDuration);
    expect(slideDurationMs(1, c)).toBe(c.minDuration);
    expect(slideDurationMs(1e9, c)).toBe(c.maxDuration);
    expect(slideDurationMs(4000, c)).toBe(4000);
  });
});

describe('slideshow progress', () => {
  it('is a clamped 0..1 fraction', () => {
    expect(slideshowProgress(1500, 3000)).toBe(0.5);
    expect(slideshowProgress(-5, 3000)).toBe(0);
    expect(slideshowProgress(4000, 3000)).toBe(1);
  });

  it('is 0 for a zero or invalid duration', () => {
    expect(slideshowProgress(1, 0)).toBe(0);
    expect(slideshowProgress(Number.NaN, 3000)).toBe(0);
    expect(slideshowProgress(100, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('next slide index', () => {
  it('sequential loops and wraps', () => {
    expect(nextSlideIndex(0, 3)).toBe(1);
    expect(nextSlideIndex(2, 3)).toBe(0);
  });

  it('sequential without loop stops on the last frame', () => {
    expect(nextSlideIndex(0, 3, 'sequential', false)).toBe(1);
    expect(nextSlideIndex(2, 3, 'sequential', false)).toBe(2);
  });

  it('returns 0 for empty and single-frame sets', () => {
    expect(nextSlideIndex(0, 0)).toBe(0);
    expect(nextSlideIndex(3, 1)).toBe(0);
    expect(nextSlideIndex(0, 1, 'shuffle')).toBe(0);
  });

  it('shuffle retries until it is not the current index', () => {
    // 0 → frame 0 (rejected twice), 0.25 → frame 1
    const seq = [0, 0, 0.25];
    let i = 0;
    const random = () => seq[i++] ?? 0.25;
    expect(nextSlideIndex(0, 4, 'shuffle', true, random)).toBe(1);
  });
});

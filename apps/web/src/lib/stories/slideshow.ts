/**
 * Central configuration and pure helpers for the image playback engine.
 *
 * The visual components never own timing rules. They read this object, pass it
 * to the engine, and paint what the engine reports. Keeping the maths here also
 * makes the 3–5 s window and the transition budget testable without a DOM.
 */

export type SlideshowTransition = 'crossfade' | 'kenburns' | 'mask' | 'blur';
export type SlideshowPlaybackMode = 'sequential' | 'shuffle';

export interface SlideshowConfig {
  /** Start without any interaction. */
  autoplay: boolean;
  /** Default total time for one slide, including its transition. */
  autoplayDuration: number;
  /** Hard lower bound; values below this are clamped. */
  minDuration: number;
  /** Hard upper bound; values above this are clamped. */
  maxDuration: number;
  /** How long the crossfade itself lasts, inside the slide duration. */
  transitionDuration: number;
  transitionType: SlideshowTransition;
  playbackMode: SlideshowPlaybackMode;
  loop: boolean;
  pauseOnHidden: boolean;
  pauseWhenOffscreen: boolean;
  pauseOnHover: boolean;
  enableKenBurns: boolean;
  enableProgress: boolean;
  smartPreloading: boolean;
  /** A frame that has not decoded by then is skipped, never allowed to stall. */
  preloadTimeoutMs: number;
}

export const slideshowConfig: SlideshowConfig = {
  autoplay: true,
  autoplayDuration: 3000,
  minDuration: 3000,
  maxDuration: 5000,
  transitionDuration: 1000,
  transitionType: 'crossfade',
  playbackMode: 'sequential',
  loop: true,
  pauseOnHidden: true,
  pauseWhenOffscreen: false,
  pauseOnHover: true,
  enableKenBurns: true,
  enableProgress: true,
  smartPreloading: true,
  preloadTimeoutMs: 8000,
};

const TRANSITIONS: readonly SlideshowTransition[] = ['crossfade', 'kenburns', 'mask', 'blur'];
const MODES: readonly SlideshowPlaybackMode[] = ['sequential', 'shuffle'];

const clampInt = (value: unknown, min: number, max: number, fallback: number) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(Math.max(Math.round(value), min), max);
};

/**
 * Merge a partial override into the canonical config and clamp every timing
 * value. Invalid enum values fall back to the default rather than throwing, so
 * a bad CMS value can never stop the slideshow.
 */
export function normalizeSlideshowConfig(input: Partial<SlideshowConfig> = {}): SlideshowConfig {
  const merged = { ...slideshowConfig, ...input };

  const minDuration = clampInt(merged.minDuration, 1000, 20000, slideshowConfig.minDuration);
  const maxDuration = Math.max(minDuration, clampInt(merged.maxDuration, minDuration, 30000, slideshowConfig.maxDuration));
  const autoplayDuration = clampInt(merged.autoplayDuration, minDuration, maxDuration, slideshowConfig.autoplayDuration);
  const transitionDuration = clampInt(
    merged.transitionDuration,
    200,
    Math.min(2500, autoplayDuration),
    Math.min(slideshowConfig.transitionDuration, autoplayDuration),
  );
  const preloadTimeoutMs = clampInt(merged.preloadTimeoutMs, 1000, 30000, slideshowConfig.preloadTimeoutMs);

  return {
    ...merged,
    minDuration,
    maxDuration,
    autoplayDuration,
    transitionDuration,
    preloadTimeoutMs,
    transitionType: TRANSITIONS.includes(merged.transitionType) ? merged.transitionType : slideshowConfig.transitionType,
    playbackMode: MODES.includes(merged.playbackMode) ? merged.playbackMode : slideshowConfig.playbackMode,
    autoplay: Boolean(merged.autoplay),
    loop: Boolean(merged.loop),
    pauseOnHidden: Boolean(merged.pauseOnHidden),
    pauseWhenOffscreen: Boolean(merged.pauseWhenOffscreen),
    pauseOnHover: Boolean(merged.pauseOnHover),
    enableKenBurns: Boolean(merged.enableKenBurns),
    enableProgress: Boolean(merged.enableProgress),
    smartPreloading: Boolean(merged.smartPreloading),
  };
}

/**
 * Total lifetime of one slide in ms. The transition is part of this budget,
 * never added on top: a 4 s slide with a 1 s crossfade still ends at 4 s.
 */
export function slideDurationMs(requested: number | undefined, config: SlideshowConfig): number {
  if (typeof requested !== 'number' || !Number.isFinite(requested)) return config.autoplayDuration;
  return clampInt(requested, config.minDuration, config.maxDuration, config.autoplayDuration);
}

/** Fraction of the current slide that has elapsed, clamped to 0..1. */
export function slideshowProgress(elapsedMs: number, totalMs: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(totalMs) || totalMs <= 0) return 0;
  return Math.min(Math.max(elapsedMs / totalMs, 0), 1);
}

/**
 * Resolve the next index. Sequential wraps; shuffle avoids the immediate
 * repeat and never returns the current index when more than one frame exists.
 */
export function nextSlideIndex(
  index: number,
  count: number,
  mode: SlideshowPlaybackMode = 'sequential',
  loop = true,
  random: () => number = Math.random,
): number {
  if (count < 1) return 0;
  if (count === 1) return 0;
  if (mode === 'shuffle') {
    let next = index;
    while (next === index) next = Math.floor(Math.abs(random()) * count) % count;
    return next;
  }
  if (!loop && index >= count - 1) return count - 1;
  return (index + 1) % count;
}

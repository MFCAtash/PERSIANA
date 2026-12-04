/** Pure, testable helpers for the cinematic player. */

import { PLAYBACK_RATES, RESUME_END_GUARD_SECONDS, RESUME_MIN_SECONDS, SPRITE_FRAMES, SPRITE_W } from './constants';
import { QUALITY_AUTO, type PlayerEnv, type QualitySource, type QualitySelection } from './types';

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/** Safe absolute time, guarding NaN/Infinity and the exact end. */
export function safeTime(time: number, duration: number, guard = 0.1): number {
  const total = Number.isFinite(duration) && duration > 0 ? duration : Number.MAX_SAFE_INTEGER;
  if (!Number.isFinite(time)) return 0;
  return clamp(time, 0, Math.max(0, total - guard));
}

/** Seek target for a ±step. */
export function seekTarget(current: number, delta: number, duration: number): number {
  return safeTime(current + delta, duration);
}

/** Seek target for a 0..1 ratio. */
export function seekRatioTarget(ratio: number, duration: number): number {
  const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
  return safeTime(clamp01(ratio) * total, total, 0.001);
}

export function isValidRate(rate: number): boolean {
  return (PLAYBACK_RATES as readonly number[]).includes(rate);
}

/** A saved position is worth offering only inside (min, duration - endGuard). */
export function isValidSavedPosition(position: number, duration: number, completed = false): boolean {
  if (completed || !Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return false;
  return position > RESUME_MIN_SECONDS && position < duration - RESUME_END_GUARD_SECONDS;
}

/** Buffered fraction 0..1 from a TimeRanges-like list. */
export function bufferedFraction(ranges: readonly { start: number; end: number }[], duration: number, currentTime = 0): number {
  if (!Number.isFinite(duration) || duration <= 0 || ranges.length === 0) return 0;
  // Use the range containing current time if any, else the furthest end before/at current, else the max end.
  let best = 0;
  for (const r of ranges) {
    if (Number.isFinite(r.end)) best = Math.max(best, r.end);
    if (r.start <= currentTime && currentTime <= r.end + 0.25) best = Math.max(best, r.end);
  }
  return clamp01(best / duration);
}

/** Remaining seconds, never negative. */
export function remainingSeconds(current: number, duration: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(duration)) return 0;
  return Math.max(0, duration - current);
}

/**
 * Playback progress as a 0..1 ratio, derived from the real media clock.
 * Returns 0 for missing/NaN/zero/negative duration and clamps the result.
 */
export function playbackRatio(current: number, duration: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(duration) || duration <= 0) return 0;
  return clamp01(current / duration);
}

/** Sprite preview index for a 0..1 ratio. */
export function spriteIndexForRatio(ratio: number, frames = SPRITE_FRAMES): number {
  return clamp(Math.floor(clamp01(ratio) * frames), 0, frames - 1);
}

export function spriteBackgroundPosition(index: number, width = SPRITE_W): string {
  return `${-index * width}px 0`;
}

/** Quality height inferred from a label like "1080p" or an explicit number. */
export function inferQualityHeight(label: string, explicit?: number): number {
  if (typeof explicit === 'number' && explicit > 0) return explicit;
  const match = label.match(/(\d{3,4})/);
  if (match) return Number(match[1]);
  if (/4k|2160/i.test(label)) return 2160;
  return 0;
}

/** Sort renditions highest-quality first; stable. */
export function sortQualities(list: QualitySource[]): QualitySource[] {
  return [...list].sort((a, b) => (b.height || 0) - (a.height || 0));
}

/**
 * Pick the best rendition for `Auto` WITHOUT adaptive bitrate (sources are
 * static MP4s, not HLS). Heuristic: highest quality that fits the viewport
 * height and device pixel ratio, downshifting on `saveData` or slow
 * connections. Unknown-height sources (main) rank as 720p.
 */
export function pickAutoQuality(list: QualitySource[], env: PlayerEnv = {}): QualitySource | null {
  if (list.length === 0) return null;
  const sorted = sortQualities(list.map((q) => ({ ...q, height: q.height || inferQualityHeight(q.label) || 720 })));
  const slow = env.saveData || /slow-2g|2g|3g/.test(env.connectionType ?? '');
  const dpr = env.devicePixelRatio && env.devicePixelRatio > 0 ? env.devicePixelRatio : 1;
  const vw = env.viewportWidth && env.viewportWidth > 0 ? env.viewportWidth : 1920;
  // Approximate rendered height from a 16:9-ish stage; be generous.
  const targetHeight = Math.round(Math.min(2160, Math.max(360, vw * dpr * 0.6)));
  const pool = slow ? sorted.slice(Math.ceil(sorted.length / 2)) : sorted;
  const fitting = pool.filter((q) => (q.height || 720) <= targetHeight + 120);
  return (fitting[0] ?? pool[pool.length - 1] ?? sorted[sorted.length - 1]) ?? null;
}

export function isAutoSelection(sel: QualitySelection | null): boolean {
  return sel === QUALITY_AUTO || sel === null || sel === undefined;
}

/** Network Information API, defensive. */
export function readNetworkEnv(): Pick<PlayerEnv, 'connectionType' | 'saveData'> {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { connection?: { type?: string; effectiveType?: string; saveData?: boolean } };
  const c = nav.connection;
  return { connectionType: c?.effectiveType ?? c?.type ?? '', saveData: Boolean(c?.saveData) };
}

/** Strip a leading origin from a src for stable comparison. */
export function normaliseSrc(src: string): string {
  if (typeof window === 'undefined') return src;
  try {
    if (src.startsWith(window.location.origin)) return src.slice(window.location.origin.length);
    return new URL(src, window.location.origin).pathname + new URL(src, window.location.origin).search;
  } catch {
    return src;
  }
}

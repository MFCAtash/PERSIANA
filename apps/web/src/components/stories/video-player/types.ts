/** Types for the cinematic VideoPlayer. Kept backend-agnostic. */

export type PlayerSkin = 'cinematic' | 'gold' | 'noir';

/** A single playable rendition. `key` is stable for React keys and comparisons. */
export interface QualitySource {
  key: string;
  label: string;
  src: string;
  /** Intrinsic height when known; 0 = unknown / main source. */
  height: number;
}

export type QualitySelection = typeof QUALITY_AUTO | string;

export const QUALITY_AUTO = 'auto' as const;

/** Playback-memory patch accepted by the store. */
export interface PlayerSettingsPatch {
  volume?: number;
  muted?: boolean;
  rate?: number;
  autoNext?: boolean;
  seekStep?: number;
  autoQuality?: boolean;
  infoHidden?: boolean;
}

export interface PlayerEnv {
  /** Network Information API type, e.g. 'wifi' | 'cellular' | '4g' | '3g' | 'slow-2g' | ''. */
  connectionType?: string;
  /** Network Information API saveData. */
  saveData?: boolean;
  /** Device pixel ratio. */
  devicePixelRatio?: number;
  /** Viewport width in CSS px. */
  viewportWidth?: number;
  /** OS-level reduced motion. */
  reducedMotion?: boolean;
}

export interface PlayerControlsLabels {
  // Only a few labels are read by the pure helpers; components read i18n directly.
  chapter?: string;
}

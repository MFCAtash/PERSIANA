/** Tunables for the cinematic player. No magic numbers in components. */

/** Playback speeds offered in the settings menu and accepted by persistence. */
export const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

/** Seek steps (seconds) offered for ±buttons and keyboard. */
export const SEEK_STEPS = [5, 10, 15] as const;
export const DEFAULT_SEEK_STEP = 10;

/** Auto-hide after this many ms without interaction while playing. */
export const HIDE_DELAY_MS = 2600;

/** Resume thresholds (seconds). */
export const RESUME_MIN_SECONDS = 1;
export const RESUME_END_GUARD_SECONDS = 4;
export const RESUME_PROMPT_MS = 6500;

/** Auto-next countdown after `ended`. */
export const AUTO_NEXT_SECONDS = 8;

/** Throttle for persisting watch progress (seconds). */
export const SAVE_THROTTLE_SECONDS = 4;

/** Keyboard volume nudge. */
export const VOLUME_STEP = 0.08;

/** Fast-seek multiplier for Shift+←/→. */
export const FAST_SEEK_MULTIPLIER = 2;

/** Timeline sprite preview. */
export const SPRITE_FRAMES = 12;
export const SPRITE_W = 160;
export const SPRITE_H = 90;

/** Number of seconds the timeline keyboard nudges when focused. */
export const TIMELINE_KEY_SECONDS = 5;

/** Custom event emitted for other parts of the app (narration sync, etc.). */
export const PLAYER_TIME_EVENT = 'persiana:player-time';

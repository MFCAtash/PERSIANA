'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { StoryProgress, StorySettings } from './types';

/**
 * Stories personalisation store (localStorage).
 *
 * Everything the audience owns — watchlist, playback position, per-browser view
 * counts and player settings — lives in one versioned record so a browser can
 * clear it in one action and a future account sync has a single payload.
 * The server snapshot is always empty, so hydration never mismatches.
 */

export const STORY_STATE_KEY = 'persiana.story.v1';
export const STORY_STATE_EVENT = 'persiana:story-state';

export interface StoryView {
  count: number;
  lastAt: number;
}

export interface StoryState {
  favorites: string[];
  progress: Record<string, StoryProgress>;
  views: Record<string, StoryView>;
  settings: StorySettings;
}

export const DEFAULT_SETTINGS: StorySettings = {
  autoNext: true,
  volume: 1,
  muted: false,
  rate: 1,
  seekStep: 10,
  autoQuality: true,
  infoHidden: false,
};

export const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export const SEEK_STEPS = [5, 10, 15] as const;
export const EMPTY_STATE: StoryState = { favorites: [], progress: {}, views: {}, settings: DEFAULT_SETTINGS };

let memory: StoryState | null = null;
let memoryOnly = false;
let cachedRaw: string | null = null;
let cachedState: StoryState = EMPTY_STATE;

function normalise(value: unknown): StoryState {
  if (!value || typeof value !== 'object') return EMPTY_STATE;
  const v = value as Partial<StoryState>;
  const settings = { ...DEFAULT_SETTINGS, ...(v.settings && typeof v.settings === 'object' ? v.settings : {}) };
  return {
    favorites: Array.isArray(v.favorites) ? v.favorites.filter((x): x is string => typeof x === 'string') : [],
    progress: v.progress && typeof v.progress === 'object' ? (v.progress as Record<string, StoryProgress>) : {},
    views: v.views && typeof v.views === 'object' ? (v.views as Record<string, StoryView>) : {},
    settings: {
      autoNext: Boolean(settings.autoNext),
      volume: Math.min(1, Math.max(0, Number(settings.volume) || 0)),
      muted: Boolean(settings.muted),
      rate: (PLAYBACK_RATES as readonly number[]).includes(Number(settings.rate)) ? Number(settings.rate) : 1,
      seekStep: (SEEK_STEPS as readonly number[]).includes(Number(settings.seekStep)) ? Number(settings.seekStep) : 10,
      autoQuality: Boolean(settings.autoQuality ?? true),
      infoHidden: Boolean(settings.infoHidden),
    },
  };
}

export function readStoryState(): StoryState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  if (memoryOnly) return memory ?? EMPTY_STATE;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORY_STATE_KEY);
  } catch {
    memoryOnly = true;
    return memory ?? EMPTY_STATE;
  }
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    cachedState = raw ? normalise(JSON.parse(raw)) : EMPTY_STATE;
  } catch {
    cachedState = EMPTY_STATE;
  }
  return cachedState;
}

export function writeStoryState(next: StoryState): void {
  const raw = JSON.stringify(next);
  memory = next;
  cachedRaw = raw;
  cachedState = next;
  if (!memoryOnly) {
    try {
      window.localStorage.setItem(STORY_STATE_KEY, raw);
    } catch {
      memoryOnly = true;
    }
  }
  window.dispatchEvent(new Event(STORY_STATE_EVENT));
}

export function updateStoryState(update: (current: StoryState) => StoryState): void {
  writeStoryState(update(readStoryState()));
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORY_STATE_KEY) {
      cachedRaw = null;
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(STORY_STATE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(STORY_STATE_EVENT, onChange);
  };
}

export function useStoryState() {
  const state = useSyncExternalStore(subscribe, readStoryState, () => EMPTY_STATE);
  const favorites = useMemo(() => new Set(state.favorites), [state.favorites]);

  const toggleFavorite = useCallback((slug: string) => {
    updateStoryState((current) => ({
      ...current,
      favorites: current.favorites.includes(slug)
        ? current.favorites.filter((s) => s !== slug)
        : [...current.favorites, slug],
    }));
  }, []);

  const setProgress = useCallback((slug: string, position: number, duration: number, completed = false) => {
    if (!Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return;
    updateStoryState((current) => ({
      ...current,
      progress: {
        ...current.progress,
        [slug]: { position: Math.max(0, Math.min(position, duration)), duration, updatedAt: Date.now(), completed },
      },
    }));
  }, []);

  const clearProgress = useCallback((slug?: string) => {
    updateStoryState((current) => {
      if (!slug) return { ...current, progress: {} };
      const progress = { ...current.progress };
      delete progress[slug];
      return { ...current, progress };
    });
  }, []);

  const clearFavorites = useCallback(() => updateStoryState((current) => ({ ...current, favorites: [] })), []);

  const recordView = useCallback((slug: string) => {
    updateStoryState((current) => {
      const view = current.views[slug] ?? { count: 0, lastAt: 0 };
      return { ...current, views: { ...current.views, [slug]: { count: view.count + 1, lastAt: Date.now() } } };
    });
  }, []);

  const setSettings = useCallback((patch: Partial<StorySettings>) => {
    updateStoryState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }, []);

  return { state, favorites, toggleFavorite, setProgress, clearProgress, clearFavorites, recordView, setSettings };
}

export function progressRatio(p: StoryProgress | undefined): number {
  if (!p || !p.duration) return 0;
  return Math.max(0, Math.min(1, p.position / p.duration));
}

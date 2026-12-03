'use client';

import { useSyncExternalStore } from 'react';

export type HeroVariant = 'a' | 'b' | 'c';
export type CardVariant = 'a' | 'b' | 'c' | 'd';
export type LayoutVariant = 'a' | 'b' | 'c' | 'd';

export const VARIANT_KEY = 'persiana.story.variant';
export const VARIANT_EVENT = 'persiana:story-variant';

export interface StoryVariants {
  hero: HeroVariant;
  card: CardVariant;
  layout: LayoutVariant;
}

export const DEFAULT_VARIANTS: StoryVariants = { hero: 'a', card: 'a', layout: 'a' };

let cache: StoryVariants | null = null;

function normalize(parsed: Partial<StoryVariants>): StoryVariants {
  return {
    hero: parsed.hero === 'b' || parsed.hero === 'c' ? parsed.hero : 'a',
    card: parsed.card === 'b' || parsed.card === 'c' || parsed.card === 'd' ? parsed.card : 'a',
    layout: parsed.layout === 'b' || parsed.layout === 'c' || parsed.layout === 'd' ? parsed.layout : 'a',
  };
}

/**
 * The value is cached so useSyncExternalStore receives a stable snapshot;
 * it is invalidated when this tab or another tab writes a new choice.
 */
export function readVariants(): StoryVariants {
  if (typeof window === 'undefined') return DEFAULT_VARIANTS;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(VARIANT_KEY);
    cache = raw ? normalize(JSON.parse(raw) as Partial<StoryVariants>) : DEFAULT_VARIANTS;
  } catch {
    cache = DEFAULT_VARIANTS;
  }
  return cache;
}

export function applyVariants(variants: StoryVariants): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.storyHero = variants.hero;
  document.documentElement.dataset.storyCard = variants.card;
  document.documentElement.dataset.storyLayout = variants.layout;
}

function subscribe(onChange: () => void): () => void {
  const onVariant = () => onChange();
  const onStorage = (event: StorageEvent) => {
    if (event.key !== VARIANT_KEY) return;
    cache = null;
    onChange();
  };
  window.addEventListener(VARIANT_EVENT, onVariant);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(VARIANT_EVENT, onVariant);
    window.removeEventListener('storage', onStorage);
  };
}

/** Subscribes the component to the chosen design variant (safe during SSR/hydration). */
export function useStoryVariants(): StoryVariants {
  return useSyncExternalStore(subscribe, readVariants, () => DEFAULT_VARIANTS);
}

export function setStoryVariant<K extends keyof StoryVariants>(kind: K, value: StoryVariants[K]): StoryVariants {
  const next = { ...readVariants(), [kind]: value };
  cache = next;
  try {
    window.localStorage.setItem(VARIANT_KEY, JSON.stringify(next));
  } catch {
    /* storage can be blocked; the current document still gets the choice */
  }
  applyVariants(next);
  window.dispatchEvent(new CustomEvent(VARIANT_EVENT, { detail: next }));
  return next;
}

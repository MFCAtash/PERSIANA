'use client';

import { useEffect, useState, type RefObject } from 'react';
import type { ShowcaseImage } from '@/lib/stories/showcase';
import type { PauseReason } from './useShowcaseEngine';

/** Pause on hover (fine pointers), hidden tab and leaving the viewport. */
export function useShowcasePause(
  ref: RefObject<HTMLDivElement | null>,
  pause: (reason: PauseReason) => void,
  resume: (reason: PauseReason) => void,
) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const onVisibility = () => {
      if (document.hidden) pause('hidden');
      else resume('hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) resume('offscreen');
        else pause('offscreen');
      },
      { threshold: 0.12 },
    );
    observer.observe(node);

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const onEnter = () => pause('hover');
    const onLeave = () => resume('hover');
    if (finePointer) {
      node.addEventListener('pointerenter', onEnter);
      node.addEventListener('pointerleave', onLeave);
    }

    const onFocusIn = () => pause('focus');
    const onFocusOut = (event: FocusEvent) => {
      if (!node.contains(event.relatedTarget as Node | null)) resume('focus');
    };
    node.addEventListener('focusin', onFocusIn);
    node.addEventListener('focusout', onFocusOut);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
      node.removeEventListener('pointerenter', onEnter);
      node.removeEventListener('pointerleave', onLeave);
      node.removeEventListener('focusin', onFocusIn);
      node.removeEventListener('focusout', onFocusOut);
    };
  }, [ref, pause, resume]);
}

/**
 * The viewer's slot width, shared with the preloader so the preload asks for the
 * same candidate the <picture> will use instead of a second rendition.
 *
 * The home showcase sits inside a `.wrap` (max 1200px, gutter 32/40/48px
 * depending on the breakpoint), so the old `100vw / 92vw / 1600px` over-stated
 * the slot and made the browser download a larger rendition. These values track
 * the real content box.
 */
export const SHOWCASE_SIZES = '(min-width: 1200px) 1104px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 32px)';

export interface PreloadConnection {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Only the frame the show will advance to is worth preloading. The previous
 * frame is not needed until the visitor steps back, and on the first mount it
 * is the *last* frame of the reel — preloading it downloaded a full-size image
 * the visitor had not asked for.
 */
export function preloadTarget<T>(images: readonly T[], index: number): T | null {
  if (images.length < 2) return null;
  return images[(index + 1) % images.length] ?? null;
}

/** A preload is an enhancement: save-data and 2g/slow-2g connections opt out. */
export function shouldPreload(connection?: PreloadConnection): boolean {
  if (!connection) return true;
  if (connection.saveData) return false;
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g';
}

/** Preload the next frame at the caller's slot width; failed preloads never stop the show. */
export function useShowcasePreloader(images: readonly ShowcaseImage[], index: number, sizes: string = SHOWCASE_SIZES) {
  useEffect(() => {
    const next = preloadTarget(images, index);
    if (!next) return;
    const connection = (navigator as Navigator & { connection?: PreloadConnection }).connection;
    if (!shouldPreload(connection)) return;
    const image = new Image();
    image.decoding = 'async';
    image.sizes = sizes;
    // AVIF first, exactly like the <picture>. The 240/320 px thumb is only the fallback
    // for a browser that cannot take an AVIF srcset, so a failed preload can never
    // pull a full-size JPEG.
    image.srcset = next.avifSet;
    image.src = next.thumb;
    if (typeof image.decode === 'function') image.decode().catch(() => undefined);
  }, [images, index, sizes]);
}

export type EffectsTier = 'low' | 'medium' | 'high';
export type TierPreference = 'auto' | EffectsTier;

function detectTier(): EffectsTier {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
  if (nav.connection?.saveData) return 'low';
  if (nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g') return 'low';

  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const width = window.innerWidth;

  if (cores <= 2 || memory <= 2 || width < 480) return 'low';
  if (cores >= 8 && memory >= 8 && !coarse && width >= 1024) return 'high';
  return 'medium';
}

/**
 * Auto effects tier with a light FPS monitor. The first paint uses `medium`
 * (SSR-safe); after hydration the tier is adjusted without blocking the page.
 */
export function useEffectsTier(preference: TierPreference = 'auto') {
  const [tier, setTier] = useState<EffectsTier>(preference === 'auto' ? 'medium' : preference);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let monitor = 0;

    const initial = window.requestAnimationFrame(() => {
      setReducedMotion(media.matches);
      setTier(preference === 'auto' ? detectTier() : preference);
    });

    // Sample frame rate for ~2.4s, then lower the tier once if the device struggles.
    if (preference === 'auto' && !media.matches) {
      let frames = 0;
      let start = 0;
      const sample = (timestamp: number) => {
        if (!start) start = timestamp;
        frames += 1;
        if (timestamp - start >= 2400) {
          const fps = (frames * 1000) / (timestamp - start);
          if (fps < 40) {
            setTier((current) => (current === 'high' ? 'medium' : 'low'));
          }
          return;
        }
        monitor = window.requestAnimationFrame(sample);
      };
      monitor = window.requestAnimationFrame(sample);
    }

    const onChange = () => {
      setReducedMotion(media.matches);
      if (media.matches) setTier('low');
      else if (preference === 'auto') setTier(detectTier());
    };
    media.addEventListener('change', onChange);

    return () => {
      window.cancelAnimationFrame(initial);
      window.cancelAnimationFrame(monitor);
      media.removeEventListener('change', onChange);
    };
  }, [preference]);

  return { tier, reducedMotion };
}

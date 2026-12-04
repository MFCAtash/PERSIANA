'use client';

import { useCallback, useEffect, useReducer, useRef, type RefObject } from 'react';

export type PauseReason = 'manual' | 'hover' | 'hidden' | 'offscreen' | 'focus';

export interface ShowcaseEngineState {
  index: number;
  previous: number | null;
  ready: boolean;
  /** Empty means the clock may run; each reason can pause independently. */
  reasons: PauseReason[];
}

export type ShowcaseEngineAction =
  | { type: 'ready' }
  | { type: 'next'; count: number }
  | { type: 'go'; index: number; count: number }
  | { type: 'pause'; reason: PauseReason }
  | { type: 'resume'; reason: PauseReason };

export function showcaseReducer(state: ShowcaseEngineState, action: ShowcaseEngineAction): ShowcaseEngineState {
  switch (action.type) {
    case 'ready':
      return state.ready ? state : { ...state, ready: true };
    case 'next':
      if (action.count < 1) return state;
      return {
        ...state,
        previous: state.index,
        index: (state.index + 1) % action.count,
      };
    case 'go': {
      if (action.count < 1) return state;
      const target = ((action.index % action.count) + action.count) % action.count;
      if (target === state.index) return state;
      return { ...state, previous: state.index, index: target };
    }
    case 'pause':
      return state.reasons.includes(action.reason)
        ? state
        : { ...state, reasons: [...state.reasons, action.reason] };
    case 'resume':
      return state.reasons.includes(action.reason)
        ? { ...state, reasons: state.reasons.filter((reason) => reason !== action.reason) }
        : state;
    default:
      return state;
  }
}

export interface ShowcaseEngineOptions {
  count: number;
  durationMs: number;
  autoplay: boolean;
  ref: RefObject<HTMLDivElement | null>;
}

export interface ShowcaseEngine {
  index: number;
  previous: number | null;
  ready: boolean;
  isPlaying: boolean;
  reasons: PauseReason[];
  next: () => void;
  go: (index: number) => void;
  pause: (reason: PauseReason) => void;
  resume: (reason: PauseReason) => void;
  play: () => void;
  pauseManual: () => void;
  markReady: () => void;
}

/**
 * Single-clock slideshow engine.
 *
 * One requestAnimationFrame loop advances both the progress line and the
 * slide index, so the bar and the image cannot drift apart. The loop writes
 * --st-hs-progress directly on the DOM node; React does not re-render once
 * per frame. Pause reasons are a set rather than a boolean, which keeps a
 * manual pause independent from hover/visibility/offscreen pauses.
 */
export function useShowcaseEngine({ count, durationMs, autoplay, ref }: ShowcaseEngineOptions): ShowcaseEngine {
  const [state, dispatch] = useReducer(showcaseReducer, {
    index: 0,
    previous: null,
    ready: false,
    reasons: [],
  });
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  const running = state.ready && state.reasons.length === 0 && autoplay && count > 1;

  useEffect(() => {
    if (!running) return;
    const step = (timestamp: number) => {
      if (!lastFrameRef.current) lastFrameRef.current = timestamp;
      // Clamp the delta: a background tab must never jump several slides at once.
      const delta = Math.min(Math.max(timestamp - lastFrameRef.current, 0), 250);
      lastFrameRef.current = timestamp;
      elapsedRef.current += delta;

      const progress = Math.min(elapsedRef.current / Math.max(durationMs, 1), 1);
      const node = ref.current;
      if (node) node.style.setProperty('--st-hs-progress', progress.toFixed(4));

      if (progress >= 1) {
        elapsedRef.current = 0;
        if (node) node.style.setProperty('--st-hs-progress', '0');
        dispatch({ type: 'next', count });
      }
      frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      lastFrameRef.current = 0;
    };
  }, [running, durationMs, count, ref]);

  // A new slide always starts its interval from zero.
  useEffect(() => {
    elapsedRef.current = 0;
    ref.current?.style.setProperty('--st-hs-progress', '0');
  }, [state.index, durationMs, ref]);

  const next = useCallback(() => dispatch({ type: 'next', count }), [count]);
  const go = useCallback((index: number) => dispatch({ type: 'go', index, count }), [count]);
  const pause = useCallback((reason: PauseReason) => dispatch({ type: 'pause', reason }), []);
  const resume = useCallback((reason: PauseReason) => dispatch({ type: 'resume', reason }), []);

  const play = useCallback(() => {
    // Pressing Play is an explicit override: clear manual, focus and hover pauses.
    dispatch({ type: 'resume', reason: 'manual' });
    dispatch({ type: 'resume', reason: 'focus' });
    dispatch({ type: 'resume', reason: 'hover' });
  }, []);
  const pauseManual = useCallback(() => dispatch({ type: 'pause', reason: 'manual' }), []);
  const markReady = useCallback(() => dispatch({ type: 'ready' }), []);

  return {
    index: state.index,
    previous: state.previous,
    ready: state.ready,
    isPlaying: running,
    reasons: state.reasons,
    next,
    go,
    pause,
    resume,
    play,
    pauseManual,
    markReady,
  };
}

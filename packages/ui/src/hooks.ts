'use client';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** 'rtl' | 'ltr' for an element: nearest [dir] ancestor, else <html dir>, else ltr. Used for arrow-key mapping. */
export function getDir(el: Element | null | undefined): 'rtl' | 'ltr' {
  const host = el?.closest('[dir]')?.getAttribute('dir') ?? (typeof document !== 'undefined' ? document.documentElement.getAttribute('dir') : null);
  return host === 'rtl' ? 'rtl' : 'ltr';
}

/** Controlled/uncontrolled state in one hook. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const set = useCallback((v: T) => { if (!controlled) setInner(v); onChange?.(v); }, [controlled, onChange]);
  return [controlled ? value : inner, set];
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export const focusables = (root: HTMLElement): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((e) => !e.hasAttribute('hidden') && e.getAttribute('aria-hidden') !== 'true');

/** Modal behaviour: focus moves in, Tab/Shift+Tab loop, Escape calls onEscape, focus returns to the opener, body scroll locked. */
export function useModal(ref: RefObject<HTMLElement | null>, active: boolean, onEscape: () => void, initialFocus?: RefObject<HTMLElement | null>): void {
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    if (!active || !ref.current) return;
    const root = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (initialFocus?.current ?? focusables(root)[0] ?? root).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); esc.current(); return; }
      if (e.key !== 'Tab') return;
      const items = focusables(root);
      if (items.length === 0) { e.preventDefault(); root.focus(); return; }
      const first = items[0] as HTMLElement;
      const last = items[items.length - 1] as HTMLElement;
      const cur = document.activeElement;
      if (e.shiftKey && (cur === first || !root.contains(cur))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (cur === last || !root.contains(cur))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [active, ref, initialFocus]);
}

/** useId without colons, safe inside SVG url(#…) references. */
export const cssId = (id: string): string => id.replace(/[^a-zA-Z0-9_-]/g, '');

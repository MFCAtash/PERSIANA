'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Reports when `ref` scrolls out of the viewport. Used for the in-page Mini
 * Player. Does not scroll the page; the element itself is made sticky by CSS.
 */
export function useScrollMiniPlayer(ref: RefObject<HTMLElement | null>): boolean {
  const [scrolledOut, setScrolledOut] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setScrolledOut(!entry?.isIntersecting),
      { threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  return scrolledOut;
}

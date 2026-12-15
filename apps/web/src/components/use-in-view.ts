'use client';
import { useEffect, useState, type RefObject } from 'react';

/**
 * True once `ref`'s element first comes within `rootMargin` of the viewport.
 *
 * The home page's showcase and its map teaser are dynamic islands far below the fold
 * (~1070 px on every viewport). `next/dynamic` on its own still mounts them the moment
 * the host hydrates, so their React render, DOM insertion and first style/layout ran
 * inside the load window — the homepage's single biggest main-thread task (a ~420 ms
 * React work-loop task; desktop TBT ~630 ms against a 200 ms budget). Waiting for
 * intersection keeps a below-the-fold island off the critical path entirely; the
 * reserved-height placeholder means nothing shifts while it waits.
 *
 * A small margin (not a large one) is deliberate: the showcase top is only ~167 px
 * below a 900 px-tall desktop viewport, so a generous margin would fire during load and
 * undo the win. The chunk itself is fetched eagerly by the caller, so the mount on
 * approach is instant and the reader never sees the placeholder.
 */
export function useInView(ref: RefObject<HTMLElement | null>, rootMargin = '120px 0px'): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      // No observer to wait on (pre-2019 engines): reveal on the next frame so the
      // island still appears, but never during render.
      const raf = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setSeen(true);
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import type { Locale } from '@persiana/shared-utils';
import type { ShowcaseImage } from '@/lib/stories/showcase';
import { useInView } from './use-in-view';

/**
 * The showcase is a large, stateful slideshow well below the fold. Its module is loaded
 * after hydration, so it is out of the home page's first-render JS; the placeholder holds
 * the same height so the sections beneath it do not jump in.
 *
 * `next/dynamic` alone still rendered it at hydration, though, so its React render, DOM
 * insertion and first layout landed in the load window (the homepage's biggest
 * main-thread task). The chunk is now fetched eagerly so the swap is instant, but the
 * island is only *rendered* once it nears the viewport — keeping it out of TBT.
 */
// Measured steady-state height of the rendered `.hw` showcase: ~700px at 375px wide and
// ~1050px from ~1280px up (frame min-height + caption/controls). The old 58vw/640px reserve
// under-reserved by ~410px at the 1280px test viewport, so the section grew when the island
// rendered and pushed everything below it (CLS ~0.32). 100vw tracks the real growth; the caps
// keep the error within a few px across widths and zero at 1280px.
const RESERVE = 'clamp(700px, 100vw, 1050px)';
const HomeShowcase = dynamic(() => import('./HomeShowcase').then((m) => m.HomeShowcase), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ minHeight: RESERVE }} />,
});

export function HomeShowcaseLazy({ images, locale }: { images: readonly ShowcaseImage[]; locale: Locale }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const near = useInView(ref);
  // Warm the chunk while the rest of the page hydrates; rendering still waits for the viewport.
  useEffect(() => { void import('./HomeShowcase'); }, []);
  return (
    <div ref={ref}>
      {near ? <HomeShowcase images={images} locale={locale} /> : <div aria-hidden="true" style={{ minHeight: RESERVE }} />}
    </div>
  );
}

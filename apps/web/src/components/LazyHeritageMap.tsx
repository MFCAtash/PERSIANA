'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import type { Locale } from '@persiana/shared-utils';
import type { ResponsiveSources } from '@/lib/media';
import type { HeritagePin } from './HeritageImageMap';
import { useInView } from './use-in-view';

/**
 * Lazy wrapper for the antique-map component. The map is always a below-the-fold teaser for the
 * full, interactive map at /explore/, so its module (pins, declutter maths, zoom, the pin list) is
 * loaded after hydration and stays out of the host page's first-render JS. The placeholder reserves
 * vertical space so the sections beneath it do not shift when the map appears.
 *
 * As with the showcase, the chunk is fetched eagerly but the island is only rendered once it nears
 * the viewport, so its render/layout work stays out of the load window (TBT).
 */
const RESERVE = 'clamp(260px, 56vw, 540px)';
const HeritageImageMap = dynamic(() => import('./HeritageImageMap').then((m) => m.HeritageImageMap), {
  ssr: false,
  loading: () => <div className="he-heritage-map" aria-hidden="true" style={{ minHeight: RESERVE }} />,
});

export interface LazyHeritageMapProps {
  pins: HeritagePin[];
  label: string;
  locale: Locale;
  highlight?: string;
  compact?: boolean;
  stackAside?: boolean;
  mapSources?: ResponsiveSources;
}

export function LazyHeritageMap(props: LazyHeritageMapProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const near = useInView(ref);
  useEffect(() => { void import('./HeritageImageMap'); }, []);
  return (
    <div ref={ref}>
      {near ? <HeritageImageMap {...props} /> : <div className="he-heritage-map" aria-hidden="true" style={{ minHeight: RESERVE }} />}
    </div>
  );
}

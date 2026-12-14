'use client';
import dynamic from 'next/dynamic';
import type { Locale } from '@persiana/shared-utils';
import type { ResponsiveSources } from '@/lib/media';
import type { HeritagePin } from './HeritageImageMap';

/**
 * Lazy wrapper for the antique-map component. The map is always a below-the-fold teaser for the
 * full, interactive map at /explore/, so its module (pins, declutter maths, zoom, the pin list) is
 * loaded after hydration and stays out of the host page's first-render JS. The placeholder reserves
 * vertical space so the sections beneath it do not shift when the map appears.
 */
const HeritageImageMap = dynamic(() => import('./HeritageImageMap').then((m) => m.HeritageImageMap), {
  ssr: false,
  loading: () => <div className="he-heritage-map" aria-hidden="true" style={{ minHeight: 'clamp(260px, 56vw, 540px)' }} />,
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
  return <HeritageImageMap {...props} />;
}
'use client';
import { useEffect, useRef, useState, type ComponentType } from 'react';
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
 * the viewport, so its render/layout work stays out of the load window (TBT). The component is kept
 * in state and only mounted once its module has actually resolved, so the placeholder is swapped for
 * the finished map in one commit — `next/dynamic` used to render `null` (or a `loading` placeholder
 * sized for the wrong variant) for a frame, which collapsed the section and was a real CLS on a warm
 * cache.
 */
const STAGE_RESERVE = { aspectRatio: '1080 / 1088' } as const;
// The full-width work-page map shows the antique image (1080x1088, ≈1:1) at the container
// width, so a fixed clamp under-reserved it by ~500px and the section grew on render
// (CLS ~0.2). An aspect-ratio placeholder tracks the real height at any width instead.
const COMPACT_RESERVE = { aspectRatio: '1080 / 1088', minHeight: '260px' } as const;

export interface LazyHeritageMapProps {
  pins: HeritagePin[];
  label: string;
  locale: Locale;
  highlight?: string;
  compact?: boolean;
  stackAside?: boolean;
  mapSources?: ResponsiveSources;
}

/**
 * The placeholder reserves the **whole** map box, so the section height is the same before and
 * after the island appears. The compact (work-page) map is the antique image alone; the full map
 * additionally renders the aside list of every work, which a stage-only clamp never held — the old
 * `clamp(260px,56vw,540px)` under-reserved the home map by ~360px, so when the (warm) chunk
 * rendered mid-scroll the sections below it visibly jumped. Mirroring the real markup lets the grid
 * gap + the image's aspect ratio compute the same height the island will have; the aside's
 * min-height tracks the number of pin rows (two columns when stacked).
 */
function MapPlaceholder({ compact, stackAside, pins }: { compact?: boolean; stackAside?: boolean; pins: number }) {
  if (compact) {
    return (
      <div className="he-heritage-map he-heritage-map-compact" aria-hidden="true">
        <div className="he-heritage-stage" style={COMPACT_RESERVE} />
      </div>
    );
  }
  const rows = Math.max(1, Math.ceil(pins / (stackAside ? 2 : 1)));
  return (
    <div className={`he-heritage-map${stackAside ? ' he-heritage-map-stack' : ''}`} aria-hidden="true">
      <div className="he-heritage-stage" style={STAGE_RESERVE} />
      <div className="he-heritage-aside" style={{ minHeight: `${rows * 44 + 104}px` }} />
    </div>
  );
}

export function LazyHeritageMap(props: LazyHeritageMapProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const near = useInView(ref);
  const [Map, setMap] = useState<ComponentType<LazyHeritageMapProps> | null>(null);
  useEffect(() => {
    let alive = true;
    void import('./HeritageImageMap').then((m) => { if (alive) setMap(() => m.HeritageImageMap); });
    return () => { alive = false; };
  }, []);
  return (
    <div ref={ref}>
      {near && Map ? <Map {...props} /> : <MapPlaceholder compact={props.compact} stackAside={props.stackAside} pins={props.pins.length} />}
    </div>
  );
}
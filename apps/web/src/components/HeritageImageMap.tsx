'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import type { ResponsiveSources } from '@/lib/media';
import { Link } from '@/i18n/navigation';
import { Picture } from './Picture';
import { MAP_VIEWBOX, project } from '@/lib/map';
import { declutterPins } from '@/lib/pin-layout';

export interface HeritagePin { slug: string; name: string; lng: number; lat: number; province?: string }

/**
 * A self-hosted heritage map: the supplied antique map of Iran with the works'
 * locations projected on top of it. No tiles, no third-party service, no CDN.
 * The pin list is the accessible equivalent of the visual markers.
 *
 * `mapSources` (resolved on the server) lets the map be served through the
 * responsive pipeline; without it the component falls back to the committed
 * original.
 */
export function HeritageImageMap({
  pins,
  label,
  locale = 'fa',
  highlight,
  compact = false,
  stackAside = false,
  mapSources,
}: {
  pins: HeritagePin[];
  label: string;
  locale?: Locale;
  highlight?: string;
  compact?: boolean;
  stackAside?: boolean;
  mapSources?: ResponsiveSources;
}) {
  const t = useTranslations('Explore');
  const [selected, setSelected] = useState<string | undefined>(highlight ?? pins[0]?.slug);
  const [zoom, setZoom] = useState(1);
  const current = pins.find((p) => p.slug === selected) ?? pins[0];

  // Pins for neighbouring works can land on top of each other on a country-scale
  // map, so their 26px targets would overlap. Measure the rendered map once and
  // nudge those pins apart by a few pixels (the map is explicitly approximate).
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (!box || box.w === 0 || box.h === 0) return null;
    const points = pins.map((p) => {
      const [x, y] = project(p.lng, p.lat);
      return { slug: p.slug, x: (x / MAP_VIEWBOX.width) * box.w, y: (y / MAP_VIEWBOX.height) * box.h };
    });
    return new Map(declutterPins(points).map((p) => [p.slug, p]));
  }, [pins, box]);

  const position = (p: HeritagePin) => {
    const placed = layout?.get(p.slug);
    if (placed && box) {
      return { left: `${(placed.x / box.w) * 100}%`, top: `${(placed.y / box.h) * 100}%` };
    }
    const [x, y] = project(p.lng, p.lat);
    return { left: `${(x / MAP_VIEWBOX.width) * 100}%`, top: `${(y / MAP_VIEWBOX.height) * 100}%` };
  };

  return (
    <div className={`he-heritage-map${compact ? ' he-heritage-map-compact' : ''}${stackAside ? ' he-heritage-map-stack' : ''}`}>
      <div className="he-heritage-stage" ref={stageRef}>
        <div className="he-heritage-zoom" style={{ transform: `scale(${zoom})` }}>
          <Picture sources={mapSources} src="/maps/iran-vintage.jpg" alt={label} width={1080} height={1088} sizes="(min-width: 1024px) 760px, 92vw" />
          {pins.map((p) => {
            const active = p.slug === selected;
            return (
              <button
                key={p.slug}
                type="button"
                className={`he-heritage-pin${active ? ' is-active' : ''}`}
                style={position(p)}
                aria-label={p.name}
                aria-pressed={active}
                onClick={() => setSelected(p.slug)}
              >
                <span className="he-heritage-pin-dot" aria-hidden="true" />
                {active ? <span className="he-heritage-pin-name">{p.name}</span> : null}
              </button>
            );
          })}
        </div>
        <div className="he-heritage-tools" role="group" aria-label={label}>
          <button type="button" aria-label={locale === 'fa' ? 'کوچکتر' : 'Zoom out'} onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}>−</button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label={locale === 'fa' ? 'بزرگتر' : 'Zoom in'} onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}>+</button>
          <button type="button" onClick={() => setZoom(1)}>{locale === 'fa' ? 'بازنشانی' : 'Reset'}</button>
        </div>
        {current ? (
          <div className="he-heritage-card" aria-live="polite">
            <p className="cap">{t('selected')}</p>
            <h2>{current.name}</h2>
            {current.province ? <span className="cap">{current.province}</span> : null}
            <Link className="btn btn-primary btn-sm" href={`/works/${current.slug}`}>{t('read')}</Link>
          </div>
        ) : null}
      </div>
      {!compact ? (
        <aside className="he-heritage-aside">
          <h3 className="t-h4">{t('list')}</h3>
          <ul className="he-heritage-list">
            {pins.map((p, i) => (
              <li key={p.slug}>
                <Link href={`/works/${p.slug}`} className={p.slug === selected ? 'is-active' : undefined} aria-current={p.slug === selected ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setSelected(p.slug); }}>
                  <span className="he-iran-num" aria-hidden="true">{i + 1}</span>
                  <span>{p.name}</span>
                  {p.province ? <span className="cap">{p.province}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
          <p className="cap">{t('approx')}</p>
        </aside>
      ) : null}
    </div>
  );
}

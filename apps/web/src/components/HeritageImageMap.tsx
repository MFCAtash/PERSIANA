'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import type { ResponsiveSources } from '@/lib/media';
import { Link } from '@/i18n/navigation';
import { Picture } from './Picture';
import { MAP_VIEWBOX, project } from '@/lib/map';
import { declutterPins } from '@/lib/pin-layout';

export interface HeritagePin {
  slug: string;
  name: string;
  lng: number;
  lat: number;
  province?: string;
  /** `category` value recorded in the work's metadata (cultural / natural / …). */
  category?: string;
  /** Owner-supplied period/civilization text used for the period facet. */
  era?: string;
}

const TYPE_KEY: Record<string, 'typeCultural' | 'typeNatural' | 'typeIntangible' | 'typeTentative'> = {
  cultural: 'typeCultural',
  natural: 'typeNatural',
  intangible: 'typeIntangible',
  tentative: 'typeTentative',
};

/**
 * A self-hosted heritage map: the supplied antique map of Iran with the works'
 * locations projected on top of it. No tiles, no third-party service, no CDN.
 * The pin list is the accessible equivalent of the visual markers.
 *
 * Every pin is a real link to its work page; hovering or focusing a pin previews it in
 * the card, and clicking opens the work. With `filterable` (the full /explore/ map) two
 * facet rows — work type and recorded period — narrow the pins, the list and the count.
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
  filterable = false,
  mapSources,
}: {
  pins: HeritagePin[];
  label: string;
  locale?: Locale;
  highlight?: string;
  compact?: boolean;
  stackAside?: boolean;
  filterable?: boolean;
  mapSources?: ResponsiveSources;
}) {
  const t = useTranslations('Explore');
  const [selected, setSelected] = useState<string | undefined>(highlight ?? pins[0]?.slug);
  const [zoom, setZoom] = useState(1);
  const [kind, setKind] = useState('all');
  const [era, setEra] = useState('all');

  const visible = useMemo(
    () => pins.filter((p) => (kind === 'all' || p.category === kind) && (era === 'all' || p.era === era)),
    [pins, kind, era],
  );
  const types = useMemo(() => {
    const seen = new Set<string>();
    const rows: { value: string; label: string }[] = [];
    for (const p of pins) {
      if (!p.category || seen.has(p.category) || !TYPE_KEY[p.category]) continue;
      seen.add(p.category);
      rows.push({ value: p.category, label: t(TYPE_KEY[p.category]!) });
    }
    return rows;
  }, [pins, t]);
  const eras = useMemo(() => {
    const seen = new Set<string>();
    const rows: string[] = [];
    for (const p of pins) {
      if (!p.era || seen.has(p.era)) continue;
      seen.add(p.era);
      rows.push(p.era);
    }
    return rows;
  }, [pins]);

  const current = visible.find((p) => p.slug === selected) ?? visible[0];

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
    const points = visible.map((p) => {
      const [x, y] = project(p.lng, p.lat);
      return { slug: p.slug, x: (x / MAP_VIEWBOX.width) * box.w, y: (y / MAP_VIEWBOX.height) * box.h };
    });
    return new Map(declutterPins(points).map((p) => [p.slug, p]));
  }, [visible, box]);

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
      {filterable ? (
        <div className="he-heritage-filters">
          {types.length > 1 ? (
            <div className="he-heritage-filter-row" role="group" aria-label={t('filterTypeLabel')}>
              <Chip pressed={kind === 'all'} onClick={() => setKind('all')}>
                {t('allTypes')}
              </Chip>
              {types.map((tp) => (
                <Chip key={tp.value} pressed={kind === tp.value} onClick={() => setKind(tp.value)}>
                  {tp.label}
                </Chip>
              ))}
            </div>
          ) : null}
          {eras.length > 1 ? (
            <div className="he-heritage-filter-row" role="group" aria-label={t('filterEraLabel')}>
              <Chip pressed={era === 'all'} onClick={() => setEra('all')}>
                {t('allEras')}
              </Chip>
              {eras.map((e) => (
                <Chip key={e} pressed={era === e} onClick={() => setEra(e)}>
                  {e}
                </Chip>
              ))}
            </div>
          ) : null}
          <p className="he-heritage-count" aria-live="polite">
            {t('count', { count: localizeDigits(String(visible.length), locale) })}
          </p>
        </div>
      ) : null}

      <div className="he-heritage-stage" ref={stageRef}>
        <div className="he-heritage-zoom" style={{ transform: `scale(${zoom})` }}>
          <Picture
            sources={mapSources}
            src="/maps/iran-vintage.jpg"
            alt={label}
            width={1080}
            height={1088}
            sizes="(min-width: 1024px) 760px, 92vw"
            priority={filterable}
          />
          {visible.map((p) => {
            const active = p.slug === current?.slug;
            return (
              <Link
                key={p.slug}
                href={`/works/${p.slug}`}
                className={`he-heritage-pin${active ? ' is-active' : ''}`}
                style={position(p)}
                aria-label={p.name}
                title={p.province ? `${p.name} — ${p.province}` : p.name}
                onMouseEnter={() => setSelected(p.slug)}
                onFocus={() => setSelected(p.slug)}
              >
                <span className="he-heritage-pin-dot" aria-hidden="true" />
                {active ? <span className="he-heritage-pin-name">{p.name}</span> : null}
              </Link>
            );
          })}
        </div>
        <div className="he-heritage-tools" role="group" aria-label={label}>
          <button type="button" aria-label={t('zoomOut')} onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}>−</button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label={t('zoomIn')} onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}>+</button>
          <button type="button" onClick={() => setZoom(1)}>{t('zoomReset')}</button>
        </div>
        {current ? (
          <div className="he-heritage-card" aria-live="polite">
            <p className="cap">{t('selected')}</p>
            <h2>{current.name}</h2>
            {current.province ? <span className="cap">{current.province}</span> : null}
            {current.era ? <span className="cap">{current.era}</span> : null}
            <Link className="btn btn-primary btn-sm" href={`/works/${current.slug}`}>{t('read')}</Link>
          </div>
        ) : null}
      </div>
      {!compact ? (
        <aside className="he-heritage-aside">
          <h3 className="t-h4">{t('list')}</h3>
          {visible.length > 0 ? (
            <ul className="he-heritage-list">
              {visible.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={`/works/${p.slug}`}
                    className={p.slug === current?.slug ? 'is-active' : undefined}
                    onMouseEnter={() => setSelected(p.slug)}
                    onFocus={() => setSelected(p.slug)}
                  >
                    <span className="he-iran-num" aria-hidden="true">{i + 1}</span>
                    <span>{p.name}</span>
                    {p.province ? <span className="cap">{p.province}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="he-heritage-empty">{t('empty')}</p>
          )}
          <p className="cap">{t('approx')}</p>
        </aside>
      ) : null}
    </div>
  );
}

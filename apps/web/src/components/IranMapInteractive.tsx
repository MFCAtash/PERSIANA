'use client';
import { useState, type PointerEvent } from 'react';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { MAP_VIEWBOX, outlinePath, project } from '@/lib/map';

export interface MapPin { slug: string; name: string; lng: number; lat: number; category: string }

const CATEGORIES = ['all', 'cultural', 'natural'] as const;

/** Explore-style relief map with zoom, pan, layer switches, category filter and pin cards. */
export function IranMapInteractive({ pins, label, locale = 'fa' }: { pins: MapPin[]; label: string; locale?: Locale }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [layers, setLayers] = useState({ terrain: true, grid: true, routes: true });
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const outline = outlinePath();
  const shown = category === 'all' ? pins : pins.filter((p) => p.category === category);
  const points = shown.map((p) => project(p.lng, p.lat));
  const routes = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const active = pins.find((p) => p.slug === selected);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    setDrag({ x: event.clientX - pan.x, y: event.clientY - pan.y });
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    setPan({ x: event.clientX - drag.x, y: event.clientY - drag.y });
  };
  const onPointerUp = () => setDrag(null);

  const layerButton = (key: keyof typeof layers, fa: string, en: string) => (
    <button key={key} type="button" aria-pressed={layers[key]} onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}>
      {locale === 'fa' ? fa : en}
    </button>
  );

  return (
    <div className="he-map-live">
      <div className="he-map-controls" role="group" aria-label={label}>
        <div className="he-map-layers">
          {layerButton('terrain', 'برجستگی', 'Relief')}
          {layerButton('grid', 'شبکه', 'Grid')}
          {layerButton('routes', 'مسیرها', 'Routes')}
        </div>
        <div className="he-map-cats">
          {CATEGORIES.map((k) => (
            <button key={k} type="button" aria-pressed={category === k} onClick={() => { setCategory(k); setSelected(null); }}>
              {k === 'all' ? (locale === 'fa' ? 'همه' : 'All') : k === 'cultural' ? (locale === 'fa' ? 'فرهنگی' : 'Cultural') : (locale === 'fa' ? 'طبیعی' : 'Natural')}
            </button>
          ))}
        </div>
        <div className="he-map-zoom">
          <button type="button" aria-label={locale === 'fa' ? ' کوچکتر' : 'Zoom out'} onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}>−</button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label={locale === 'fa' ? 'بزرگتر' : 'Zoom in'} onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}>+</button>
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>{locale === 'fa' ? 'بازنشانی' : 'Reset'}</button>
        </div>
      </div>

      <svg
        className="he-map-canvas"
        viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
        role="img"
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <linearGradient id="hmx-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-accent-primary)' }} />
            <stop offset="0.5" style={{ stopColor: 'color-mix(in srgb, var(--color-accent-secondary) 72%, var(--color-bg-surface1))' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-accent-primary)' }} />
          </linearGradient>
          <pattern id="hmx-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" fill="none" stroke="var(--color-border-subtle)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="var(--color-bg-surface1)" />
        <g transform={`translate(${pan.x + 330 * (1 - zoom)} ${pan.y + 285 * (1 - zoom)}) scale(${zoom})`}>
          {layers.grid ? <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="url(#hmx-grid)" opacity="0.6" /> : null}
          {layers.terrain ? <path d={outline} transform="translate(0 13)" fill="var(--color-bg-canvas)" stroke="var(--color-border-subtle)" /> : null}
          <path d={outline} fill="url(#hmx-land)" stroke="var(--color-border-accent)" strokeWidth="2.4" strokeLinejoin="round" />
          {layers.routes && points.length > 1 ? <path d={routes} fill="none" stroke="var(--color-text-on-accent)" strokeOpacity="0.35" strokeWidth="1.6" strokeDasharray="5 7" /> : null}
          {shown.map((pin, i) => {
            const [x, y] = project(pin.lng, pin.lat);
            const on = pin.slug === selected;
            return (
              <g key={pin.slug} className="he-map-pin" role="button" tabIndex={0} aria-label={pin.name} onClick={() => setSelected(pin.slug)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(pin.slug); }}>
                <circle cx={x} cy={y} r={on ? 24 : 16} fill="var(--color-accent-primary)" opacity={on ? 0.32 : 0.16} />
                <circle cx={x} cy={y} r={on ? 16 : 12} fill="var(--color-bg-surface1)" stroke="var(--color-accent-primary)" strokeWidth={on ? 3.4 : 2.2} />
                <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--color-text-primary)">{localizeDigits(i + 1, locale)}</text>
              </g>
            );
          })}
        </g>
      </svg>

      {active ? (
        <div className="he-map-card" role="status">
          <strong>{active.name}</strong>
          <Link className="btn btn-sm btn-ghost" href={`/works/${active.slug}`}>{locale === 'fa' ? 'مشاهدهٔ اثر' : 'View work'}</Link>
          <button type="button" aria-label={locale === 'fa' ? 'بستن' : 'Close'} onClick={() => setSelected(null)}>×</button>
        </div>
      ) : null}

      <ol className="he-iran-legend" role="list">
        {pins.map((pin, i) => (
          <li key={pin.slug}>
            <button type="button" onClick={() => setSelected(pin.slug)}>
              <span className="he-iran-num" aria-hidden="true">{localizeDigits(i + 1, locale)}</span>
              <span>{pin.name}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

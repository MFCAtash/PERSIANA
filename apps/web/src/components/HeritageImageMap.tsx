'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { MAP_VIEWBOX, project } from '@/lib/map';

export interface HeritagePin { slug: string; name: string; lng: number; lat: number; province?: string }

/**
 * A self-hosted heritage map: the supplied antique map of Iran with the works'
 * locations projected on top of it. No tiles, no third-party service, no CDN.
 * The pin list is the accessible equivalent of the visual markers.
 */
export function HeritageImageMap({
  pins,
  label,
  locale = 'fa',
  highlight,
  compact = false,
  stackAside = false,
}: {
  pins: HeritagePin[];
  label: string;
  locale?: Locale;
  highlight?: string;
  compact?: boolean;
  stackAside?: boolean;
}) {
  const t = useTranslations('Explore');
  const [selected, setSelected] = useState<string | undefined>(highlight ?? pins[0]?.slug);
  const [zoom, setZoom] = useState(1);
  const current = pins.find((p) => p.slug === selected) ?? pins[0];

  const position = (p: HeritagePin) => {
    const [x, y] = project(p.lng, p.lat);
    return { left: `${(x / MAP_VIEWBOX.width) * 100}%`, top: `${(y / MAP_VIEWBOX.height) * 100}%` };
  };

  return (
    <div className={`he-heritage-map${compact ? ' he-heritage-map-compact' : ''}${stackAside ? ' he-heritage-map-stack' : ''}`}>
      <div className="he-heritage-stage">
        <div className="he-heritage-zoom" style={{ transform: `scale(${zoom})` }}>
          <img src="/maps/iran-vintage.jpg" alt={label} loading="lazy" decoding="async" width={1080} height={1088} />
          {pins.map((p, i) => {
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
                <span className="he-heritage-pin-dot" aria-hidden="true">{i + 1}</span>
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
            <strong>{current.name}</strong>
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
                <button type="button" className={p.slug === selected ? 'is-active' : undefined} onClick={() => setSelected(p.slug)}>
                  <span className="he-iran-num" aria-hidden="true">{i + 1}</span>
                  <span>{p.name}</span>
                  {p.province ? <span className="cap">{p.province}</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="cap">{t('approx')}</p>
        </aside>
      ) : null}
    </div>
  );
}

'use client';
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { CLUSTER_MIN_PINS, CLUSTER_RADIUS, clusterPins } from '@/lib/cluster';
import { MAP_VIEWBOX, outlinePath, project } from '@/lib/map';

export interface ExplorePin { slug: string; name: string; province: string; lng: number; lat: number }

/**
 * Pure-SVG map (ADR-0002) with a list alternative: every pin is a focusable button, the list below is the
 * accessible equivalent for screen readers and keyboard users. No network, no third-party tiles.
 */
export function ExploreMap({ pins }: { pins: ExplorePin[] }) {
  const t = useTranslations('Explore');
  const [selected, setSelected] = useState(pins[0]?.slug);
  const current = pins.find((p) => p.slug === selected) ?? pins[0];
  const [open, setOpen] = useState<string | null>(null);
  // clustering only from CLUSTER_MIN_PINS pins (radius 0 = every pin on its own); a cluster opens on click or when it holds the selected work
  const clusters = useMemo(() => clusterPins(pins.map((p) => { const [x, y] = project(p.lng, p.lat); return { slug: p.slug, x, y }; }), pins.length >= CLUSTER_MIN_PINS ? CLUSTER_RADIUS : 0), [pins]);
  return (
    <div className="map">
      <svg viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`} role="group" aria-label={t('mapLabel')}>
        <path d={outlinePath()} fill="var(--color-state-selected)" stroke="var(--color-border-accent)" strokeWidth={2} strokeLinejoin="round" />
        {clusters.flatMap((c) => {
          const expanded = c.members.length === 1 || c.id === open || c.members.includes(selected ?? '');
          if (!expanded) {
            return [(
              <g key={c.id} className="pin cluster" tabIndex={0} role="button" aria-label={t('clusterLabel', { count: c.members.length })} aria-expanded={false} transform={`translate(${c.x} ${c.y})`} onClick={() => setOpen(c.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(c.id); } }}>
                <circle r={15} />
                <text y={5} textAnchor="middle" fontSize={14} fill="var(--color-text-primary)">{c.members.length}</text>
              </g>
            )];
          }
          return c.members.flatMap((slug) => {
            const p = pins.find((q) => q.slug === slug);
            if (!p) return [];
            const [x, y] = project(p.lng, p.lat);
            return [(
              <g key={p.slug} className={`pin${p.slug === selected ? ' sel' : ''}`} tabIndex={0} role="button" aria-label={p.name} aria-pressed={p.slug === selected} transform={`translate(${x} ${y})`} onClick={() => setSelected(p.slug)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(p.slug); } }}>
                <circle r={p.slug === selected ? 12 : 9} />
                {p.slug === selected ? <text y={-18} textAnchor="middle" fontSize={14} fill="var(--color-text-primary)" style={{ paintOrder: 'stroke', stroke: 'var(--color-bg-surface1)', strokeWidth: 4 }}>{p.name}</text> : null}
              </g>
            )];
          });
        })}
      </svg>
      <aside>
        {current ? (
          <div className="panel2" aria-live="polite" style={{ marginBlockEnd: 'var(--space-4)' }}>
            <p className="overline">{t('selected')}</p>
            <h2 className="t-h3">{current.name}</h2>
            <p className="muted">{current.province}</p>
            <div className="cta">
              <Link className="btn btn-primary btn-sm" href={`/works/${current.slug}`}>{t('read')}</Link>
            </div>
          </div>
        ) : null}
        <h2 className="t-h4" style={{ marginBlockEnd: 'var(--space-3)' }}>{t('list')}</h2>
        <ul className="list">
          {pins.map((p) => (
            <li key={p.slug}>
              <a href={`#${p.slug}`} className={p.slug === selected ? 'sel' : undefined} aria-current={p.slug === selected ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setSelected(p.slug); }}>
                <span>{p.name}</span>
                <span className="cap">{p.province}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="cap" style={{ marginBlockStart: 'var(--space-3)' }}>{t('approx')}</p>
      </aside>
    </div>
  );
}

import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { MAP_VIEWBOX, outlinePath, project } from '@/lib/map';

export interface Pin { slug: string; name: string; lng: number; lat: number }

/**
 * A layered, relief-style map of Iran for the home page: an extruded landmass,
 * a gridded canvas, heritage pins with numbered markers, and a small legend.
 * The outline is schematic (ADR-0002) and deliberately not a border claim.
 * The interactive map lives in ExploreMap.
 */
export function IranMap({ pins, highlight, label, locale = 'fa' }: { pins: Pin[]; highlight?: string; label: string; locale?: Locale }) {
  const outline = outlinePath();
  const points = pins.map((p) => project(p.lng, p.lat));
  const routes = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

  return (
    <div className="he-iran-map">
      <svg viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`} role="img" aria-label={label}>
        <defs>
          <linearGradient id="hm-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-accent-primary)' }} />
            <stop offset="0.48" style={{ stopColor: 'color-mix(in srgb, var(--color-accent-secondary, var(--color-accent-primary)) 70%, var(--color-bg-surface1))' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-accent-primary)' }} />
          </linearGradient>
          <linearGradient id="hm-side" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--color-accent-primary) 45%, var(--color-bg-canvas))' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-bg-canvas)' }} />
          </linearGradient>
          <radialGradient id="hm-aura" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" style={{ stopColor: 'var(--color-accent-primary)', stopOpacity: 0.22 }} />
            <stop offset="1" style={{ stopColor: 'var(--color-accent-primary)', stopOpacity: 0 }} />
          </radialGradient>
          <pattern id="hm-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" fill="none" stroke="var(--color-border-subtle)" strokeWidth="0.7" opacity="0.55" />
          </pattern>
        </defs>

        <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="var(--color-bg-surface1)" />
        <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="url(#hm-grid)" />
        <ellipse cx="330" cy="285" rx="300" ry="240" fill="url(#hm-aura)" />

        {/* the two offset copies give the landmass a raised, three-dimensional edge */}
        <path d={outline} transform="translate(0 13)" fill="var(--color-bg-canvas)" stroke="var(--color-border-subtle)" strokeWidth="1" />
        <path d={outline} transform="translate(0 7)" fill="url(#hm-side)" />
        <path d={outline} fill="url(#hm-land)" stroke="var(--color-border-accent)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d={outline} transform="translate(4 -4) scale(0.994)" fill="none" stroke="var(--color-text-on-accent)" strokeOpacity="0.35" strokeWidth="1" />

        {/* a faint caravan route linking the heritage sites */}
        {points.length > 1 ? <path d={routes} fill="none" stroke="var(--color-text-on-accent)" strokeOpacity="0.28" strokeWidth="1.6" strokeDasharray="5 7" strokeLinecap="round" /> : null}

        {pins.map((pin, i) => {
          const [x, y] = project(pin.lng, pin.lat);
          const on = pin.slug === highlight;
          const r = on ? 18 : 14;
          return (
            <g key={pin.slug} className="he-iran-pin">
              <circle cx={x} cy={y} r={r + 8} fill="var(--color-accent-primary)" opacity={on ? 0.2 : 0.1} />
              <circle cx={x} cy={y} r={r} fill="var(--color-bg-surface1)" stroke="var(--color-accent-primary)" strokeWidth={on ? 3.2 : 2.2} />
              <circle cx={x} cy={y} r={r - 4} fill="var(--color-accent-primary)" opacity="0.28" />
              <text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--color-text-primary)" style={{ fontFamily: 'var(--font-ui)' }}>
                {localizeDigits(i + 1, locale)}
              </text>
            </g>
          );
        })}

        {/* compass */}
        <g transform="translate(596 72)" opacity="0.8">
          <circle r="24" fill="none" stroke="var(--color-border-accent)" strokeWidth="1" />
          <path d="M0-20 5 0 0 20-5 0Z" fill="var(--color-accent-primary)" />
          <path d="M-20 0H20" stroke="var(--color-border-accent)" strokeWidth="1" />
          <text y="-29" textAnchor="middle" fontSize="13" fill="var(--color-text-secondary)" style={{ fontFamily: 'var(--font-ui)' }}>N</text>
        </g>
      </svg>
      {pins.length ? (
        <ol className="he-iran-legend" role="list">
          {pins.map((pin, i) => (
            <li key={pin.slug}>
              <span className="he-iran-num" aria-hidden="true">{localizeDigits(i + 1, locale)}</span>
              <span>{pin.name}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

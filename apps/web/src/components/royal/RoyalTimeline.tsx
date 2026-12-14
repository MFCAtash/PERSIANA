'use client';

import { Fragment, useMemo, useState } from 'react';
import type { Locale } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { formatAxisYear } from '@/lib/royal/years';

export interface TimelineKing {
  slug: string;
  name: string;
  href: string;
  era: string;
  meta: string;
  start: number;
  end: number;
}

export interface TimelineEmpire {
  slug: string;
  name: string;
  href: string;
  era: string;
  meta: string;
  start: number;
  end: number;
  kings: TimelineKing[];
}

export interface TimelineLabels {
  filterLabel: string;
  allEras: string;
  legendEmpire: string;
  legendKing: string;
  axisNote: string;
  empty: string;
}

const PAD_BP = 0.03;

/**
 * «گاه‌شمار» — one proportional axis for the nine governments and their kings,
 * ordered by the year ranges already stored in the archive. Bars are positioned
 * and sized by year (astronomical: negative = BCE). The era chips only decide
 * what is visible; the axis rescales to the visible set.
 */
export function RoyalTimeline({
  empires,
  eras,
  locale,
  labels,
}: {
  empires: TimelineEmpire[];
  eras: { value: string; label: string }[];
  locale: Locale;
  labels: TimelineLabels;
}) {
  const [era, setEra] = useState('all');

  const shown = useMemo(
    () =>
      empires
        .filter((e) => era === 'all' || e.era === era || e.kings.some((k) => k.era === era))
        .map((e) => ({ empire: e, kings: e.kings.filter((k) => era === 'all' || k.era === era) })),
    [empires, era],
  );

  const years = shown.flatMap(({ empire, kings }) => [empire.start, empire.end, ...kings.flatMap((k) => [k.start, k.end])]);
  if (years.length === 0) return <p className="royal-empty">{labels.empty}</p>;

  const lo = Math.min(...years);
  const hi = Math.max(...years);
  const pad = Math.max(25, Math.round((hi - lo) * PAD_BP));
  const min = lo - pad;
  const max = hi + pad;
  const span = max - min || 1;
  const pct = (year: number) => ((year - min) / span) * 100;
  const width = (start: number, end: number) => Math.max(1.4, pct(end) - pct(start));

  // A fixed 250-year step leaves a filtered view with a single tick; adapt to the visible span.
  const step = span > 2400 ? 250 : span > 1100 ? 100 : span > 400 ? 50 : 20;
  const ticks: number[] = [];
  for (let year = Math.ceil(min / step) * step; year <= max; year += step) {
    if (year !== 0) ticks.push(year);
  }

  return (
    <div className="royal-tl">
      <div className="royal-controls">
        <div className="royal-facet-row" role="group" aria-label={labels.filterLabel}>
          <Chip pressed={era === 'all'} onClick={() => setEra('all')}>
            {labels.allEras}
          </Chip>
          {eras.map((e) => (
            <Chip key={e.value} pressed={era === e.value} onClick={() => setEra(e.value)}>
              {e.label}
            </Chip>
          ))}
        </div>
        <p className="royal-tl-legend">
          <span className="royal-tl-key royal-tl-key--empire" aria-hidden="true" />
          {labels.legendEmpire}
          <span className="royal-tl-key royal-tl-key--king" aria-hidden="true" />
          {labels.legendKing}
        </p>
      </div>

      <div className="royal-tl-board" dir="ltr">
        <div className="royal-tl-row royal-tl-row--axis" aria-hidden="true">
          <span />
          <div className="royal-tl-track royal-tl-track--axis">
            {ticks.map((year) => (
              <span key={year} className="royal-tl-tick" style={{ insetInlineStart: `${pct(year)}%` }}>
                {formatAxisYear(year, locale)}
              </span>
            ))}
          </div>
        </div>

        {shown.map(({ empire, kings }) => (
          <Fragment key={empire.slug}>
            <Link className="royal-tl-row royal-tl-row--empire" href={empire.href} title={`${empire.name} — ${empire.meta}`}>
              <span className="royal-tl-label">
                <span className="royal-tl-name">{empire.name}</span>
                <span className="royal-tl-meta">{empire.meta}</span>
              </span>
              <span className="royal-tl-track">
                <span
                  className="royal-tl-bar royal-tl-bar--empire"
                  style={{ insetInlineStart: `${pct(empire.start)}%`, inlineSize: `${width(empire.start, empire.end)}%` }}
                />
              </span>
            </Link>
            {kings.map((king) => (
              <Link key={king.slug} className="royal-tl-row royal-tl-row--king" href={king.href} title={`${king.name} — ${king.meta}`}>
                <span className="royal-tl-label">
                  <span className="royal-tl-name">{king.name}</span>
                </span>
                <span className="royal-tl-track">
                  <span
                    className="royal-tl-bar royal-tl-bar--king"
                    style={{ insetInlineStart: `${pct(king.start)}%`, inlineSize: `${width(king.start, king.end)}%` }}
                  />
                </span>
              </Link>
            ))}
          </Fragment>
        ))}
      </div>

      <p className="royal-tl-note">{labels.axisNote}</p>
    </div>
  );
}

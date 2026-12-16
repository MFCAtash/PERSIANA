'use client';

import { Fragment, useMemo, useState } from 'react';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { filterTimeline, ribbonSegments } from '@/lib/royal/timeline';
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
  filterEmpireLabel: string;
  allEras: string;
  allEmpires: string;
  overviewLabel: string;
  ribbonHint: string;
  summary: string;
  clearFilters: string;
  legendEmpire: string;
  legendKing: string;
  axisNote: string;
  empty: string;
}

const PAD_BP = 0.03;

/**
 * «گاه‌شمار» — one proportional axis for the nine governments and their kings,
 * ordered by the year ranges already stored in the archive. Bars are positioned
 * and sized by year (astronomical: negative = BCE).
 *
 * Above the axis sits a compact overview ribbon: one linked band per government,
 * sized by its real span, so all nine periods are visible even when the board is
 * filtered. Era and government chips only decide what is visible; the axis rescales
 * to the visible set.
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
  const [empire, setEmpire] = useState('all');

  const shown = useMemo(() => filterTimeline(empires, era, empire), [empires, era, empire]);
  const ribbon = useMemo(() => ribbonSegments(empires), [empires]);

  const formatCount = (n: number) => localizeDigits(String(n), locale);
  const totalKings = shown.reduce((sum, { kings }) => sum + kings.length, 0);
  const summary = labels.summary
    .replace('{empires}', formatCount(shown.length))
    .replace('{kings}', formatCount(totalKings));

  const years = shown.flatMap(({ empire: e, kings }) => [e.start, e.end, ...kings.flatMap((k) => [k.start, k.end])]);
  if (years.length === 0 && ribbon.length === 0) return <p className="royal-empty">{labels.empty}</p>;

  const lo = years.length > 0 ? Math.min(...years) : 0;
  const hi = years.length > 0 ? Math.max(...years) : 1;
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

  const filtersActive = era !== 'all' || empire !== 'all';
  const clearFilters = () => {
    setEra('all');
    setEmpire('all');
  };

  return (
    <div className="royal-tl">
      {ribbon.length > 0 ? (
        <nav className="royal-tl-ribbon-wrap" aria-label={labels.overviewLabel}>
          <ol className="royal-tl-ribbon" dir="ltr">
            {ribbon.map(({ item, years: spanYears }) => (
              <li key={item.slug} className="royal-tl-ribbon-item" style={{ flexGrow: spanYears }}>
                <Link
                  href={item.href}
                  className={`royal-tl-band${empire === item.slug ? ' is-active' : ''}`}
                  title={`${item.name} — ${item.meta}`}
                  aria-current={empire === item.slug ? 'true' : undefined}
                >
                  <span className="royal-tl-band-name" dir="auto">
                    {item.name}
                  </span>
                  <span className="royal-tl-band-meta" dir="auto">
                    {item.meta}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p className="royal-tl-ribbon-hint">{labels.ribbonHint}</p>
        </nav>
      ) : null}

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
        <div className="royal-facet-row" role="group" aria-label={labels.filterEmpireLabel}>
          <Chip pressed={empire === 'all'} onClick={() => setEmpire('all')}>
            {labels.allEmpires}
          </Chip>
          {empires.map((e) => (
            <Chip key={e.slug} pressed={empire === e.slug} onClick={() => setEmpire(e.slug)}>
              {e.name}
            </Chip>
          ))}
        </div>
        <div className="royal-tl-toolbar">
          <p className="royal-tl-legend">
            <span className="royal-tl-key royal-tl-key--empire" aria-hidden="true" />
            {labels.legendEmpire}
            <span className="royal-tl-key royal-tl-key--king" aria-hidden="true" />
            {labels.legendKing}
          </p>
          {filtersActive ? (
            <button type="button" className="royal-clear" onClick={clearFilters}>
              {labels.clearFilters}
            </button>
          ) : null}
        </div>
        <p className="royal-count royal-tl-summary" aria-live="polite">
          {summary}
        </p>
      </div>

      {years.length === 0 ? (
        <p className="royal-empty">{labels.empty}</p>
      ) : (
        <>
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

            {shown.map(({ empire: e, kings }) => (
              <Fragment key={e.slug}>
                <Link className="royal-tl-row royal-tl-row--empire" href={e.href} title={`${e.name} — ${e.meta}`}>
                  <span className="royal-tl-label">
                    <span className="royal-tl-name">{e.name}</span>
                    <span className="royal-tl-meta">{e.meta}</span>
                  </span>
                  <span className="royal-tl-track">
                    <span
                      className="royal-tl-bar royal-tl-bar--empire"
                      style={{ insetInlineStart: `${pct(e.start)}%`, inlineSize: `${width(e.start, e.end)}%` }}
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
        </>
      )}
    </div>
  );
}

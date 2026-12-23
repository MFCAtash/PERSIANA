'use client';

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { empireColor, filterTimeline } from '@/lib/royal/timeline';
import type { RoyalImage } from '@/lib/royal/types';
import { RoyalPicture } from './RoyalPicture';

export interface TimelineKing {
  slug: string;
  name: string;
  href: string;
  era: string;
  meta: string;
  start: number;
  end: number;
  cover?: RoyalImage;
}

export interface TimelineEmpire {
  slug: string;
  name: string;
  href: string;
  era: string;
  meta: string;
  start: number;
  end: number;
  cover?: RoyalImage;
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
  kingCount: string;
  prevDynasty: string;
  nextDynasty: string;
  goToDynasty: string;
}

const initialOf = (name: string): string => [...name.trim()][0] ?? '—';

/**
 * «گاه‌شمار» — «کاشی‌کاری سلسله‌ها»: one horizontal, scrollable row of compact
 * vertical tiles grouped by dynasty. Every dynasty has its own colour (top bar,
 * avatar ring, separator, header dot and dot-bar segment). Each group leads with a
 * tile linking to the government dossier, followed by one tile per king; dashed
 * rules separate the dynasties. A header shows the dynasty currently in view with
 * scroll buttons, and the dot bar jumps straight to any dynasty. Era/government
 * chips narrow the visible set, and every tile stays a link to its dossier.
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
  const [active, setActive] = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const groupRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const activeRef = useRef<string | null>(null);
  const scrollLockRef = useRef(0);

  const shown = useMemo(() => filterTimeline(empires, era, empire), [empires, era, empire]);
  const firstSlug = shown[0]?.empire.slug ?? null;
  const effectiveActive =
    shown.find(({ empire: e }) => e.slug === active)?.empire.slug ?? firstSlug;
  const activeIndex = Math.max(
    0,
    shown.findIndex(({ empire: e }) => e.slug === effectiveActive),
  );
  const activeGroup = shown[activeIndex];
  const activeColor = activeGroup ? empireColor(activeGroup.empire.slug) : '#d9b673';

  // Keep the ref in sync for scroll handlers without depending on stale state.
  useEffect(() => {
    activeRef.current = effectiveActive;
  }, [effectiveActive]);

  // Scroll the horizontal row itself (never the page) so a group lands at the
  // start or centre of the viewport. Works for both RTL and LTR scrollers.
  function scrollRowTo(slug: string, mode: 'start' | 'center', smooth: boolean) {
    const row = rowRef.current;
    const el = groupRefs.current.get(slug);
    if (!row || !el) return;
    const rr = row.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const cs = getComputedStyle(row);
    const rtl = cs.direction === 'rtl';
    // In both LTR and RTL scrollers the content moves opposite to scrollLeft,
    // so the scroll delta is (current position - wanted position).
    let delta: number;
    if (mode === 'start') {
      const pad = parseFloat(rtl ? cs.paddingRight : cs.paddingLeft) || 0;
      const wanted = rtl ? rr.right - pad : rr.left + pad;
      delta = (rtl ? er.right : er.left) - wanted;
    } else {
      delta = (er.left + er.right) / 2 - (rr.left + rr.right) / 2;
    }
    const reduce =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: row.scrollLeft + delta, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  // A filter change can hide the dynasty in view; bring the scroller back to
  // the first visible dynasty. The chip handlers reset `active` to null so the
  // header falls back to that first dynasty without a state update in an effect.
  useEffect(() => {
    if (!firstSlug) return;
    scrollLockRef.current = Date.now() + 200;
    scrollRowTo(firstSlug, 'start', false);
  }, [era, empire, firstSlug]);

  const pickEra = (value: string) => {
    setEra(value);
    setActive(null);
  };
  const pickEmpire = (value: string) => {
    setEmpire(value);
    setActive(null);
  };

  const formatCount = (n: number) => localizeDigits(String(n), locale);
  const totalKings = shown.reduce((sum, { kings }) => sum + kings.length, 0);
  const summary = labels.summary
    .replace('{empires}', formatCount(shown.length))
    .replace('{kings}', formatCount(totalKings));
  const kingCount = labels.kingCount.replace('{count}', formatCount(activeGroup?.kings.length ?? 0));

  const scrollToSlug = (slug: string) => {
    if (!groupRefs.current.has(slug)) return;
    setActive(slug);
    activeRef.current = slug;
    scrollLockRef.current = Date.now() + 700;
    scrollRowTo(slug, 'center', true);
  };

  const step = (dir: number) => {
    const target = shown[Math.min(shown.length - 1, Math.max(0, activeIndex + dir))];
    if (target && target.empire.slug !== effectiveActive) scrollToSlug(target.empire.slug);
  };

  const syncActive = () => {
    if (Date.now() < scrollLockRef.current) return;
    const row = rowRef.current;
    if (!row || shown.length === 0) return;
    const rr = row.getBoundingClientRect();
    // Measure scroll position from the physical start/end of the overflow range,
    // not the first/last tile's rect (an off-screen tile keeps its rect on the far
    // side and would wrongly read as "at the edge" at every scroll position).
    const maxScroll = Math.max(0, row.scrollWidth - row.clientWidth);
    const offset = Math.abs(row.scrollLeft);
    const atStart = offset <= 24;
    const atEnd = maxScroll > 0 && offset >= maxScroll - 24;
    let next: string;
    if (atStart) next = shown[0]!.empire.slug;
    else if (atEnd) next = shown[shown.length - 1]!.empire.slug;
    else {
      const center = (rr.left + rr.right) / 2;
      let best = { slug: shown[0]!.empire.slug, dist: Number.POSITIVE_INFINITY };
      for (const { empire: e } of shown) {
        const el = groupRefs.current.get(e.slug);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const dist = Math.abs((r.left + r.right) / 2 - center);
        if (dist < best.dist) best = { slug: e.slug, dist };
      }
      next = best.slug;
    }
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  };

  const filtersActive = era !== 'all' || empire !== 'all';
  const clearFilters = () => {
    setEra('all');
    setEmpire('all');
    setActive(null);
  };

  if (shown.length === 0) {
    return (
      <div className="royal-tl">
        <div className="royal-controls">
          <div className="royal-facet-row" role="group" aria-label={labels.filterLabel}>
            <Chip pressed={era === 'all'} onClick={() => pickEra('all')}>
              {labels.allEras}
            </Chip>
            {eras.map((e) => (
              <Chip key={e.value} pressed={era === e.value} onClick={() => pickEra(e.value)}>
                {e.label}
              </Chip>
            ))}
          </div>
          <div className="royal-facet-row" role="group" aria-label={labels.filterEmpireLabel}>
            <Chip pressed={empire === 'all'} onClick={() => pickEmpire('all')}>
              {labels.allEmpires}
            </Chip>
            {empires.map((e) => (
              <Chip key={e.slug} pressed={empire === e.slug} onClick={() => pickEmpire(e.slug)}>
                {e.name}
              </Chip>
            ))}
          </div>
          <div className="royal-tl-toolbar">
            {filtersActive ? (
              <button type="button" className="royal-clear" onClick={clearFilters}>
                {labels.clearFilters}
              </button>
            ) : null}
            <p className="royal-count royal-tl-summary" aria-live="polite">
              {summary}
            </p>
          </div>
        </div>
        <p className="royal-empty">{labels.empty}</p>
      </div>
    );
  }

  return (
    <div className="royal-tl">
      <div className="royal-controls">
        <div className="royal-facet-row" role="group" aria-label={labels.filterLabel}>
          <Chip pressed={era === 'all'} onClick={() => pickEra('all')}>
            {labels.allEras}
          </Chip>
          {eras.map((e) => (
            <Chip key={e.value} pressed={era === e.value} onClick={() => pickEra(e.value)}>
              {e.label}
            </Chip>
          ))}
        </div>
        <div className="royal-facet-row" role="group" aria-label={labels.filterEmpireLabel}>
          <Chip pressed={empire === 'all'} onClick={() => pickEmpire('all')}>
            {labels.allEmpires}
          </Chip>
          {empires.map((e) => (
            <Chip key={e.slug} pressed={empire === e.slug} onClick={() => pickEmpire(e.slug)}>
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

      <div className="royal-tl-stage">
        <div className="royal-tl-head">
          <Link
            className="royal-tl-dyn"
            style={{ '--c': activeColor } as CSSProperties}
            href={activeGroup!.empire.href}
            title={`${activeGroup!.empire.name} — ${activeGroup!.empire.meta}`}
          >
            <i aria-hidden="true" />
            <span>{activeGroup!.empire.name}</span>
            <small>{kingCount}</small>
          </Link>
          <div className="royal-tl-arrows">
            <button
              type="button"
              className={`royal-tl-arrow${locale === 'fa' ? ' is-flip' : ''}`}
              onClick={() => step(-1)}
              disabled={activeIndex === 0}
              aria-label={labels.prevDynasty}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className={`royal-tl-arrow${locale === 'fa' ? '' : ' is-flip'}`}
              onClick={() => step(1)}
              disabled={activeIndex >= shown.length - 1}
              aria-label={labels.nextDynasty}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        <div
          className="royal-tl-row"
          ref={rowRef}
          role="list"
          aria-label={labels.overviewLabel}
          onScroll={syncActive}
        >
          {shown.map(({ empire: e, kings }, gi) => {
            const color = empireColor(e.slug);
            const style = { '--c': color } as CSSProperties;
            return (
              <Fragment key={e.slug}>
                {gi > 0 ? <span className="royal-tl-bdiv" aria-hidden="true" /> : null}
                <div
                  className="royal-tl-group"
                  role="listitem"
                  ref={(node) => {
                    if (node) groupRefs.current.set(e.slug, node);
                    else groupRefs.current.delete(e.slug);
                  }}
                >
                  <Link
                    className="royal-tl-tile royal-tl-tile--empire"
                    style={style}
                    href={e.href}
                    title={`${e.name} — ${e.meta}`}
                  >
                    <span className="royal-tl-ava">
                      {e.cover?.src ? (
                        <RoyalPicture image={e.cover} alt={e.name} sizes="34px" />
                      ) : (
                        <span className="royal-tl-ava--mono" aria-hidden="true">{initialOf(e.name)}</span>
                      )}
                    </span>
                    <b>{e.name}</b>
                    <small>{e.meta}</small>
                  </Link>
                  {kings.map((king) => (
                    <Link
                      key={king.slug}
                      className="royal-tl-tile"
                      style={style}
                      href={king.href}
                      title={`${king.name} — ${king.meta}`}
                    >
                      <span className="royal-tl-ava">
                        {king.cover?.src ? (
                          <RoyalPicture image={king.cover} alt={king.name} sizes="34px" />
                        ) : (
                          <span className="royal-tl-ava--mono" aria-hidden="true">{initialOf(king.name)}</span>
                        )}
                      </span>
                      <b>{king.name}</b>
                      <small>{king.meta}</small>
                    </Link>
                  ))}
                </div>
              </Fragment>
            );
          })}
        </div>

        <div className="royal-tl-dots" role="group" aria-label={labels.overviewLabel}>
          {shown.map(({ empire: e }) => {
            const isOn = e.slug === effectiveActive;
            return (
              <button
                key={e.slug}
                type="button"
                className={`royal-tl-dot${isOn ? ' is-on' : ''}`}
                style={{ '--c': empireColor(e.slug) } as CSSProperties}
                onClick={() => scrollToSlug(e.slug)}
                aria-label={labels.goToDynasty.replace('{name}', e.name)}
                aria-current={isOn ? 'true' : undefined}
              />
            );
          })}
        </div>
        <p className="royal-tl-hint">{labels.ribbonHint}</p>
      </div>

      <p className="royal-tl-note">{labels.axisNote}</p>
    </div>
  );
}

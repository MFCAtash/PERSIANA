'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { localizeDigits } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { ROYAL_SORTS, sortRoyal, type RoyalSort } from '@/lib/royal/sort';

export interface RoyalEntry {
  slug: string;
  name: string;
  facet: string;
  era: string;
  meta: string;
  haystack: string;
  /** start of this entry's reign/span (astronomical years, BCE negative); null when unknown */
  startYear: number | null;
  card: ReactNode;
}

export interface RoyalBrowserLabels {
  searchLabel: string;
  searchPlaceholder: string;
  allFacets: string;
  allEras: string;
  facetLabel: string;
  eraLabel: string;
  sortLabel: string;
  sortArchive: string;
  sortChronology: string;
  sortRecent: string;
  sortName: string;
  count: string;
  noResults: string;
  clear: string;
}

const SORT_LABEL: Record<RoyalSort, keyof Pick<RoyalBrowserLabels, 'sortArchive' | 'sortChronology' | 'sortRecent' | 'sortName'>> = {
  archive: 'sortArchive',
  chronology: 'sortChronology',
  recent: 'sortRecent',
  name: 'sortName',
};

/**
 * Client-side search + facet filter + sort for the royal archive. Cards are
 * rendered on the server and passed in; this component only decides which are
 * visible and in what order, so every archive page stays a static HTML page with
 * the full, archive-ordered list present for no-JS readers and crawlers.
 */
export function RoyalBrowser({
  entries,
  facets,
  eras,
  locale,
  labels,
}: {
  entries: RoyalEntry[];
  facets: { value: string; label: string }[];
  eras: { value: string; label: string }[];
  locale: 'fa' | 'en';
  labels: RoyalBrowserLabels;
}) {
  const [q, setQ] = useState('');
  const [facet, setFacet] = useState('all');
  const [era, setEra] = useState('all');
  const [sort, setSort] = useState<RoyalSort>('archive');
  const query = q.trim().toLocaleLowerCase(locale === 'fa' ? 'fa' : 'en');
  const collator = useMemo(() => new Intl.Collator(locale === 'fa' ? 'fa' : 'en'), [locale]);

  const visible = useMemo(
    () =>
      entries.filter((e) => {
        if (facet !== 'all' && e.facet !== facet) return false;
        if (era !== 'all' && e.era !== era) return false;
        if (query && !e.haystack.toLocaleLowerCase(locale === 'fa' ? 'fa' : 'en').includes(query)) return false;
        return true;
      }),
    [entries, facet, era, query, locale],
  );

  const ordered = useMemo(() => sortRoyal(visible, sort, (a, b) => collator.compare(a, b)), [visible, sort, collator]);

  const active = query.length > 0 || facet !== 'all' || era !== 'all' || sort !== 'archive';
  const clear = () => {
    setQ('');
    setFacet('all');
    setEra('all');
    setSort('archive');
  };
  const count = localizeDigits(String(ordered.length), locale);

  return (
    <div className="royal-browser">
      <div className="royal-controls">
        <input
          className="royal-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={labels.searchPlaceholder}
          aria-label={labels.searchLabel}
          autoComplete="off"
        />
        <div className="royal-facet-row" role="group" aria-label={labels.facetLabel}>
          <Chip pressed={facet === 'all'} onClick={() => setFacet('all')}>
            {labels.allFacets}
          </Chip>
          {facets.map((f) => (
            <Chip key={f.value} pressed={facet === f.value} onClick={() => setFacet(f.value)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <div className="royal-facet-row" role="group" aria-label={labels.eraLabel}>
          <Chip pressed={era === 'all'} onClick={() => setEra('all')}>
            {labels.allEras}
          </Chip>
          {eras.map((e) => (
            <Chip key={e.value} pressed={era === e.value} onClick={() => setEra(e.value)}>
              {e.label}
            </Chip>
          ))}
        </div>
        <div className="royal-toolbar">
          <label className="royal-sort">
            <span className="royal-sort-label">{labels.sortLabel}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as RoyalSort)}>
              {ROYAL_SORTS.map((s) => (
                <option key={s} value={s}>
                  {labels[SORT_LABEL[s]]}
                </option>
              ))}
            </select>
          </label>
          {active ? (
            <button type="button" className="royal-clear" onClick={clear}>
              {labels.clear}
            </button>
          ) : null}
        </div>
      </div>

      <p className="royal-count" aria-live="polite">
        {labels.count.replace('{count}', count)}
      </p>

      {ordered.length > 0 ? (
        <div className="royal-grid">{ordered.map((e) => <div key={e.slug}>{e.card}</div>)}</div>
      ) : (
        <p className="royal-empty">{labels.noResults}</p>
      )}
    </div>
  );
}

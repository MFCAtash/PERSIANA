'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { localizeDigits } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui';

export interface RoyalEntry {
  slug: string;
  name: string;
  facet: string;
  era: string;
  meta: string;
  haystack: string;
  card: ReactNode;
}

export interface RoyalBrowserLabels {
  searchLabel: string;
  searchPlaceholder: string;
  allFacets: string;
  allEras: string;
  facetLabel: string;
  eraLabel: string;
  count: string;
  noResults: string;
  clear: string;
}

/**
 * Client-side search + facet filter for the royal archive. Cards are rendered on
 * the server and passed in; this component only decides which are visible, so
 * every kingdom page stays a static HTML page.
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
  const query = q.trim().toLocaleLowerCase(locale === 'fa' ? 'fa' : 'en');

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

  const active = query.length > 0 || facet !== 'all' || era !== 'all';
  const clear = () => {
    setQ('');
    setFacet('all');
    setEra('all');
  };
  const count = localizeDigits(String(visible.length), locale);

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
        {active ? (
          <button type="button" className="royal-clear" onClick={clear}>
            {labels.clear}
          </button>
        ) : null}
      </div>

      <p className="royal-count" aria-live="polite">
        {labels.count.replace('{count}', count)}
      </p>

      {visible.length > 0 ? (
        <div className="royal-grid">{visible.map((e) => <div key={e.slug}>{e.card}</div>)}</div>
      ) : (
        <p className="royal-empty">{labels.noResults}</p>
      )}
    </div>
  );
}

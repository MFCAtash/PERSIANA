'use client';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Hit } from '@persiana/search';
import type { Locale } from '@persiana/shared-utils';
import { createDataSource } from '@/lib/data/source';
import { applyListing, facet } from '@/lib/listing';
import { periodLabel, provinceLabel } from '@/lib/taxonomy';
import { DEFAULT_STATE, parseListingState, serializeListingState, withChange, type ListingState } from '@/lib/url-state';
import { readPendingInteractions } from '@/lib/works-boot';
import { WorksGrid, type WorkEntry } from './WorksGrid';
import { WorksListing, type ActiveFilter, type TFn } from './WorksListing';

export interface WorksBrowserProps { entries: WorkEntry[]; locale: Locale; initial?: Partial<ListingState> }

const readSaved = (): string[] => {
  try { return JSON.parse(window.localStorage.getItem('persiana-searches') ?? '[]') as string[]; } catch { return []; }
};

/**
 * The interactive works listing — the "island".
 *
 * It is loaded by {@link WorksIsland} only once the reader interacts (or immediately when the URL
 * already carries a query) and then replaces the static server catalogue with the same markup plus
 * behaviour. Cards are still rendered on the server and handed over as `entries`, so this module
 * carries logic only — never the card markup — and a visit without interaction downloads none of it.
 *
 * State lives in the URL (docs/sitemap-and-urls.md; ADR-0014). Search runs over the static index
 * (`createDataSource`, ADR-0012), loaded on first use.
 */
export function WorksBrowser({ entries, locale, initial }: WorksBrowserProps) {
  const t = useTranslations('Works');
  const c = useTranslations('Common');
  const source = useMemo(() => createDataSource(), []);
  // Seeded synchronously so the first client render already matches the shared link / buffered
  // interaction — no flash of the unfiltered catalogue. `readPendingInteractions` is read here too
  // (not just in the wrapper) so this first render reflects the freshest keystroke; the buffer is
  // still live at this point (WorksIsland clears it only after this mount).
  const [state, setState] = useState<ListingState>(() => ({ ...parseListingState(window.location.search), ...(initial ?? {}), ...readPendingInteractions() }));
  const [hadInitialQuery] = useState(() => Boolean(window.location.search));
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [degraded, setDegraded] = useState(false);
  // Only ever rendered on the client (the island is dynamically imported), so localStorage is safe here.
  const [savedSearches, setSavedSearches] = useState<string[]>(readSaved);

  // Back/forward: React never re-renders on history changes, so resync from the URL.
  useEffect(() => {
    const sync = () => setState(parseListingState(window.location.search));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // Taking over from the static catalogue replaces the server-rendered `#works-q` with this
  // controlled input — a different DOM node, so the browser drops focus and any keystroke typed
  // during the swap would land nowhere. The state above already folded the freshest buffered query
  // into the first render; `useLayoutEffect` runs in the same task as that swap (before the browser
  // can dispatch the next keystroke), so hand the caret back to the search box when the island
  // booted from typing. WorksIsland clears the buffer only after this, so the read is still live.
  useLayoutEffect(() => {
    const fresh = readPendingInteractions().q;
    if (fresh === undefined) return; // loaded from a click / a shared `?q=` link, not from typing
    const el = document.getElementById('works-q') as HTMLInputElement | null;
    if (!el) return;
    el.focus();
    try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* not a text input */ }
  }, []);

  // state → URL
  useEffect(() => {
    const next = `${window.location.pathname}${serializeListingState(state)}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, '', next);
  }, [state]);

  // Query → relevance ranking from the static index. Ranks are only consulted while a query is set,
  // so clearing the box needs no state reset.
  useEffect(() => {
    if (!state.q.trim()) return;
    let live = true;
    const id = window.setTimeout(() => {
      source.search(state.q, locale, { limit: 50 })
        .then((r) => { if (live) { setHits(r); setDegraded(source.kind === 'fallback' && source.lastUsed() === 'static'); } })
        .catch(() => { if (live) setHits([]); });
    }, 120);
    return () => { live = false; window.clearTimeout(id); };
  }, [state.q, locale, source]);

  const items = useMemo(() => entries.map((e) => e.item), [entries]);
  // A bare /works/ visit shows the whole catalogue (10 today). PAGE_SIZE=6 paging starts as soon
  // as the reader sorts, filters or arrives through a query string, so a shared link stays predictable.
  const pristine = !hadInitialQuery && !state.q.trim() && state.category === 'all' && state.type === 'all' && !state.province && !state.period && state.era === 'all' && !state.unesco && !state.near && state.sort === 'relevance' && state.page === 1;
  const rank = state.q.trim() && hits ? hits.map((h) => h.slug) : null;
  const result = applyListing(items, state, locale, rank, { all: pristine });
  const provinces = facet(items, 'provinces', state);
  const periods = facet(items, 'periods', state);
  const bySlug = new Map(entries.map((e) => [e.item.slug, e]));
  const set = (change: Partial<ListingState>) => setState((s) => withChange(s, change));

  const saveCurrent = () => {
    const qs = serializeListingState(state);
    if (!qs) return;
    setSavedSearches((prev) => {
      const next = [qs, ...prev.filter((v) => v !== qs)].slice(0, 6);
      try { window.localStorage.setItem('persiana-searches', JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  };
  const requestNear = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => set({ near: true, lat: pos.coords.latitude, lng: pos.coords.longitude, sort: 'distance' }),
      () => undefined,
      { timeout: 8000 },
    );
  };
  // One-time: "near me" was clicked before the island loaded, so the bootstrap only recorded the click.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (initial?.near) requestNear(); }, []);

  type FilterKey = 'q' | 'category' | 'type' | 'province' | 'period' | 'era' | 'unesco' | 'near';
  const activeFilters: ActiveFilter[] = [];
  if (state.q.trim()) activeFilters.push({ key: 'q', label: `${t('searchLabel')}: ${state.q}` });
  if (state.category !== 'all') activeFilters.push({ key: 'category', label: c(state.category) });
  if (state.type !== 'all') activeFilters.push({ key: 'type', label: c(state.type) });
  if (state.province) activeFilters.push({ key: 'province', label: provinceLabel(state.province, locale) });
  if (state.period) activeFilters.push({ key: 'period', label: periodLabel(state.period, locale) });
  if (state.era !== 'all') activeFilters.push({ key: 'era', label: t(`era${state.era.charAt(0).toUpperCase()}${state.era.slice(1)}`) });
  if (state.unesco) activeFilters.push({ key: 'unesco', label: t('unesco') });
  if (state.near) activeFilters.push({ key: 'near', label: t('nearMe') });
  const removeFilter = (key: FilterKey) => set(
    key === 'q' || key === 'province' || key === 'period' || key === 'era'
      ? (key === 'era' ? { era: 'all' } : { [key]: '' })
      : (key === 'unesco' || key === 'near' ? { [key]: false } : { [key]: 'all' }),
  );

  return (
    <WorksListing
      t={t as unknown as TFn}
      c={c as unknown as TFn}
      locale={locale}
      state={state}
      provinces={provinces}
      periods={periods}
      total={result.total}
      page={result.page}
      pageCount={result.pageCount}
      activeFilters={activeFilters}
      savedSearches={savedSearches}
      degraded={degraded}
      onChange={(ch) => setState((s) => withChange(s, ch))}
      onClear={() => setState(DEFAULT_STATE)}
      onRemoveFilter={(key) => removeFilter(key as FilterKey)}
      onApplySaved={(qs) => setState(parseListingState(qs))}
      onSave={saveCurrent}
      onNear={requestNear}
      onPageChange={(n) => { setState((s) => withChange(s, { page: n })); document.querySelector('[data-works-count]')?.scrollIntoView({ block: 'start' }); }}
    >
      <WorksGrid>
        {result.items.map((w) => <div key={w.slug} style={{ display: 'contents' }}>{bySlug.get(w.slug)?.card}</div>)}
      </WorksGrid>
    </WorksListing>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Hit } from '@persiana/search';
import { type Locale, localizeDigits } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { Pagination } from '@persiana/ui/components/Pagination';
import { Select } from '@persiana/ui/components/Field';
import { createDataSource } from '@/lib/data/source';
import { applyListing, facet, type ListingItem } from '@/lib/listing';
import { periodLabel, provinceLabel } from '@/lib/taxonomy';
import { DEFAULT_STATE, ERAS, parseListingState, serializeListingState, SORTS, withChange, type ListingState } from '@/lib/url-state';

export interface WorkEntry { item: ListingItem; card: ReactNode }

interface PendingInteraction { el: HTMLElement; type: 'click' | 'input' | 'change'; value?: string }

declare global {
  interface Window { __persianaWorksPending?: PendingInteraction[]; __persianaWorksHydrated?: boolean }
}

/**
 * Works listing (roadmap 5.3): search + category/type/province/period filters + sort + pagination.
 * Every control is mirrored in the URL (docs/sitemap-and-urls.md; ADR-0014), so a filtered view can be shared and survives reload/back.
 * Cards are rendered on the server; this component only chooses which to show. The search index loads on first use (static, ADR-0012).
 */
export function WorksBrowser({ entries, locale }: { entries: WorkEntry[]; locale: Locale }) {
  const t = useTranslations('Works');
  const c = useTranslations('Common');
  const source = useMemo(() => createDataSource(), []);
  const [state, setState] = useState<ListingState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [hadInitialQuery, setHadInitialQuery] = useState(false);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [savedSearches, setSavedSearches] = useState<string[]>([]);
  const topRef = useRef<HTMLParagraphElement>(null);
  const qRef = useRef<HTMLInputElement>(null);

  // URL → state (first load and back/forward)
  useEffect(() => {
    void Promise.resolve().then(() => setHadInitialQuery(Boolean(window.location.search)));
    const sync = () => void Promise.resolve().then(() => setState(parseListingState(window.location.search)));
    sync();
    void Promise.resolve().then(() => {
      setReady(true);
      try { setSavedSearches(JSON.parse(window.localStorage.getItem('persiana-searches') ?? '[]') as string[]); } catch { /* ignore */ }
    });
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // state → URL
  useEffect(() => {
    if (!ready) return;
    const next = `${window.location.pathname}${serializeListingState(state)}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, '', next);
  }, [state, ready]);

  useEffect(() => {
    if (!state.q.trim()) { void Promise.resolve().then(() => setHits(null)); return; }
    let live = true;
    const id = window.setTimeout(() => {
      source.search(state.q, locale, { limit: 50 })
        .then((r) => { if (live) { setHits(r); setDegraded(source.kind === 'fallback' && source.lastUsed() === 'static'); } })
        .catch(() => { if (live) setHits([]); });
    }, 120);
    return () => { live = false; window.clearTimeout(id); };
  }, [state.q, locale, source]);

  // Replay interactions recorded before React hydrated (see lib/works-hydration).
  // Text typing needs no replay: an uncontrolled `works-q` keeps the reader's
  // keystrokes across hydration, and we only adopt the DOM value at mount.
  useEffect(() => {
    window.__persianaWorksHydrated = true;
    const pending = window.__persianaWorksPending ?? [];
    window.__persianaWorksPending = [];
    for (const p of pending) {
      const el = p.el;
      if (!el || !el.isConnected) continue;
      if (p.type === 'click') { el.click(); continue; }
      if (p.type === 'input') continue; // already in the DOM
      (el as HTMLInputElement).value = p.value ?? '';
      el.dispatchEvent(new Event(p.type, { bubbles: true }));
    }
    // Adopt anything typed into `works-q` before React attached (no query in the URL wins).
    const typed = qRef.current?.value ?? '';
    if (typed && !new URLSearchParams(window.location.search).get('q')) setState((s) => (s.q ? s : withChange(s, { q: typed })));
  }, []);

  // Sync `works-q` from outside (clear button, URL restore, back/forward) without fighting live typing.
  useEffect(() => {
    const el = qRef.current;
    if (!el || document.activeElement === el) return;
    if (el.value !== state.q) el.value = state.q;
  }, [state.q]);

  const items = useMemo(() => entries.map((e) => e.item), [entries]);
  // A bare /works/ visit shows the whole catalogue (10 today). PAGE_SIZE=6 paging starts as soon
  // as the reader sorts, filters or arrives through a query string, so a shared link stays predictable.
  const pristine = !hadInitialQuery && !state.q.trim() && state.category === 'all' && state.type === 'all' && !state.province && !state.period && state.era === 'all' && !state.unesco && !state.near && state.sort === 'relevance' && state.page === 1;
  const result = applyListing(items, state, locale, hits ? hits.map((h) => h.slug) : null, { all: pristine });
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
  const useNear = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => set({ near: true, lat: pos.coords.latitude, lng: pos.coords.longitude, sort: 'distance' }),
      () => undefined,
      { timeout: 8000 },
    );
  };
  const filtered = state.q || state.category !== 'all' || state.type !== 'all' || state.province || state.period || state.era !== 'all' || state.unesco || state.near;
  type FilterKey = 'q' | 'category' | 'type' | 'province' | 'period' | 'era' | 'unesco' | 'near';
  const activeFilters: { key: FilterKey; label: string }[] = [];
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
    <div data-works-browser>
      <div className="toolbar" role="search">
        <div className="search">
          <label className="ui cap" htmlFor="works-q">{t('searchLabel')}</label>
          <input id="works-q" className="input" type="search" defaultValue={state.q} placeholder={t('searchPlaceholder')} autoComplete="off" maxLength={80} ref={qRef} onChange={(e) => set({ q: e.target.value })} />
        </div>
        {(['all', 'cultural', 'natural'] as const).map((k) => (
          <Chip key={k} pressed={state.category === k} onClick={() => set({ category: k })}>{k === 'all' ? t('all') : c(k)}</Chip>
        ))}
        {(['all', 'single', 'serial'] as const).map((k) => (
          <Chip key={k} pressed={state.type === k} onClick={() => set({ type: k })}>{k === 'all' ? t('allTypes') : c(k)}</Chip>
        ))}
      </div>
      <div className="toolbar">
        <Select label={t('province')} value={state.province} placeholder={t('any')} onChange={(e) => set({ province: e.target.value })} disabled={!ready}
          options={provinces.map((f) => ({ value: f.value, label: `${provinceLabel(f.value, locale)} (${localizeDigits(f.count, locale)})` }))} />
        <Select label={t('period')} value={state.period} placeholder={t('any')} onChange={(e) => set({ period: e.target.value })} disabled={!ready}
          options={periods.map((f) => ({ value: f.value, label: `${periodLabel(f.value, locale)} (${localizeDigits(f.count, locale)})` }))} />
        <Select label={t('sort')} value={state.sort} onChange={(e) => set({ sort: e.target.value as ListingState['sort'] })} disabled={!ready}
          options={SORTS.map((k) => ({ value: k, label: t(`sort_${k}`) }))} />
        {filtered ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setState(DEFAULT_STATE)}>{t('clear')}</button> : null}
      </div>
      <div className="toolbar">
        <span className="cap">{t('eraLabel')}</span>
        {ERAS.map((k) => (
          <Chip key={k} pressed={state.era === k} onClick={() => set({ era: k })}>{t(`era${k.charAt(0).toUpperCase()}${k.slice(1)}`)}</Chip>
        ))}
        <Chip pressed={state.unesco} onClick={() => set({ unesco: !state.unesco })}>{t('unesco')}</Chip>
        <Chip pressed={state.near} onClick={useNear}>{t('nearMe')}</Chip>
        <button type="button" className="btn btn-ghost btn-sm" onClick={saveCurrent}>{t('saveSearch')}</button>
      </div>
      {savedSearches.length ? (
        <div className="filter-summary" role="group" aria-label={t('savedSearches')}>
          <span className="cap">{t('savedSearches')}</span>
          {savedSearches.map((qs) => (
            <button key={qs} type="button" className="filter-summary-chip" onClick={() => setState(parseListingState(qs))}>{qs.replace(/^[?]/, '')}</button>
          ))}
        </div>
      ) : null}
      {activeFilters.length ? (
        <div className="filter-summary" role="group" aria-label={t('activeFilters')}>
          <span className="cap">{t('activeFilters')}</span>
          {activeFilters.map((f) => (
            <button key={f.key} type="button" className="filter-summary-chip" onClick={() => removeFilter(f.key)} title={t('clear')} aria-label={t('removeFilter')} aria-describedby={`works-filter-${f.key}`}>
              <span id={`works-filter-${f.key}`}>{f.label}</span><span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}
      <p className="cap" ref={topRef} aria-live="polite">{result.total === 0 ? t('noResults') : t('count', { count: localizeDigits(result.total, locale) })}</p>
      {degraded ? <p className="note">{t('degraded')}</p> : null}
      <div className="cards" style={{ marginBlockStart: 'var(--space-4)' }}>
        {result.items.map((w) => <div key={w.slug} style={{ display: 'contents' }}>{bySlug.get(w.slug)?.card}</div>)}
      </div>
      <Pagination
        className="ui-listing-pages"
        page={result.page}
        pageCount={result.pageCount}
        locale={locale}
        label={t('pagination')}
        prevLabel={t('prev')}
        nextLabel={t('next')}
        pageLabel={(n) => t('pageN', { n: localizeDigits(n, locale) })}
        onPageChange={(n) => { set({ page: n }); topRef.current?.scrollIntoView({ block: 'start' }); }}
      />
    </div>
  );
}

import type { ReactNode } from 'react';
import { type Locale, localizeDigits } from '@persiana/shared-utils';
import { Chip } from '@persiana/ui/components/primitives';
import { Pagination } from '@persiana/ui/components/Pagination';
import { periodLabel, provinceLabel } from '@/lib/taxonomy';
import { ERAS, SORTS, type ListingState } from '@/lib/url-state';

/** Minimal translator shape — `getTranslations` (server) and `useTranslations` (client) both satisfy it. */
export type TFn = (key: string, values?: Record<string, string | number>) => string;
export interface FacetOption { value: string; count: number }
export interface ActiveFilter { key: string; label: string }

export interface WorksListingProps {
  t: TFn;
  c: TFn;
  locale: Locale;
  state: ListingState;
  provinces: FacetOption[];
  periods: FacetOption[];
  total: number;
  page: number;
  pageCount: number;
  activeFilters?: ActiveFilter[];
  savedSearches?: string[];
  degraded?: boolean;
  /**
   * Handlers are only supplied by the interactive island. The static catalogue renders the very same
   * markup without them (React server components cannot carry functions), which is what makes the
   * first paint the complete, readable catalogue and keeps the two renderings identical.
   */
  onChange?: (change: Partial<ListingState>) => void;
  onClear?: () => void;
  onRemoveFilter?: (key: string) => void;
  onApplySaved?: (qs: string) => void;
  onSave?: () => void;
  onNear?: () => void;
  onPageChange?: (n: number) => void;
  children: ReactNode;
}

interface FieldSelectProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  interactive: boolean;
  select: string;
  onValue?: (value: string) => void;
}

/** `Field.Select` without `useId`, so the same control can also be server-rendered (roadmap 5.3). */
function FieldSelect({ id, label, value, placeholder, options, interactive, select, onValue }: FieldSelectProps) {
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={id}>{label}</label>
      <span className="ui-select">
        <select
          id={id}
          className="ui-control"
          data-select={select}
          {...(interactive ? { value, onChange: (e) => onValue?.(e.target.value) } : { defaultValue: value })}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <svg className="ui-select-chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </span>
    </div>
  );
}

/**
 * Works listing (roadmap 5.3): search + category/type/province/period filters + sort + pagination.
 * Every control is mirrored in the URL (docs/sitemap-and-urls.md; ADR-0014), so a filtered view can be shared and survives reload/back.
 *
 * One renderer, two callers: {@link WorksStaticCatalogue} (server, default state, no handlers — the
 * first paint and the no-JS view) and {@link WorksBrowser} (the client island, loaded on first
 * interaction). They must produce identical toolbar markup; this file is that single definition.
 */
export function WorksListing({
  t, c, locale, state, provinces, periods, total, page, pageCount,
  activeFilters = [], savedSearches = [], degraded = false,
  onChange, onClear, onRemoveFilter, onApplySaved, onSave, onNear, onPageChange, children,
}: WorksListingProps) {
  const interactive = Boolean(onChange);
  const set = (change: Partial<ListingState>) => onChange?.(change);
  const filtered = Boolean(state.q || state.category !== 'all' || state.type !== 'all' || state.province || state.period || state.era !== 'all' || state.unesco || state.near);

  return (
    <div data-works-browser>
      <div className="toolbar" data-works-toolbar role="search">
        <div className="search">
          <label className="ui cap" htmlFor="works-q">{t('searchLabel')}</label>
          <input
            id="works-q"
            className="input"
            type="search"
            autoComplete="off"
            maxLength={80}
            placeholder={t('searchPlaceholder')}
            {...(interactive ? { value: state.q, onChange: (e) => set({ q: e.target.value }) } : { defaultValue: state.q })}
          />
        </div>
        {(['all', 'cultural', 'natural'] as const).map((k) => (
          <Chip key={k} pressed={state.category === k} data-facet="category" data-value={k} onClick={interactive ? () => set({ category: k }) : undefined}>{k === 'all' ? t('all') : c(k)}</Chip>
        ))}
        {(['all', 'single', 'serial'] as const).map((k) => (
          <Chip key={k} pressed={state.type === k} data-facet="type" data-value={k} onClick={interactive ? () => set({ type: k }) : undefined}>{k === 'all' ? t('allTypes') : c(k)}</Chip>
        ))}
      </div>
      <div className="toolbar" data-works-toolbar>
        <FieldSelect id="works-province" select="province" label={t('province')} value={state.province} placeholder={t('any')} interactive={interactive} onValue={(v) => set({ province: v })}
          options={provinces.map((f) => ({ value: f.value, label: `${provinceLabel(f.value, locale)} (${localizeDigits(f.count, locale)})` }))} />
        <FieldSelect id="works-period" select="period" label={t('period')} value={state.period} placeholder={t('any')} interactive={interactive} onValue={(v) => set({ period: v })}
          options={periods.map((f) => ({ value: f.value, label: `${periodLabel(f.value, locale)} (${localizeDigits(f.count, locale)})` }))} />
        <FieldSelect id="works-sort" select="sort" label={t('sort')} value={state.sort} placeholder={t('any')} interactive={interactive} onValue={(v) => set({ sort: v as ListingState['sort'] })}
          options={SORTS.map((k) => ({ value: k, label: t(`sort_${k}`) }))} />
        {filtered ? <button type="button" className="btn btn-ghost btn-sm" data-work-clear onClick={interactive ? () => onClear?.() : undefined}>{t('clear')}</button> : null}
      </div>
      <div className="toolbar" data-works-toolbar>
        <span className="cap">{t('eraLabel')}</span>
        {ERAS.map((k) => (
          <Chip key={k} pressed={state.era === k} data-facet="era" data-value={k} onClick={interactive ? () => set({ era: k }) : undefined}>{t(`era${k.charAt(0).toUpperCase()}${k.slice(1)}`)}</Chip>
        ))}
        <Chip pressed={state.unesco} data-facet="unesco" onClick={interactive ? () => set({ unesco: !state.unesco }) : undefined}>{t('unesco')}</Chip>
        <Chip pressed={state.near} data-facet="near" onClick={interactive ? () => onNear?.() : undefined}>{t('nearMe')}</Chip>
        <button type="button" className="btn btn-ghost btn-sm" data-work-save onClick={interactive ? () => onSave?.() : undefined}>{t('saveSearch')}</button>
      </div>
      {savedSearches.length ? (
        <div className="filter-summary" data-works-toolbar role="group" aria-label={t('savedSearches')}>
          <span className="cap">{t('savedSearches')}</span>
          {savedSearches.map((qs) => (
            <button key={qs} type="button" className="filter-summary-chip" data-work-saved={qs} onClick={interactive ? () => onApplySaved?.(qs) : undefined}>{qs.replace(/^[?]/, '')}</button>
          ))}
        </div>
      ) : null}
      {activeFilters.length ? (
        <div className="filter-summary" data-works-toolbar role="group" aria-label={t('activeFilters')}>
          <span className="cap">{t('activeFilters')}</span>
          {activeFilters.map((f) => (
            <button key={f.key} type="button" className="filter-summary-chip" data-work-filter={f.key} onClick={interactive ? () => onRemoveFilter?.(f.key) : undefined} title={t('clear')} aria-label={t('removeFilter')} aria-describedby={`works-filter-${f.key}`}>
              <span id={`works-filter-${f.key}`}>{f.label}</span><span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}
      <p className="cap" data-works-count aria-live="polite">{total === 0 ? t('noResults') : t('count', { count: localizeDigits(total, locale) })}</p>
      {degraded ? <p className="note">{t('degraded')}</p> : null}
      {children}
      {onPageChange && pageCount > 1 ? (
        <Pagination
          className="ui-listing-pages"
          page={page}
          pageCount={pageCount}
          locale={locale}
          label={t('pagination')}
          prevLabel={t('prev')}
          nextLabel={t('next')}
          pageLabel={(n) => t('pageN', { n: localizeDigits(n, locale) })}
          onPageChange={onPageChange}
        />
      ) : null}
    </div>
  );
}

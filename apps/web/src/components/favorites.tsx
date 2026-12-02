'use client';
import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Button } from '@persiana/ui';
import { Link } from '@/i18n/navigation';
import { FAVORITES_EVENT, FAVORITES_KEY, parseFavorites, serializeFavorites, toggleFavorite } from '@/lib/favorites';

/**
 * Favourites store on top of localStorage (roadmap 5.10). Only slugs are stored.
 * - SSR/hydration: the server snapshot is always "empty", so the first client render matches the HTML; real state arrives right after
 *   hydration without any layout change (the heart keeps its size, the nav counter reserves its space).
 * - Tabs: the native `storage` event covers other tabs, a custom event covers this tab.
 * - Storage blocked (private mode / quota): state lives in memory for the session instead of throwing.
 */
let memory: string | null = null;
let memoryOnly = false;

function read(): string | null {
  if (memoryOnly) return memory;
  try {
    return window.localStorage.getItem(FAVORITES_KEY);
  } catch {
    memoryOnly = true;
    return memory;
  }
}
function write(value: string): void {
  if (!memoryOnly) {
    try {
      window.localStorage.setItem(FAVORITES_KEY, value);
      memory = value;
    } catch {
      memoryOnly = true;
      memory = value;
    }
  } else {
    memory = value;
  }
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}
function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === FAVORITES_KEY) onChange(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener(FAVORITES_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(FAVORITES_EVENT, onChange);
  };
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const ids = useMemo(() => parseFavorites(raw), [raw]);
  const toggle = useCallback((id: string) => write(serializeFavorites(toggleFavorite(parseFavorites(read()), id))), []);
  const clear = useCallback(() => write(serializeFavorites([])), []);
  return { ids, toggle, clear };
}

const Heart = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
    <path d="M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z" fill="var(--heart-fill, none)" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

/** Toggle button. The accessible name is constant; `aria-pressed` carries the state (no double announcement). */
export function FavoriteButton({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations('Favorites');
  const { ids, toggle } = useFavorites();
  const on = ids.includes(slug);
  return (
    <button type="button" className="ui-iconbtn ui-fav" aria-pressed={on} aria-label={t('label', { name })} onClick={() => toggle(slug)}>
      <Heart />
    </button>
  );
}

/** Header link with a live counter. The counter box is always rendered so the header never shifts. */
export function FavoritesNavLink({ locale, onNavigate }: { locale: Locale; onNavigate?: () => void }) {
  const t = useTranslations('Favorites');
  const { ids } = useFavorites();
  return (
    <Link className="ui-iconbtn ui-fav-nav" href="/favorites" aria-label={ids.length ? t('navCount', { count: localizeDigits(ids.length, locale) }) : t('nav')} onClick={onNavigate}>
      <Heart />
      <span className="ui-fav-count" aria-hidden="true">{ids.length ? localizeDigits(ids.length, locale) : ''}</span>
    </Link>
  );
}

export interface FavoriteEntry { slug: string; card: ReactNode }

/** The saved list: cards are rendered on the server for every work, the browser shows the saved subset. */
export function FavoritesList({ entries, locale }: { entries: FavoriteEntry[]; locale: Locale }) {
  const t = useTranslations('Favorites');
  const { ids, clear } = useFavorites();
  const known = new Set(entries.map((e) => e.slug));
  const shown = ids.filter((id) => known.has(id)).map((id) => entries.find((e) => e.slug === id)).filter((e): e is FavoriteEntry => Boolean(e));
  return (
    <div>
      <p className="cap" aria-live="polite">{shown.length === 0 ? t('empty') : t('count', { count: localizeDigits(shown.length, locale) })}</p>
      {shown.length === 0 ? (
        <p><Link className="btn btn-secondary" href="/works">{t('browse')}</Link></p>
      ) : (
        <>
          <div className="cards" style={{ marginBlockStart: 'var(--space-4)' }}>
            {shown.map((e) => <div key={e.slug} style={{ display: 'contents' }}>{e.card}</div>)}
          </div>
          <p style={{ marginBlockStart: 'var(--space-6)' }}><Button variant="ghost" onClick={clear}>{t('clear')}</Button></p>
        </>
      )}
      <p className="note">{t('privacy')}</p>
    </div>
  );
}

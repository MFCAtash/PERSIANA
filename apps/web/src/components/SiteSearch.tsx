'use client';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { Hit } from '@persiana/search';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { createDataSource } from '@/lib/data/source';
import { hitHref, linkable } from '@/lib/search-ui';

// The dialog is only ever shown after a click, so its module (and the overlay/focus-trap it
// carries) is a lazy chunk: it is not part of any page's first-render JS.
const SearchDialog = dynamic(() => import('@persiana/ui/components/SearchDialog').then((m) => m.SearchDialog), { ssr: false });

/**
 * Site search: a button in the header (and the "/" key) opens a dialog over the static index. Nothing is requested until it is opened.
 * Keyboard: type → ArrowDown moves into the results, ArrowUp returns to the input, Enter follows the focused link, Esc closes (focus returns to the button).
 * Built on `@persiana/ui` `SearchDialog`.
 */
export function SiteSearch({ locale }: { locale: Locale }) {
  const t = useTranslations('Search');
  const c = useTranslations('Common');
  const source = useMemo(() => createDataSource(), []);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const w = window as unknown as { __persianaSiteSearchHydrated?: boolean; __persianaPendingSlash?: boolean };
    w.__persianaSiteSearchHydrated = true;
    const open = () => {
      // Opened from a keyboard shortcut outside the trigger: make the search
      // button the logical opener so focus can return there on close.
      document.querySelector<HTMLElement>('.ui-search-btn')?.focus();
      setOpen(true);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      open();
    };
    const onCmdK = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keydown', onCmdK);
    // A `/` pressed before React hydrated would otherwise be lost; the inline
    // buffer script keeps it for replay.
    if (w.__persianaPendingSlash) { w.__persianaPendingSlash = false; open(); }
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keydown', onCmdK);
      w.__persianaSiteSearchHydrated = false;
    };
  }, []);

  useEffect(() => {
    if (!open || !q.trim()) { void Promise.resolve().then(() => { setHits(null); setFailed(false); }); return; }
    let live = true;
    const id = window.setTimeout(() => {
      source.search(q, locale, { limit: 8 }).then((r) => { if (live) { setHits(linkable(r)); setFailed(false); } }).catch(() => { if (live) { setHits([]); setFailed(true); } });
    }, 120);
    return () => { live = false; window.clearTimeout(id); };
  }, [q, open, locale, source]);

  const close = () => { setOpen(false); setQ(''); setHits(null); };
  const query = q.trim();
  const kindLabel: Record<Hit['kind'], string> = {
    heritage: t('kindHeritage'),
    king: t('kindKing'),
    empire: t('kindEmpire'),
    architecture: '',
    article: '',
  };
  // A command palette reads best grouped by kind, so sort by kind first (stable within a
  // kind keeps relevance order) and let SearchDialog print one header per section.
  const kindOrder: Hit['kind'][] = ['heritage', 'king', 'empire', 'article', 'architecture'];
  const ordered = [...(hits ?? [])].sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind));
  const results = ordered.map((h) => ({
    id: `${h.kind}:${h.slug}`,
    title: h.title,
    href: hitHref(h),
    ...(kindLabel[h.kind] ? { kind: kindLabel[h.kind], group: kindLabel[h.kind] } : {}),
    ...(h.snippet ? { snippet: h.snippet } : {}),
  }));

  const status = failed
    ? t('error')
    : hits === null
      ? t('hint')
      : !query
        ? t('hint')
        : hits.length === 0
          ? t('noResults')
          : t('count', { count: localizeDigits(hits.length, locale) });

  return (
    <>
      <button type="button" className="ui-iconbtn ui-search-btn" aria-haspopup="dialog" aria-label={t('open')} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M15 15l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      {open ? (
        <SearchDialog
          open={open}
          onClose={close}
          title={t('title')}
          closeLabel={c('close')}
          searchLabel={t('label')}
          query={q}
          onQueryChange={setQ}
          results={results}
          status={status}
          failed={failed}
          placeholder={t('placeholder')}
          linkAs={Link}
          onResultClick={close}
        >
          {!query ? (
            <nav className="ui-search-quick" aria-label={t('quickTitle')}>
              <p className="ui-search-quick-title">{t('quickTitle')}</p>
              <ul role="list" className="ui-search-quick-list">
                <li><Link href="/kings">{t('quickKings')}</Link></li>
                <li><Link href="/empires">{t('quickEmpires')}</Link></li>
                <li><Link href="/explore">{t('quickMap')}</Link></li>
                <li><Link href="/stories">{t('quickStories')}</Link></li>
              </ul>
            </nav>
          ) : null}
        </SearchDialog>
      ) : null}
    </>
  );
}

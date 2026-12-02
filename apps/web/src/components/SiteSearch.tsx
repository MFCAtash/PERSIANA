'use client';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { Hit } from '@persiana/search';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Dialog } from '@persiana/ui';
import { Link } from '@/i18n/navigation';
import { createDataSource } from '@/lib/data/source';
import { hitHref, linkable, moveIndex } from '@/lib/search-ui';

/**
 * Site search: a button in the header (and the "/" key) opens a dialog over the static index. Nothing is requested until it is opened.
 * Keyboard: type → ArrowDown moves into the results, ArrowUp returns to the input, Enter follows the focused link, Esc closes (focus returns to the button).
 */
export function SiteSearch({ locale }: { locale: Locale }) {
  const t = useTranslations('Search');
  const c = useTranslations('Common');
  const source = useMemo(() => createDataSource(), []);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      setOpen(true);
    };
    const onCmdK = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keydown', onCmdK);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keydown', onCmdK); };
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
  const links = () => [...(list.current?.querySelectorAll<HTMLAnchorElement>('a.ui-sr-link') ?? [])];
  const onInputKey = (e: KeyboardEvent) => { if (e.key === 'ArrowDown') { e.preventDefault(); links()[0]?.focus(); } };
  const onListKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const all = links();
    const now = all.findIndex((a) => a === document.activeElement);
    const next = moveIndex(now, e.key === 'ArrowDown' ? 1 : -1, all.length);
    (next === -1 ? input.current : all[next])?.focus();
  };

  return (
    <>
      <button type="button" className="ui-iconbtn ui-search-btn" aria-haspopup="dialog" aria-label={t('open')} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M15 15l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <Dialog open={open} onClose={close} title={t('title')} closeLabel={c('close')} initialFocusRef={input}>
        <label className="ui cap" htmlFor="site-search-q">{t('label')}</label>
        <input id="site-search-q" ref={input} className="input" type="search" value={q} placeholder={t('placeholder')} autoComplete="off" maxLength={80} onChange={(e) => setQ(e.target.value)} onKeyDown={onInputKey} />
        <p className="cap" aria-live="polite">
          {failed ? t('error') : hits === null ? t('hint') : hits.length === 0 ? t('noResults') : t('count', { count: localizeDigits(hits.length, locale) })}
        </p>
        {hits && hits.length > 0 ? (
          <ul ref={list} className="ui-sr-list" role="list" onKeyDown={onListKey}>
            {hits.map((h) => (
              <li key={`${h.kind}:${h.slug}`}>
                <Link className="ui-sr-link" href={hitHref(h)} onClick={close}>
                  <span className="ui-sr-title">{h.title}</span>
                  {h.snippet ? <span className="ui-sr-snippet">{h.snippet}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Dialog>
    </>
  );
}

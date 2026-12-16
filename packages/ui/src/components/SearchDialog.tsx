'use client';

import { Fragment, useMemo, useRef, type ElementType, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import { Dialog } from './Dialog';
import { safeHref } from '../lib/safeUrl';

export interface SearchDialogResult {
  /** Stable id. */
  id: string;
  /** Primary title. */
  title: string;
  /** Destination URL. */
  href: string;
  /** One-line excerpt. */
  snippet?: string;
  /** Extra meta (kind, province, date…). */
  meta?: ReactNode;
  /** Kind label shown before the title. */
  kind?: string;
  /**
   * Section header. Consecutive results that share a `group` are rendered under one
   * header, turning the dialog into a command palette with works / kings / governments.
   */
  group?: string;
}

export interface SearchDialogProps {
  /** Controlled open state. */
  open: boolean;
  onClose: () => void;
  /** Dialog + search landmark title. */
  title: string;
  /** Accessible name of the close button. */
  closeLabel: string;
  /** Accessible name of the search input. */
  searchLabel: string;
  /** Query value. */
  query: string;
  onQueryChange: (query: string) => void;
  /** Results for the current query (caller filters/searches). */
  results: SearchDialogResult[];
  /** Query empty / not yet run. */
  hintLabel?: string;
  /** Query ran, nothing found. */
  noResultsLabel?: string;
  /** Status line (e.g. count / error); overrides hint + no-results. */
  status?: ReactNode;
  /** `failed` status instead of results. */
  failed?: boolean;
  failedLabel?: string;
  /** Placeholder. */
  placeholder?: string;
  /** `maxLength`. */
  maxLength?: number;
  /** Fired on result click; `href` already passed through `safeHref`. */
  onNavigate?: (href: string) => void;
  /** Called with no args before navigation; receives nothing. */
  onResultClick?: () => void;
  /** Link renderer, e.g. next-intl `<Link>`. */
  linkAs?: ElementType;
  /** Extra trigger rendered in the dialog footer. */
  children?: ReactNode;
  className?: string;
  /** Focus the search input on open (default true). */
  autoFocus?: boolean;
}

function moveIndex(current: number, delta: number, length: number): number {
  // No wrap-around past the ends; -1 means "back to the input".
  if (length === 0) return -1;
  if (current === -1) return delta > 0 ? 0 : length - 1;
  const next = current + delta;
  if (next < 0) return -1;
  return Math.min(next, length - 1);
}

/**
 * SearchDialog — reusable dialog-wrapped search: `Dialog`, search input,
 * `.ui-sr-*` results, ↓/↑ arrow traversal, Enter on focused link, Escape
 * (from `Dialog`), live status. Caller owns querying. A *site-wide command
 * palette* should use `CommandPalette`; a *page-local* filter can use
 * `Combobox`. Not a duplicate of either.
 */
export function SearchDialog({
  open,
  onClose,
  title,
  closeLabel,
  searchLabel,
  query,
  onQueryChange,
  results,
  hintLabel,
  noResultsLabel,
  status,
  failed,
  failedLabel,
  placeholder,
  maxLength = 80,
  onNavigate,
  onResultClick,
  linkAs,
  children,
  className,
  autoFocus = true,
}: SearchDialogProps) {
  const A = (linkAs ?? 'a') as ElementType;
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const q = query.trim();

  const safeResults = useMemo(
    () => results.map((r) => ({ ...r, href: safeHref(r.href) })),
    [results],
  );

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

  const handleClose = () => { onClose(); };

  const statusNode: ReactNode =
    status ??
    (failed ? failedLabel ?? '' : !q ? hintLabel ?? '' : safeResults.length === 0 ? noResultsLabel ?? '' : null);

  return (
    <Dialog open={open} onClose={handleClose} title={title} closeLabel={closeLabel} {...(autoFocus ? { initialFocusRef: input } : {})} className={cn('ui-search-dialog', className)}>
      <label className="ui cap" htmlFor="ui-search-dialog-q">{searchLabel}</label>
      <input
        id="ui-search-dialog-q"
        ref={input}
        className="input"
        type="search"
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        maxLength={maxLength}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={onInputKey}
      />
      <p className="cap" aria-live="polite">{statusNode}</p>
      {!failed && safeResults.length > 0 ? (
        <ul ref={list} className="ui-sr-list" role="list" onKeyDown={onListKey}>
          {safeResults.map((r, i) => (
            <Fragment key={r.id}>
              {r.group && r.group !== safeResults[i - 1]?.group ? (
                <li className="ui-sr-group" role="presentation">{r.group}</li>
              ) : null}
              <li>
                <A
                  className="ui-sr-link"
                  href={r.href}
                  onClick={(e: { preventDefault: () => void }) => {
                    onResultClick?.();
                    if (onNavigate) { e.preventDefault(); onNavigate(r.href); }
                  }}
                >
                  <span className="ui-sr-title">
                    {r.kind ? <span className="ui-sr-kind">{r.kind}</span> : null}
                    {r.title}
                  </span>
                  {r.snippet ? <span className="ui-sr-snippet">{r.snippet}</span> : null}
                  {r.meta ? <span className="ui-sr-meta">{r.meta}</span> : null}
                </A>
              </li>
            </Fragment>
          ))}
        </ul>
      ) : null}
      {children ? <div className="ui-search-dialog-foot">{children}</div> : null}
    </Dialog>
  );
}

export { moveIndex as searchDialogMoveIndex };

import type { ReactNode } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';

export type PageToken = number | 'start-ellipsis' | 'end-ellipsis';

/** Pure: which page buttons to show (always first/last, current ± siblings, ellipses only when they hide ≥1 page). */
export function getPageRange(page: number, count: number, siblings = 1): PageToken[] {
  if (count <= 0) return [];
  const cur = Math.min(Math.max(1, page), count);
  const edge = siblings * 4 + 1; // five pages at either end for siblings = 1
  if (count <= edge + 2) return Array.from({ length: count }, (_, k) => k + 1);

  // Collect the visible numbers, then fill or ellipsise the gaps between them.
  const pages = new Set<number>([1, count]);
  if (cur <= edge) {
    for (let p = 2; p <= Math.min(edge, count - 1); p++) pages.add(p);
  } else if (cur >= count - edge + 1) {
    for (let p = Math.max(2, count - edge + 1); p <= count - 1; p++) pages.add(p);
  } else {
    for (let p = cur - siblings; p <= cur + siblings; p++) if (p > 1 && p < count) pages.add(p);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const out: PageToken[] = [];
  sorted.forEach((n, i) => {
    if (i > 0) {
      const gap = n - sorted[i - 1]!;
      if (gap === 2) out.push(n - 1);
      else if (gap > 2) out.push(sorted[i - 1]! <= cur ? 'start-ellipsis' : 'end-ellipsis');
    }
    out.push(n);
  });
  return out;
}

export interface PaginationProps {
  page: number;
  pageCount: number;
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** (n) => `Page n` — accessible name of each number. */
  pageLabel: (n: number) => string;
  /** Server-friendly links (SSG). If omitted, buttons call onPageChange. */
  hrefFor?: (page: number) => string;
  onPageChange?: (page: number) => void;
  locale?: 'fa' | 'en';
  siblings?: number;
  className?: string;
}

const Arrow = ({ dir }: { dir: 'prev' | 'next' }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" className={dir === 'prev' ? 'ui-flip-prev' : 'ui-flip-next'}><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

export function Pagination({ page, pageCount, label, prevLabel, nextLabel, pageLabel, hrefFor, onPageChange, locale = 'fa', siblings = 1, className }: PaginationProps) {
  if (pageCount <= 1) return null;
  const cur = Math.min(Math.max(1, page), pageCount);
  const item = (n: number, content: ReactNode, aria: string, extra?: { current?: boolean; disabled?: boolean; cls?: string }) => {
    const cls = cn('ui-page', extra?.current && 'is-current', extra?.disabled && 'is-disabled', extra?.cls);
    if (extra?.disabled)
      return (
        <span className={cls} role="button" aria-label={aria} aria-disabled="true">
          {content}
        </span>
      );
    if (hrefFor) return <a className={cls} href={hrefFor(n)} aria-label={aria} aria-current={extra?.current ? 'page' : undefined}>{content}</a>;
    return <button type="button" className={cls} aria-label={aria} aria-current={extra?.current ? 'page' : undefined} onClick={() => onPageChange?.(n)}>{content}</button>;
  };
  return (
    <nav className={cn('ui-pagination', className)} aria-label={label}>
      <ul>
        <li>{item(cur - 1, <Arrow dir="prev" />, prevLabel, { disabled: cur === 1, cls: 'ui-page-nav' })}</li>
        {getPageRange(cur, pageCount, siblings).map((t) => (
          <li key={t}>{typeof t === 'number' ? item(t, localizeDigits(t, locale), pageLabel(t), { current: t === cur }) : <span className="ui-ellipsis" aria-hidden="true">…</span>}</li>
        ))}
        <li>{item(cur + 1, <Arrow dir="next" />, nextLabel, { disabled: cur === pageCount, cls: 'ui-page-nav' })}</li>
      </ul>
    </nav>
  );
}

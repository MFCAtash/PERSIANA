import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface TimelineItem {
  id: string;
  /** shown big at the start of the row, e.g. "۱۹۷۹" */
  label: string;
  title: ReactNode;
  body?: ReactNode;
  /** small tag after the title (e.g. "تأییدنشده") */
  tag?: string;
}
export interface TimelineProps {
  items: TimelineItem[];
  /** accessible name of the list */
  label: string;
  headingLevel?: 3 | 4;
  className?: string;
}

/** Ordered list with a rail; RTL/LTR safe (logical properties only). No JS, no client state. */
export function Timeline({ items, label, headingLevel = 3, className }: TimelineProps) {
  const H = `h${headingLevel}` as 'h3' | 'h4';
  return (
    <ol className={cn('ui-timeline', className)} aria-label={label}>
      {items.map((it) => (
        <li key={it.id} className="ui-tl-item">
          <span className="ui-tl-label">{it.label}</span>
          <div className="ui-tl-body">
            <H className="ui-tl-title">{it.title}{it.tag ? <span className="ui-tl-tag">{it.tag}</span> : null}</H>
            {it.body ? <div className="ui-tl-text">{it.body}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

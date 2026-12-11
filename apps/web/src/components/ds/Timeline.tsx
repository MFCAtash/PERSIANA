import type { ReactNode } from 'react';

export interface TimelineItem {
  year: string;
  title: ReactNode;
  body?: ReactNode;
}

/** Timeline — interactive chronology with scroll-snap; RTL-safe. */
export function Timeline({ items, label }: { items: TimelineItem[]; label?: string }) {
  return (
    <ol className="ds-timeline" aria-label={label}>
      {items.map((item, i) => (
        <li key={item.year + i} className="ds-tl-item">
          <span className="ds-tl-year" dir="ltr">{item.year}</span>
          <span className="ds-tl-dot" aria-hidden="true" />
          <div className="ds-tl-card">
            <h4 className="ds-tl-title">{item.title}</h4>
            {item.body ? <p className="ds-tl-body">{item.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import { Shamsa } from '../signature/HaftEghlim';

/* ---------------------------------------------------------------------------
   Tazhib (تذهیب) — the editorial ornament layer.
   Text stays real text: ornaments are aria-hidden, verses keep lang="fa".
   ------------------------------------------------------------------------- */

export interface TazhibPullQuoteProps {
  quote: ReactNode;
  cite?: ReactNode;
  source?: ReactNode;
  /** Nastaliq is an accent only: opt in for poetry, never for body copy. */
  nastaliq?: boolean;
  className?: string;
  /** Adds data-sig for the page signature budget (one per page max). */
  counted?: boolean;
}

/** Illuminated pull quote: shamsa headpiece, gold frame, manuscript attribution. */
export function TazhibPullQuote({ quote, cite, source, nastaliq = false, className, counted = false }: TazhibPullQuoteProps) {
  return (
    <figure className={cn('he-tazhib', className)}>
      <span className="he-tazhib-corner he-tazhib-corner-tl" aria-hidden="true" />
      <span className="he-tazhib-corner he-tazhib-corner-tr" aria-hidden="true" />
      <span className="he-tazhib-corner he-tazhib-corner-bl" aria-hidden="true" />
      <span className="he-tazhib-corner he-tazhib-corner-br" aria-hidden="true" />
      <Shamsa className="he-tazhib-shamsa" size={56} counted={counted} />
      <blockquote className={cn('he-tazhib-quote', nastaliq && 'he-nastaliq')} lang={nastaliq ? 'fa' : undefined}>
        {quote}
      </blockquote>
      {cite || source ? (
        <figcaption className="he-tazhib-cite">
          {cite ? <span className="he-tazhib-author">{cite}</span> : null}
          {source ? <span className="he-tazhib-source">{source}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

export interface PoeticEpigraphProps {
  /** A verse (beyt) or two hemistiches; " / " separates the two lines. */
  verse: ReactNode;
  poet?: ReactNode;
  /** Optional translation — never set in nastaliq. */
  translation?: ReactNode;
  /** Small manuscript kicker above the verse, e.g. «شعر در حاشیه». */
  kicker?: ReactNode;
  /** Optional placement hint kept for API compatibility (the tazhib frame is centred). */
  side?: 'start' | 'end';
  className?: string;
}

/** «شعر در حاشیه» (T-01): illuminated manuscript-margin verse. Complementary, never the only copy. */
export function PoeticEpigraph({ verse, poet, translation, kicker, side = 'end', className }: PoeticEpigraphProps) {
  const lines = typeof verse === 'string' && verse.includes(' / ') ? verse.split(' / ') : null;
  return (
    <figure className={cn('he-epigraph', className)} data-side={side}>
      <span className="he-epigraph-corner he-epigraph-corner-tl" aria-hidden="true" />
      <span className="he-epigraph-corner he-epigraph-corner-tr" aria-hidden="true" />
      <span className="he-epigraph-corner he-epigraph-corner-bl" aria-hidden="true" />
      <span className="he-epigraph-corner he-epigraph-corner-br" aria-hidden="true" />
      {kicker ? <span className="he-epigraph-kicker">{kicker}</span> : null}
      <blockquote className="he-epigraph-verse" lang="fa">
        {lines ? lines.map((line) => <span key={line}>{line}</span>) : verse}
      </blockquote>
      {translation ? <p className="he-epigraph-translation">{translation}</p> : null}
      <span className="he-epigraph-orn" aria-hidden="true"><i /></span>
      {poet ? <figcaption className="he-epigraph-poet">{poet}</figcaption> : null}
    </figure>
  );
}

export interface MihrabFrameProps {
  children: ReactNode;
  caption?: ReactNode;
  className?: string;
  /** Accessible name when the frame carries a quote/source. */
  label?: string;
}

/** «محراب» — a niche frame for a summary, verse or source block. */
export function MihrabFrame({ children, caption, className, label }: MihrabFrameProps) {
  return (
    <figure className={cn('he-mihrab', className)} aria-label={label} role={label ? 'group' : undefined}>
      <span className="he-mihrab-line" aria-hidden="true" />
      <div className="he-mihrab-inner">{children}</div>
      {caption ? <figcaption className="he-mihrab-caption">{caption}</figcaption> : null}
    </figure>
  );
}

/** «آینه‌کاری» — a thin mirror-work divider between editorial sections. */
export function MirrorWorkDivider({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn('he-mirror', className)} role={label ? 'separator' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <span className="he-mirror-line" />
      <Shamsa className="he-mirror-mark" size={30} />
      <span className="he-mirror-line" />
    </div>
  );
}

export interface QanatTOCItem {
  id: string;
  label: ReactNode;
  level?: 2 | 3;
}

export interface QanatTOCProps {
  items: QanatTOCItem[];
  /** Accessible name of the navigation landmark. */
  label: string;
  activeId?: string;
  title?: ReactNode;
  className?: string;
}

/** «قنات» (T-02 companion): contents as an underground channel with shafts. Server-only, no JS. */
export function QanatTOC({ items, label, activeId, title, className }: QanatTOCProps) {
  return (
    <nav className={cn('he-qanat', className)} aria-label={label}>
      {title ? <p className="he-qanat-title">{title}</p> : null}
      <ol className="he-qanat-list">
        {items.map((item) => (
          <li key={item.id} className="he-qanat-item" data-level={item.level ?? 2}>
            <a href={`#${item.id}`} className="he-qanat-link" aria-current={activeId === item.id ? 'location' : undefined}>
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export interface MinaretItem {
  id: string;
  /** Big marker, e.g. «۱۹۷۹» or «هخامنشی». */
  label: string;
  title: ReactNode;
  body?: ReactNode;
  tag?: string;
}

export interface MinaretTimelineProps {
  items: MinaretItem[];
  label: string;
  headingLevel?: 3 | 4;
  className?: string;
}

/** «مناره» — a vertical timeline with a gallery rail, stair dots and a finial. */
export function MinaretTimeline({ items, label, headingLevel = 3, className }: MinaretTimelineProps) {
  const H = `h${headingLevel}` as 'h3' | 'h4';
  return (
    <ol className={cn('he-minaret', className)} aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className="he-minaret-item">
          <span className="he-minaret-node" aria-hidden="true" />
          <span className="he-minaret-label">{item.label}</span>
          <div className="he-minaret-body">
            <H className="he-minaret-title">
              {item.title}
              {item.tag ? <span className="he-minaret-tag">{item.tag}</span> : null}
            </H>
            {item.body ? <div className="he-minaret-text">{item.body}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

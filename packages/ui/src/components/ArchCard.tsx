import type { ElementType, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/arch-card.css';
import '../styles/parts/ui-card.css';

export interface ArchCardProps {
  title: ReactNode;
  /** Heading level for the title (default h3). */
  headingLevel?: 2 | 3 | 4;
  /** If set, the title becomes a link whose hit area covers the whole card (one tab stop). */
  href?: string;
  media?: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Link renderer, e.g. next-intl <Link>. Defaults to <a>. */
  linkAs?: ElementType;
  /** Media crop. The arch reads best at 4/5 or 3/4. */
  aspect?: '4/3' | '1/1' | '3/4';
}

/**
 * «طاق‌نما» — an arch-topped card. Additive alternative to Card (Card itself is untouched):
 * same API, same stretched-link behaviour, one extra glaze sweep on hover/focus.
 * The arch is pure CSS (border radii), so RTL/LTR and fluid widths both work.
 */
export function ArchCard({ title, headingLevel = 3, href, media, badge, meta, footer, children, className, linkAs, aspect = '3/4' }: ArchCardProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const A = (linkAs ?? 'a') as ElementType;
  return (
    <article className={cn('ui-card', 'he-archcard', href && 'ui-card-linked', className)} data-aspect={aspect}>
      {media ? (
        <div className="ui-card-media he-archcard-media">
          {media}
          {badge ? <span className="ui-card-badge">{badge}</span> : null}
          <span className="he-archcard-glaze" aria-hidden="true" />
        </div>
      ) : (
        <div className="he-archcard-crest" aria-hidden="true">
          {badge}
        </div>
      )}
      <div className="ui-card-body">
        <H className="ui-card-title">{href ? <A href={href} className="ui-card-link">{title}</A> : title}</H>
        {meta ? <p className="ui-card-meta">{meta}</p> : null}
        {children ? <div className="he-archcard-text">{children}</div> : null}
      </div>
      {footer ? <div className="ui-card-foot">{footer}</div> : null}
    </article>
  );
}

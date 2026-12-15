import type { ElementType, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/ui-card.css';

export interface CardProps {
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
}

/** Content card. Fluid width; stretched-link pattern keeps a single focus target. */
export function Card({ title, headingLevel = 3, href, media, badge, meta, footer, children, className, linkAs }: CardProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const A = (linkAs ?? 'a') as ElementType;
  return (
    <article className={cn('ui-card', href && 'ui-card-linked', className)}>
      {media ? <div className="ui-card-media">{media}{badge ? <span className="ui-card-badge">{badge}</span> : null}</div> : null}
      <div className="ui-card-body">
        <H className="ui-card-title">{href ? <A className="ui-card-link" href={href}>{title}</A> : title}</H>
        {meta ? <p className="ui-card-meta">{meta}</p> : null}
        {children}
      </div>
      {footer ? <div className="ui-card-foot">{footer}</div> : null}
    </article>
  );
}

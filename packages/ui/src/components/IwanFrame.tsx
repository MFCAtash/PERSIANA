import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import { Shamsa, KuficNumber, InscriptionBand } from '../signature/HaftEghlim';
import '../styles/parts/iwan-frame.css';

export interface IwanFrameProps {
  children: ReactNode;
  className?: string;
  id?: string;
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  headingLevel?: 2 | 3;
  actions?: ReactNode;
  /** Optional watermark ornament rendered behind the frame. */
  pattern?: ReactNode;
}

/**
 * «ایوان» — a section that reads as a portal: pointed-arch crown, double outline,
 * generous threshold padding. Purely presentational; children keep their own semantics.
 */
export function IwanFrame({ children, className, id, eyebrow, title, lead, headingLevel = 2, actions, pattern }: IwanFrameProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  const titleId = id ? `${id}-title` : undefined;
  return (
    <section className={cn('he-iwan', className)} id={id} aria-labelledby={titleId}>
      <span className="he-iwan-outline" aria-hidden="true" />
      {pattern ? <div className="he-iwan-pattern" aria-hidden="true">{pattern}</div> : null}
      <div className="he-iwan-inner">
        {eyebrow ? <p className="overline he-iwan-eyebrow">{eyebrow}</p> : null}
        {title ? <H className="he-iwan-title" id={titleId}>{title}</H> : null}
        {lead ? <p className="he-iwan-lead">{lead}</p> : null}
        {actions ? <div className="he-iwan-actions">{actions}</div> : null}
        <div className="he-iwan-body">{children}</div>
      </div>
    </section>
  );
}

export interface IwanHeroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  media?: ReactNode;
  /** Decorative motif for the empty/media panel (default: Shamsa). */
  ornament?: ReactNode;
  className?: string;
  id?: string;
  headingLevel?: 1 | 2;
}

/**
 * «دروازه» home hero: copy on one side, an arched media/anchor panel on the other.
 * The LCP image stays a normal <img>; no overlay animation is placed above it.
 */
export function IwanHero({ eyebrow, title, lead, actions, media, ornament, className, id = 'hero', headingLevel = 1 }: IwanHeroProps) {
  const H = `h${headingLevel}` as 'h1' | 'h2';
  const titleId = `${id}-title`;
  return (
    <header className={cn('he-hero', className)} aria-labelledby={titleId}>
      <div className="he-hero-copy">
        {eyebrow ? <p className="overline he-hero-eyebrow">{eyebrow}</p> : null}
        <H className="he-hero-title" id={titleId}>{title}</H>
        {lead ? <p className="he-hero-lead">{lead}</p> : null}
        {actions ? <div className="he-hero-actions">{actions}</div> : null}
      </div>
      <div className="he-hero-panel">
        <span className="he-hero-arch" aria-hidden="true" />
        {media ? <div className="he-hero-media">{media}</div> : <div className="he-hero-emblem" aria-hidden="true">{ornament ?? <Shamsa size="min(70%,320px)" />}</div>}
        <span className="he-hero-plinth" aria-hidden="true" />
      </div>
    </header>
  );
}

export interface SectionOpenerProps {
  title: ReactNode;
  eyebrow?: ReactNode;
  lead?: ReactNode;
  /** Optional sequence number rendered as bana'i-kufic geometry (T-02). */
  n?: number;
  headingLevel?: 2 | 3;
  id?: string;
  className?: string;
  /** Shamsa is a signature element; only the first opener per page should count. */
  counted?: boolean;
}

/** Section opener: Kufic number + shamsa + heading + inscription band. */
export function SectionOpener({ title, eyebrow, lead, n, headingLevel = 2, id, className, counted = false }: SectionOpenerProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  const titleId = id ? `${id}-title` : undefined;
  return (
    <header className={cn('he-opener', className)} id={id}>
      <div className="he-opener-mark" aria-hidden="true">
        <Shamsa size={56} counted={counted} />
        {typeof n === 'number' ? <KuficNumber n={n} size={40} /> : null}
      </div>
      <div className="he-opener-copy">
        {eyebrow ? <p className="overline he-opener-eyebrow">{eyebrow}</p> : null}
        <H className="he-opener-title" id={titleId}>{title}</H>
        {lead ? <p className="he-opener-lead">{lead}</p> : null}
      </div>
      <InscriptionBand className="he-opener-band" />
    </header>
  );
}

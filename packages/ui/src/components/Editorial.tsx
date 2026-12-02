import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface CiteProps extends Omit<ComponentPropsWithoutRef<'sup'>, 'children'> {
  /** 1-based position in the page's source list (frontmatter `sources`); links to `#src-<n>` */
  n: number;
  /** text shown inside the brackets (e.g. a localized digit); defaults to `n` */
  display?: string;
  /** accessible name of the link, e.g. "منبع ۱" */
  label?: string;
}

/** Inline citation marker: [1]. Pairs with `SourcesList`, whose items carry `id="src-<n>"`. A bad `n` throws, so it fails the build instead of shipping a dead link. */
export function Cite({ n, display, label, className, ...rest }: CiteProps) {
  if (!Number.isInteger(n) || n < 1) throw new Error(`Cite: "n" must be a positive integer (got ${String(n)})`);
  return (
    <sup className={cn('ui-cite', className)} {...rest}>
      <a href={`#src-${n}`} aria-label={label ?? `source ${n}`}>[{display ?? String(n)}]</a>
    </sup>
  );
}

export interface PullQuoteProps extends Omit<ComponentPropsWithoutRef<'figure'>, 'children'> {
  children: ReactNode;
  /** who or what the quote comes from (rendered in a figcaption) */
  cite?: ReactNode;
}

/** A quotation set apart from the prose. Use only for sourced text; attribution goes in `cite`. */
export function PullQuote({ children, cite, className, ...rest }: PullQuoteProps) {
  return (
    <figure className={cn('ui-pullquote', className)} {...rest}>
      <blockquote>{children}</blockquote>
      {cite ? <figcaption>{cite}</figcaption> : null}
    </figure>
  );
}

export interface AccordionItemProps extends Omit<ComponentPropsWithoutRef<'details'>, 'title'> {
  title: ReactNode;
  children: ReactNode;
}

/** One disclosure row. Native <details>: keyboard, screen-reader and no-JS behaviour come from the browser. Give several items the same `name` to make them exclusive. */
export function AccordionItem({ title, children, className, ...rest }: AccordionItemProps) {
  return (
    <details className={cn('ui-acc-item', className)} {...rest}>
      <summary className="ui-acc-sum">{title}</summary>
      <div className="ui-acc-panel">{children}</div>
    </details>
  );
}

/** Group of AccordionItem rows. */
export function Accordion({ className, ...rest }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('ui-acc', className)} {...rest} />;
}

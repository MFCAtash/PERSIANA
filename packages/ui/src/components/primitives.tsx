import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export type Theme = 'dark' | 'editorial';

/** Class string for links/buttons: <Link className={buttonClass({ variant: 'primary' })}>…</Link> */
export function buttonClass({ variant = 'primary', size = 'md' }: { variant?: 'primary' | 'secondary' | 'ghost'; size?: 'sm' | 'md' | 'lg' } = {}): string {
  return cn('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`);
}

export function Badge({ tone = 'accent', className, ...rest }: ComponentPropsWithoutRef<'span'> & { tone?: 'accent' | 'warning' }) {
  return <span className={cn('badge', `badge-${tone}`, className)} {...rest} />;
}

export function Overline({ className, ...rest }: ComponentPropsWithoutRef<'p'>) {
  return <p className={cn('overline', className)} {...rest} />;
}

export function Container({ className, prose, ...rest }: ComponentPropsWithoutRef<'div'> & { prose?: boolean }) {
  return <div className={cn('wrap', prose && 'prose', className)} {...rest} />;
}

export function Section({ className, ...rest }: ComponentPropsWithoutRef<'section'>) {
  return <section className={cn('sec', className)} {...rest} />;
}

export function Note({ className, ...rest }: ComponentPropsWithoutRef<'p'>) {
  return <p className={cn('note', className)} {...rest} />;
}

export type OrnamentName = 'dividers/divider-rosette.svg' | 'dividers/divider-rosette-center.svg' | 'dividers/divider-stepped.svg';
/** Decorative ornament, theme-coloured SVG from /ornaments (copied by sync-assets). Counts as a "signature" element (max 3 per page). */
export function Divider({ theme, name = 'dividers/divider-rosette.svg', center, className }: { theme: Theme; name?: OrnamentName; center?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={cn('div', center && 'c', className)} data-sig="divider" src={`/ornaments/${theme === 'dark' ? 'dark' : 'editorial'}/${name}`} alt="" width={560} height={24} />;
}

export function Frieze({ theme }: { theme: Theme }) {
  return <div className="frieze" data-sig="frieze" role="presentation" style={{ backgroundImage: `url('/ornaments/${theme === 'dark' ? 'dark' : 'editorial'}/friezes/frieze-stepped-tile.svg')` }} />;
}

export interface Crumb { label: string; href?: string }
export function Breadcrumb({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav className="crumbs" aria-label={label}>
      {items.map((c, i) => (
        <span key={`${c.label}-${i}`} style={{ display: 'contents' }}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.href ? <a href={c.href}>{c.label}</a> : <span aria-current="page">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export interface Fact { label: string; value: ReactNode }
export function FactsBox({ title, facts, footer }: { title: string; facts: Fact[]; footer?: ReactNode }) {
  return (
    <aside className="facts" aria-label={title}>
      <h2 className="t-h4" style={{ marginBlockEnd: 'var(--space-4)' }}>{title}</h2>
      <dl>
        {facts.map((f) => (
          <div key={f.label} style={{ display: 'contents' }}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      {footer ? <div className="cta">{footer}</div> : null}
    </aside>
  );
}

export interface TocItem { id: string; label: string }
export function Toc({ items, label }: { items: TocItem[]; label: string }) {
  if (items.length === 0) return null;
  return (
    <nav className="toc" aria-label={label}>
      {items.map((t) => (
        <a key={t.id} href={`#${t.id}`}>{t.label}</a>
      ))}
    </nav>
  );
}

/** Image slot with the arch crop used by cards; pass your own <img>/<Image> as children. */
export function ArchFrame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('photo', className)}>{children}</div>;
}

/** Toggle chip (filters). Always a real <button> with aria-pressed. */
export function Chip({ pressed = false, className, ...rest }: Omit<ComponentPropsWithoutRef<'button'>, 'aria-pressed'> & { pressed?: boolean }) {
  return <button type="button" className={cn('chip', className)} aria-pressed={pressed} {...rest} />;
}

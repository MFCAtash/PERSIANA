import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/identity.css';
import { starPath } from '../lib/geometry';

/* ------------------------------------------------------------------ WorkMark */
export interface WorkMarkProps {
  /** Work slug; decides the small motif in the centre of the star. */
  slug?: string;
  size?: number;
  label?: string;
  className?: string;
}

const centre = (slug?: string): ReactNode => {
  switch (slug) {
    case 'persepolis': return <path d="M24 44V26h4v18M30 44V22h4v22M36 44V26h4v18M22 44h20" strokeWidth="1.6" />;
    case 'naqsh-e-jahan': return <path d="M20 44V34a12 12 0 0 1 24 0v10M26 44V34a6 6 0 0 1 12 0v10" strokeWidth="1.6" />;
    case 'chogha-zanbil': return <path d="M18 46h28M22 46V38h20v8M26 38V30h12v8M30 30V24h4v6" strokeWidth="1.6" />;
    case 'pasargadae': return <path d="M32 32c-6-8-14-6-14 2 0 4 5 6 11 4M32 32c6-8 14-6 14 2 0 4-5 6-11 4" strokeWidth="1.6" />;
    case 'bisotun': return <path d="M18 40l8-10 6 6 6-12 8 16M18 46h28" strokeWidth="1.6" />;
    case 'takht-e-soleyman': return <path d="M32 20c6 8 10 12 6 18-2 3-10 3-12 0-4-6 2-10 6-18Z" strokeWidth="1.6" />;
    case 'armenian-monastic-ensembles': return <path d="M30 20v24M24 30h12M32 38h10" strokeWidth="1.8" />;
    case 'shushtar-hydraulic-system': return <path d="M18 34c4-5 8-5 12 0s8 5 12 0M18 42c4-5 8-5 12 0s8 5 12 0" strokeWidth="1.6" />;
    case 'persian-garden': return <path d="M32 20v24M20 32h24M24 24h6v6h-6zM34 34h6v6h-6z" strokeWidth="1.6" />;
    case 'hyrcanian-forests': return <path d="M32 46c-8-4-12-12-6-20 8 2 12 10 6 20Zm0 0c0-10 4-16 10-20 2 10-2 18-10 20Z" strokeWidth="1.6" />;
    default: return <path d={starPath(32, 32, 12, 8, 2, -90)} strokeWidth="1.4" />;
  }
};

/** The fixed PERSIANA emblem: an iwan arch + eight-point star with a work-specific aperture. */
export function WorkMark({ slug, size = 48, label, className }: WorkMarkProps) {
  return (
    <svg
      className={cn('he-workmark', className)}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
    >
      <path d="M12 58V28C12 17 21 7 32 7s20 10 20 21v30" strokeWidth="2" />
      <path d="M18 58V30C18 21 24 13 32 13s14 8 14 17v28" strokeWidth="1" opacity=".6" />
      <path d={starPath(32, 34, 19, 8, 2, -90)} strokeWidth="1.8" />
      <g opacity=".9">{centre(slug)}</g>
      <path d="M8 58h48" strokeWidth="2.4" />
    </svg>
  );
}

/* ---------------------------------------------------------------- HeaderFrieze */
/** Thin stepped frieze under the header on the home page only. Pure CSS, no SVG. */
export function HeaderFrieze({ className }: { className?: string }) {
  return <div className={cn('he-header-frieze', className)} aria-hidden="true" />;
}

/* ------------------------------------------------------------ DiamondBreadcrumb */
export interface BreadcrumbItem { label: ReactNode; href?: string }
export function DiamondBreadcrumb({ items, label, className }: { items: BreadcrumbItem[]; label: string; className?: string }) {
  return (
    <nav className={cn('he-dcrumb', className)} aria-label={label}>
      <ol>
        {items.map((item, i) => (
          <li key={i}>
            {i > 0 ? <span className="he-dcrumb-sep" aria-hidden="true" /> : null}
            {item.href ? <a href={item.href}>{item.label}</a> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------------ BottomNav */
export interface BottomNavItem { href: string; label: ReactNode; icon?: ReactNode; active?: boolean }
export function BottomNav({ items, label, className }: { items: BottomNavItem[]; label: string; className?: string }) {
  return (
    <nav className={cn('he-bottomnav', className)} aria-label={label}>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <a href={item.href} aria-current={item.active ? 'page' : undefined}>
              <span className="he-bottomnav-icon" aria-hidden="true">{item.icon ?? '◇'}</span>
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* --------------------------------------------------------------- WorksMegaMenu */
export interface MegaWork { slug: string; title: ReactNode; meta?: ReactNode; image?: ReactNode }
export interface WorksMegaMenuProps {
  works: MegaWork[];
  label: string;
  hrefFor?: (slug: string) => string;
  /** Optional map panel rendered next to the grid. */
  map?: ReactNode;
  className?: string;
}
export function WorksMegaMenu({ works, label, hrefFor = (slug) => `/works/${slug}`, map, className }: WorksMegaMenuProps) {
  return (
    <section className={cn('he-mega', className)} aria-label={label}>
      <ol className="he-mega-grid">
        {works.map((work) => (
          <li key={work.slug}>
            <a href={hrefFor(work.slug)} className="he-mega-card">
              <span className="he-mega-media">{work.image ?? <span className="he-mega-arch" aria-hidden="true" />}</span>
              <span className="he-mega-title">{work.title}</span>
              {work.meta ? <span className="he-mega-meta">{work.meta}</span> : null}
            </a>
          </li>
        ))}
      </ol>
      {map ? <div className="he-mega-map">{map}</div> : null}
    </section>
  );
}

/* ------------------------------------------------------------------ ArchFooter */
export interface FooterColumn { title: ReactNode; links: { href: string; label: ReactNode }[] }
export function ArchFooter({ columns, note, className }: { columns: FooterColumn[]; note?: ReactNode; className?: string }) {
  return (
    <footer className={cn('he-footer', className)}>
      <HeaderFrieze className="he-footer-frieze" />
      <div className="he-footer-inner">
        {columns.map((col) => (
          <section key={String(col.title)} className="he-footer-col">
            <h2>{col.title}</h2>
            <ul>{col.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
          </section>
        ))}
      </div>
      {note ? <p className="he-footer-note">{note}</p> : null}
    </footer>
  );
}

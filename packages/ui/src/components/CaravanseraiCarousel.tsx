'use client';
import { useRef, type ElementType, type ReactNode } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';
import { getDir } from '../hooks';

export interface CaravanItem {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  body?: ReactNode;
  href?: string;
}

export interface CaravanseraiCarouselProps {
  items: CaravanItem[];
  /** Accessible name of the carousel region. */
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** Link renderer, e.g. next-intl <Link>. Defaults to <a>. */
  linkAs?: ElementType;
  locale?: 'fa' | 'en';
  className?: string;
}

/**
 * «کاروانسرا» — a horizontal row of "rooms" (theme routes / collections).
 * Native scroll-snap does the work; the two buttons are an enhancement and the
 * track remains keyboard- and touch-scrollable without JS. Direction-aware.
 */
export function CaravanseraiCarousel({ items, label, prevLabel, nextLabel, linkAs, locale = 'fa', className }: CaravanseraiCarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const A = (linkAs ?? 'a') as ElementType;

  const scroll = (direction: 1 | -1) => {
    const el = track.current;
    if (!el || typeof el.scrollBy !== 'function') return;
    const rtl = getDir(el) === 'rtl';
    const step = Math.max(240, el.clientWidth * 0.8);
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * step * (rtl ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section className={cn('he-caravan', className)} aria-roledescription="carousel" aria-label={label}>
      <div className="he-caravan-head">
        <span className="he-caravan-count" aria-hidden="true">{localizeDigits(items.length, locale)}</span>
        <div className="he-caravan-nav">
          <button type="button" className="he-caravan-btn he-flip-prev" onClick={() => scroll(-1)} aria-label={prevLabel}>‹</button>
          <button type="button" className="he-caravan-btn he-flip-next" onClick={() => scroll(1)} aria-label={nextLabel}>›</button>
        </div>
      </div>
      <ul className="he-caravan-track" ref={track}>
        {items.map((item) => (
          <li key={item.id} className="he-caravan-card">
            {item.meta ? <p className="he-caravan-meta">{item.meta}</p> : null}
            <h3 className="he-caravan-title">
              {item.href ? <A href={item.href} className="he-caravan-link">{item.title}</A> : item.title}
            </h3>
            {item.body ? <div className="he-caravan-body">{item.body}</div> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

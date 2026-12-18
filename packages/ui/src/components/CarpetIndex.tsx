import type { ElementType, ReactNode } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';
import { safeHref } from '../lib/safeUrl';
import { Toranj } from '../signature/HaftEghlim';

export interface CarpetVisualSources {
  avif: string;
  webp: string;
  jpeg: string;
}

export interface CarpetItem {
  id: string;
  label: ReactNode;
  href: string;
  meta?: ReactNode;
  /**
   * Optional cover for the living-carpet variant. `sources` (AVIF/WebP/JPEG
   * srcsets) lets the browser pick a phone-sized rendition instead of the
   * full-size JPEG; `src` remains the fallback. `blur` is an optional data-URL
   * placeholder shown while the cover streams in.
   */
  visual?: {
    src: string;
    alt: string;
    sources?: CarpetVisualSources;
    width?: number;
    height?: number;
    sizes?: string;
    blur?: string;
  };
}

export interface CarpetIndexProps {
  items: CarpetItem[];
  /** Accessible name of the navigation landmark. */
  label: string;
  /** Link renderer, e.g. next-intl <Link>. Defaults to <a>. */
  linkAs?: ElementType;
  locale?: 'fa' | 'en';
  className?: string;
}

/**
 * «نقشهٔ قالی» — an index of works laid out around a carpet toranj (E-04).
 * Pure SVG + CSS grid: no canvas, no JS, no extra images, RTL/LTR safe.
 * The centre medallion is decorative; every work is a real, labelled link.
 */
export function CarpetIndex({ items, label, linkAs, locale = 'fa', className }: CarpetIndexProps) {
  const A = (linkAs ?? 'a') as ElementType;
  return (
    <nav className={cn('he-carpet', className)} aria-label={label}>
      <span className="he-carpet-pattern" aria-hidden="true" style={{ backgroundImage: "url('/ornaments/dark/patterns/rosette-field.svg')" }} />
      <div className="he-carpet-medallion" aria-hidden="true"><Toranj /></div>
      <ol className="he-carpet-list">
        {items.slice(0, 10).map((item, index) => (
          <li key={item.id} className="he-carpet-item" data-pos={index + 1}>
            <A href={safeHref(item.href)} className="he-carpet-link">
              {item.visual ? (
                <span className="he-carpet-visual" aria-hidden="true">
                  <picture>
                    {item.visual.sources?.avif ? <source type="image/avif" srcSet={item.visual.sources.avif} sizes={item.visual.sizes} /> : null}
                    {item.visual.sources?.webp ? <source type="image/webp" srcSet={item.visual.sources.webp} sizes={item.visual.sizes} /> : null}
                    <img
                      src={item.visual.src}
                      srcSet={item.visual.sources?.jpeg}
                      sizes={item.visual.sources ? item.visual.sizes : undefined}
                      alt={item.visual.alt}
                      width={item.visual.width}
                      height={item.visual.height}
                      loading="lazy"
                      decoding="async"
                      style={item.visual.blur ? { backgroundImage: `url(${item.visual.blur})`, backgroundSize: 'cover' } : undefined}
                    />
                  </picture>
                </span>
              ) : null}
              <span className="he-carpet-num" aria-hidden="true">{localizeDigits(index + 1, locale)}</span>
              <span className="he-carpet-label">{item.label}</span>
              {item.meta ? <span className="he-carpet-meta">{item.meta}</span> : null}
            </A>
          </li>
        ))}
      </ol>
    </nav>
  );
}

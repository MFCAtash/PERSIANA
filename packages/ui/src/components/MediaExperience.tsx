import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

/* ----------------------------------------------------------- MasonryGallery */
export interface MasonryItem {
  id: string;
  src: string;
  alt: string;
  width?: number;
  height?: number;
  srcSet?: string;
  sizes?: string;
  loading?: 'lazy' | 'eager';
  /** Optional `ResponsiveImage`/`<picture>` node; when set, the plain <img> is not rendered. */
  image?: ReactNode;
  caption?: ReactNode;
  credit?: ReactNode;
}

/** Image gallery with true aspect ratios, responsive sources, lazy loading and visible credit. */
export function MasonryGallery({ items, label, className }: { items: MasonryItem[]; label: string; className?: string }) {
  return (
    <div className={cn('he-masonry', className)} role="list" aria-label={label}>
      {items.map((item) => (
        <figure key={item.id} className="he-masonry-item" role="listitem">
          {item.image ? item.image : (
            <img
              src={item.src}
              srcSet={item.srcSet}
              sizes={item.sizes ?? '(min-width: 1024px) 25vw, 50vw'}
              alt={item.alt}
              width={item.width}
              height={item.height}
              loading={item.loading ?? 'lazy'}
              decoding="async"
            />
          )}
          {item.caption || item.credit ? (
            <figcaption>
              {item.caption ? <span className="he-masonry-caption">{item.caption}</span> : null}
              {item.credit ? <span className="he-masonry-credit">{item.credit}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- ArchSkeleton */
/** A loading placeholder shaped like an iwan, not a rectangle. Decorative only. */
export function ArchSkeleton({ className, lines = 2 }: { className?: string; lines?: number }) {
  return (
    <div className={cn('he-arch-skel', className)} aria-hidden="true">
      <span className="he-arch-skel-arch" />
      <span className="he-arch-skel-line" />
      {Array.from({ length: Math.max(0, lines - 1) }, (_, i) => <span key={i} className="he-arch-skel-line he-arch-skel-short" />)}
    </div>
  );
}

/* ---------------------------------------------------------------- ReadingTime */
/** Deterministic reading-time estimate; no network, no analytics. */
export function readingTime(text: string, wordsPerMinute = 200): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / Math.max(1, wordsPerMinute)));
}

export function ReadingTime({ text, labelFa = 'زمان مطالعه', labelEn = 'min read', locale = 'fa', className }: { text: string; labelFa?: string; labelEn?: string; locale?: 'fa' | 'en'; className?: string }) {
  const minutes = readingTime(text);
  return <span className={cn('he-readingtime', className)}>{minutes} {locale === 'fa' ? labelFa : labelEn}</span>;
}

import { pictureData } from '@/lib/media';
import { getManifestEntry } from '@/lib/media-manifest';
import type { MediaImage, Work } from '@/lib/content';

/**
 * AVIF → WebP → JPEG <picture> with intrinsic width/height (no layout shift) and a blurred placeholder.
 * `priority` = the LCP image: eager + fetchpriority high. Everything else is lazy + async-decoded.
 */
export function ResponsiveImage({ work, image, alt, sizes, priority = false, className }: { work: Work; image: MediaImage; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const p = pictureData(getManifestEntry(work.slug, image.file_name), `/media/${work.slug}`);
  return (
    <picture>
      <source type="image/avif" srcSet={p.avif} sizes={sizes} />
      <source type="image/webp" srcSet={p.webp} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={className}
        src={p.fallback}
        srcSet={p.jpeg}
        sizes={sizes}
        width={p.width}
        height={p.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        style={{ backgroundImage: `url(${p.blur})`, backgroundSize: 'cover' }}
      />
    </picture>
  );
}

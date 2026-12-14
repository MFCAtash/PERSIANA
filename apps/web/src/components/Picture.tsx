import type { CSSProperties } from 'react';
import type { ResponsiveSources } from '@/lib/media';

/**
 * The site's one responsive-image primitive: an AVIF → WebP → JPEG `<picture>`
 * with intrinsic `width`/`height` (so the box is reserved before load — no layout
 * shift) and an optional blurred placeholder behind the image while it streams in.
 *
 * When the build pipeline has not produced renditions for this file (fresh
 * checkout, unit tests, `dev` before `sync`) `sources` is `undefined` and it
 * degrades to a single `<img>` pointing at the committed original, so nothing
 * ever 404s. It is presentational and hook-free, so both server pages and client
 * components can import it directly.
 */
export function Picture({
  sources,
  src,
  width,
  height,
  alt,
  sizes,
  priority = false,
  className,
  style,
}: {
  sources?: ResponsiveSources;
  src: string;
  width?: number;
  height?: number;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const common = {
    className,
    width,
    height,
    loading: priority ? ('eager' as const) : ('lazy' as const),
    decoding: 'async' as const,
    fetchPriority: priority ? ('high' as const) : undefined,
  };
  if (!sources) {
    // eslint-disable-next-line @next/next/no-img-element -- deliberate: a static export has no optimizer; this one primitive replaces next/image
    return <img src={src} alt={alt} {...common} style={style} />;
  }
  return (
    <picture>
      <source type="image/avif" srcSet={sources.avif} sizes={sizes} />
      <source type="image/webp" srcSet={sources.webp} sizes={sizes} />
      <img
        src={src}
        alt={alt}
        srcSet={sources.jpeg}
        sizes={sizes}
        {...common}
        style={sources.blur ? { backgroundImage: `url(${sources.blur})`, backgroundSize: 'cover', ...style } : style}
      />
    </picture>
  );
}

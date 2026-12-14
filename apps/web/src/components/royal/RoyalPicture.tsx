import type { RoyalImage } from '@/lib/royal';
import { Picture } from '../Picture';

/**
 * Renders a royal image as an AVIF → WebP → JPEG `<picture>` when the build
 * pipeline has produced responsive renditions for it, otherwise as the single
 * committed original (see {@link Picture}). Intrinsic `width`/`height` come from
 * the archive metadata, so the box is reserved before the image loads, and the
 * blurred placeholder shows while it streams in.
 *
 * Presentational and hook-free, so it fits both server pages and the client
 * comparison/gallery components (it only reads plain strings off the image).
 */
export function RoyalPicture({
  image,
  alt,
  sizes,
  priority = false,
  className,
}: {
  image: RoyalImage;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Picture
      sources={image.responsive}
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt_fa || alt}
      sizes={sizes}
      priority={priority}
      className={className}
    />
  );
}

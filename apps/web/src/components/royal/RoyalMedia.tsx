import type { RoyalImage } from '@/lib/royal';
import { RoyalPicture } from './RoyalPicture';

/**
 * A royal portrait/cover with a designed monogram fallback. The fallback is
 * intentional: until the owner supplies a photograph, the card still reads as
 * part of the archive instead of showing a broken image. The monogram is the
 * same across kings and governments (tile texture, gold halo, luminous frame).
 */
export function RoyalMedia({
  image,
  name,
  monogram,
  className = '',
  sizes,
  priority = false,
  badge,
}: {
  image?: RoyalImage;
  name: string;
  monogram?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  badge?: string;
}) {
  const glyph = monogram?.trim() || ([...name.trim()][0] ?? '—');
  return (
    <div className={`royal-media ${className}`.trim()}>
      {image?.src ? (
        <RoyalPicture image={image} alt={name} sizes={sizes} priority={priority} />
      ) : (
        <span className="royal-monogram" aria-hidden="true">
          <span className="royal-monogram-halo" />
          <span className="royal-monogram-glyph">{glyph}</span>
          <span className="royal-monogram-ring" />
          <span className="royal-monogram-frame" />
          <span className="royal-monogram-star">✦</span>
        </span>
      )}
      {badge ? <span className="royal-media-badge">{badge}</span> : null}
    </div>
  );
}

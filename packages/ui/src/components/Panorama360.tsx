import { cn } from '@persiana/shared-utils';
import { VideoFacade } from './VideoFacade';

export interface Panorama360Props {
  /** Self-hosted equirectangular 2:1 image for panorama mode. */
  src?: string;
  /** Self-hosted 360 video for video360 mode. */
  videoSrc?: string;
  poster?: string;
  captionsSrc?: string;
  captionsLang?: string;
  alt: string;
  label?: string;
  /** Panorama image is not interactive; video360 uses VideoFacade + transcript. */
  mode?: 'panorama' | 'video360';
  credit?: string;
  creditMissing?: string;
  captionsMissing?: string;
  captionsLabel?: string;
  playLabel?: string;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Accessible panorama / 360 wrapper. No third-party CDN, no autoplay, no tracking.
 * `panorama` renders a self-hosted equirectangular image; `video360` renders a
 * self-hosted video through `VideoFacade` with captions + credit. It does not
 * claim a WebGL 360 viewer if no such viewer/assets are provided.
 */
export function Panorama360({
  src,
  videoSrc,
  poster,
  captionsSrc,
  captionsLang = 'fa',
  alt,
  label,
  mode = 'panorama',
  credit,
  creditMissing = 'منبع و مجوز تکمیل نشده است',
  captionsMissing = 'زیرنویس در دسترس نیست',
  captionsLabel = 'زیرنویس',
  playLabel = 'پخش',
  width = 1920,
  height = 960,
  className,
}: Panorama360Props) {
  if (mode === 'video360' && videoSrc) {
    return (
      <figure className={cn('he-panorama', className)}>
        <VideoFacade
          src={videoSrc}
          type="video/mp4"
          poster={poster ?? src ?? ''}
          width={width}
          height={height}
          title={label ?? alt}
          playLabel={playLabel}
          captionsSrc={captionsSrc}
          captionsLang={captionsLang}
          captionsLabel={captionsLabel}
          captionsMissing={captionsMissing}
          credit={credit}
          creditMissing={creditMissing}
        />
        <figcaption>{alt}</figcaption>
      </figure>
    );
  }

  if (!src) return null;
  return (
    <figure className={cn('he-panorama', className)} aria-label={label ?? alt}>
      {/* Self-hosted equirectangular panorama; no claim of interactive 360 without a viewer. */}
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
      <figcaption>{alt}{credit ? ` · ${credit}` : ''}</figcaption>
    </figure>
  );
}

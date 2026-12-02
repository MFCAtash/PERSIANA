import type { Locale } from '@persiana/shared-utils';

/**
 * The supplied antique map of Iran, shown at the bottom of every page above
 * the footer. Self-hosted at /maps/iran-vintage.jpg (no CDN, no upscaling).
 */
export function IranMapBanner({ locale }: { locale: Locale }) {
  return (
    <figure className="he-map-banner">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/maps/iran-vintage.jpg"
        alt={locale === 'fa' ? 'نقشهٔ تاریخی پادشاهی ایران با شهرها، رودها و بناهای میراثی' : 'Antique map of the Kingdom of Iran with cities, rivers and heritage landmarks'}
        loading="lazy"
        decoding="async"
        width={1080}
        height={1088}
      />
      <figcaption>{locale === 'fa' ? 'نقشهٔ ایران — میراث پارسی' : 'Map of Iran — Persian Heritage'}</figcaption>
    </figure>
  );
}

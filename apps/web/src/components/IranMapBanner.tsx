import type { Locale } from '@persiana/shared-utils';
import { Picture } from './Picture';
import { mapsResponsive } from '@/lib/responsive';

const MAP_SRC = '/maps/iran-vintage.jpg';

/**
 * The supplied antique map of Iran, shown at the bottom of every page above
 * the footer. Self-hosted (no CDN, no upscaling); served through the responsive
 * pipeline so the 691 px banner picks a ~720 px rendition instead of the 334 KB
 * full-size JPEG.
 */
export function IranMapBanner({ locale }: { locale: Locale }) {
  return (
    <figure className="he-map-banner">
      <Picture
        sources={mapsResponsive(MAP_SRC)}
        src={MAP_SRC}
        alt={locale === 'fa' ? 'نقشهٔ تاریخی پادشاهی ایران با شهرها، رودها و بناهای میراثی' : 'Antique map of the Kingdom of Iran with cities, rivers and heritage landmarks'}
        width={1080}
        height={1088}
        sizes="(min-width: 1024px) 691px, 92vw"
      />
      <figcaption>{locale === 'fa' ? 'نقشهٔ ایران — میراث پارسی' : 'Map of Iran — Persian Heritage'}</figcaption>
    </figure>
  );
}

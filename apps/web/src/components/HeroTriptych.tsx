import type { Locale } from '@persiana/shared-utils';
import { BrandMark } from './BrandMark';

/**
 * The homepage's three-image introduction: the Gate of All Nations at sunset,
 * the same gate under the stars, and the terrace panorama. It replaces the single
 * low-resolution hero photograph without touching the hero copy or its column.
 *
 * Plain <img> (not next/image) because the site is a static export with the image
 * optimizer disabled; width/height keep the layout stable. All three frames sit
 * above the fold, and the wide panorama wins LCP on desktop, so all three are
 * fetched eagerly (main + panorama at high priority) instead of lazily.
 */
const IMAGES = [
  {
    src: '/hero/gate-of-all-nations-sunset.jpg',
    width: 567,
    height: 790,
    alt: {
      fa: 'دروازهٔ ملل تخت جمشید در نور غروب',
      en: 'The Gate of All Nations at Persepolis in sunset light',
    },
  },
  {
    src: '/hero/gate-of-all-nations-night.jpg',
    width: 371,
    height: 539,
    alt: {
      fa: 'دروازهٔ ملل تخت جمشید در شب و زیر آسمان پرستاره',
      en: 'The Gate of All Nations at Persepolis at night under a starry sky',
    },
  },
  {
    src: '/hero/persepolis-terrace-panorama.jpg',
    width: 544,
    height: 367,
    alt: {
      fa: 'چشمانداز گستردهٔ تخت جمشید و نقش‌برجسته‌های آن',
      en: 'A wide view of the Persepolis terrace and its reliefs',
    },
  },
] as const;

export function HeroTriptych({ locale }: { locale: Locale }) {
  const [main, night, panorama] = IMAGES;
  return (
    <div
      className="he-hero-triptych"
      data-sig="hero-triptych"
      role="group"
      aria-label={locale === 'fa' ? 'نگارخانهٔ تخت جمشید' : 'Persepolis image gallery'}
    >
      <figure className="he-hero-frame he-hero-frame-main">
        <img
          src={main.src}
          alt={main.alt[locale]}
          width={main.width}
          height={main.height}
          fetchPriority="high"
          decoding="async"
        />
        <span className="he-hero-frame-glow" aria-hidden="true" />
      </figure>
      <figure className="he-hero-frame he-hero-frame-night">
        <img src={night.src} alt={night.alt[locale]} width={night.width} height={night.height} loading="eager" decoding="async" />
      </figure>
      <figure className="he-hero-frame he-hero-frame-panorama">
        <img src={panorama.src} alt={panorama.alt[locale]} width={panorama.width} height={panorama.height} loading="eager" fetchPriority="high" decoding="async" />
      </figure>
      <span className="he-hero-rosette" aria-hidden="true">
        <BrandMark />
      </span>
    </div>
  );
}

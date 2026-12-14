import type { Locale } from '@persiana/shared-utils';
import { heroResponsive } from '@/lib/responsive';
import { BrandMark } from './BrandMark';

/**
 * The homepage's three-image introduction: the Gate of All Nations at sunset,
 * the same gate under the stars, and the terrace panorama. It replaces the single
 * low-resolution hero photograph without touching the hero copy or its column.
 *
 * Plain <img> (not next/image) because the site is a static export with the image
 * optimizer disabled; width/height keep the layout stable. All three frames sit
 * above the fold, and the wide panorama wins LCP on desktop, so all three are
 * fetched eagerly (main + panorama at high priority) instead of lazily. When the
 * build pipeline has produced AVIF/WebP renditions they are served through a
 * <picture> with the original committed JPEG as the fallback.
 */
const IMAGES = [
  {
    src: '/hero/gate-of-all-nations-sunset.jpg',
    width: 567,
    height: 790,
    sizes: '(min-width: 1024px) 360px, 46vw',
    alt: {
      fa: 'دروازهٔ ملل تخت جمشید در نور غروب',
      en: 'The Gate of All Nations at Persepolis in sunset light',
    },
  },
  {
    src: '/hero/gate-of-all-nations-night.jpg',
    width: 371,
    height: 539,
    sizes: '(min-width: 1024px) 260px, 34vw',
    alt: {
      fa: 'دروازهٔ ملل تخت جمشید در شب و زیر آسمان پرستاره',
      en: 'The Gate of All Nations at Persepolis at night under a starry sky',
    },
  },
  {
    src: '/hero/persepolis-terrace-panorama.jpg',
    width: 544,
    height: 367,
    sizes: '(min-width: 1024px) 640px, 92vw',
    alt: {
      fa: 'چشم‌انداز گستردهٔ تخت جمشید و نقش‌برجسته‌های آن',
      en: 'A wide view of the Persepolis terrace and its reliefs',
    },
  },
] as const;

type HeroImage = (typeof IMAGES)[number];

/** Eager AVIF→WebP→JPEG frame; the committed JPEG stays the fallback and reserves the box. */
function HeroFrameImage({ image, locale, priority = false }: { image: HeroImage; locale: Locale; priority?: boolean }) {
  const r = heroResponsive(image.src);
  const common = {
    width: image.width,
    height: image.height,
    loading: 'eager' as const,
    decoding: 'async' as const,
    fetchPriority: priority ? ('high' as const) : undefined,
  };
  if (!r) {
    // eslint-disable-next-line @next/next/no-img-element -- deliberate: a static export has no optimizer; the committed JPEG is the fallback
    return <img src={image.src} alt={image.alt[locale]} {...common} />;
  }
  return (
    <picture>
      <source type="image/avif" srcSet={r.avif} sizes={image.sizes} />
      <source type="image/webp" srcSet={r.webp} sizes={image.sizes} />
      <img
        src={image.src}
        alt={image.alt[locale]}
        srcSet={r.jpeg}
        sizes={image.sizes}
        style={{ backgroundImage: `url(${r.blur})`, backgroundSize: 'cover' }}
        {...common}
      />
    </picture>
  );
}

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
        <HeroFrameImage image={main} locale={locale} priority />
        <span className="he-hero-frame-glow" aria-hidden="true" />
      </figure>
      <figure className="he-hero-frame he-hero-frame-night">
        <HeroFrameImage image={night} locale={locale} />
      </figure>
      <figure className="he-hero-frame he-hero-frame-panorama">
        <HeroFrameImage image={panorama} locale={locale} priority />
      </figure>
      <span className="he-hero-rosette" aria-hidden="true">
        <BrandMark />
      </span>
    </div>
  );
}

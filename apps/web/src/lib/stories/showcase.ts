import type { Bilingual } from './types';

/**
 * Curated image gallery for the Stories hero showcase.
 *
 * Every path points at an existing rendition produced by the heritage image
 * pipeline in /public/media/<site>. The component emits <picture> sources for
 * AVIF, WebP and JPEG, so the browser downloads only the size it needs.
 *
 * This module is data-only and backend-agnostic: a future CMS can replace
 * SHOWCASE_CANDIDATES without touching HeroShowcase.
 */

export type ShowcaseCategory =
  | 'persepolis'
  | 'pasargadae'
  | 'naqsh-e-jahan'
  | 'bisotun'
  | 'takht-e-soleyman'
  | 'shushtar'
  | 'persian-garden'
  | 'chogha-zanbil'
  | 'hyrcanian-forests';

/** Editorial grouping shown as a small chip above each frame title. */
export type ShowcaseChapter = 'stone' | 'tile' | 'water' | 'night' | 'forest';

export interface ShowcaseImage {
  id: string;
  category: ShowcaseCategory;
  chapter: ShowcaseChapter;
  /** Largest JPEG rendition; also the <img> fallback. */
  src: string;
  /** Small JPEG used by the thumbnail strip and the gallery picker. */
  thumb: string;
  avifSet: string;
  webpSet: string;
  jpegSet: string;
  width: number;
  height: number;
  title: Bilingual;
  alt: Bilingual;
  description: Bilingual;
  /** CSS object-position for deliberate crops; defaults to centre. */
  objectPosition?: string;
}

interface ImageInput {
  id: string;
  category: ShowcaseCategory;
  /** Optional override; otherwise derived from the category and night frames. */
  chapter?: ShowcaseChapter;
  /** Public path without the -<width>.<ext> suffix. */
  base: string;
  width: number;
  height: number;
  widths: number[];
  title: Bilingual;
  alt: Bilingual;
  description: Bilingual;
  objectPosition?: string;
}

const url = (base: string, width: number, ext: 'avif' | 'webp' | 'jpg') => `${base}-${width}.${ext}`;

const srcSet = (base: string, widths: number[], ext: 'avif' | 'webp' | 'jpg') =>
  widths.map((width) => `${url(base, width, ext)} ${width}w`).join(', ');

const CHAPTER_BY_CATEGORY: Record<ShowcaseCategory, ShowcaseChapter> = {
  persepolis: 'stone',
  pasargadae: 'stone',
  'naqsh-e-jahan': 'tile',
  bisotun: 'stone',
  'takht-e-soleyman': 'stone',
  shushtar: 'water',
  'persian-garden': 'water',
  'chogha-zanbil': 'stone',
  'hyrcanian-forests': 'forest',
};

/** Night frames get their own chapter regardless of the site they belong to. */
const NIGHT_FRAME_IDS = new Set(['persepolis-night', 'pasargadae-night']);

function chapterFor(input: ImageInput): ShowcaseChapter {
  if (input.chapter) return input.chapter;
  if (NIGHT_FRAME_IDS.has(input.id)) return 'night';
  return CHAPTER_BY_CATEGORY[input.category];
}

function image(input: ImageInput): ShowcaseImage {
  const widest = input.widths[input.widths.length - 1] ?? input.width;
  return {
    id: input.id,
    category: input.category,
    chapter: chapterFor(input),
    src: url(input.base, widest, 'jpg'),
    thumb: url(input.base, input.widths[0] ?? input.width, 'jpg'),
    avifSet: srcSet(input.base, input.widths, 'avif'),
    webpSet: srcSet(input.base, input.widths, 'webp'),
    jpegSet: srcSet(input.base, input.widths, 'jpg'),
    width: input.width,
    height: input.height,
    title: input.title,
    alt: input.alt,
    description: input.description,
    objectPosition: input.objectPosition,
  };
}

/**
 * Nineteen candidate frames across the nine heritage sites. These are the
 * images the visitor can pick from in /stories/showcase.
 */
export const SHOWCASE_CANDIDATES: ShowcaseImage[] = [
  image({
    id: 'persepolis-sky',
    category: 'persepolis',
    base: '/media/persepolis/persepolis-11-dramatic-sky-hero',
    width: 2000,
    height: 1327,
    widths: [480, 960, 1600, 2000],
    title: { fa: 'تخت جمشید زیر آسمان', en: 'Persepolis Under the Sky' },
    alt: {
      fa: 'ستون‌های تخت جمشید در برابر آسمانی با ابرهای Dramatic',
      en: 'The columns of Persepolis against a dramatic cloudy sky',
    },
    description: {
      fa: 'ستون‌های برافراشتهٔ تخت جمشید در برابر آسمانی که سنگ را سنگین‌تر نشان می‌دهد.',
      en: 'The standing columns of Persepolis against a sky that makes the stone feel heavier.',
    },
  }),
  image({
    id: 'persepolis-night',
    category: 'persepolis',
    base: '/media/persepolis/persepolis-10-night-panorama-doorways',
    width: 1920,
    height: 1080,
    widths: [480, 960, 1600, 1920],
    title: { fa: 'شب در تخت جمشید', en: 'Persepolis at Night' },
    alt: {
      fa: 'نمای شبانهٔ درگاه‌های سنگی تخت جمشید',
      en: 'A night view of the stone doorways of Persepolis',
    },
    description: {
      fa: 'درگاه‌های سنگی در نور کم؛ سکوت شبانهٔ محوطه‌ای که هزاران سال ایستاده است.',
      en: 'Stone doorways in low light: the night silence of a site that has stood for millennia.',
    },
  }),
  image({
    id: 'persepolis-sunset',
    category: 'persepolis',
    base: '/media/persepolis/persepolis-12-sunset-colonnade',
    width: 2000,
    height: 1349,
    widths: [480, 960, 1600, 2000],
    title: { fa: 'ستون‌های غروب', en: 'Columns at Sunset' },
    alt: {
      fa: 'ردیف ستون‌های تخت جمشید در نور غروب',
      en: 'A row of Persepolis columns in sunset light',
    },
    description: {
      fa: 'ردیف ستون‌ها در نور نارنجی غروب؛ همان قابی که سنگ را به آسمان پیوند می‌دهد.',
      en: 'A colonnade in orange dusk light: the frame that joins stone to sky.',
    },
  }),
  image({
    id: 'persepolis-guards',
    category: 'persepolis',
    base: '/media/persepolis/persepolis-06-reliefs-guards-and-winged-disc',
    width: 2212,
    height: 1659,
    widths: [480, 960, 1600, 2212],
    title: { fa: 'نگهبانان و نشان بالدار', en: 'Guards and the Winged Disc' },
    alt: {
      fa: 'نقش‌برجستهٔ نگهبانان و نشان بالدار در تخت جمشید',
      en: 'Relief of guards and the winged disc at Persepolis',
    },
    description: {
      fa: 'نقش‌برجستهٔ نگهبانان و نشان بالدار؛ نزدیک‌ترین قاب به حجاران هخامنشی.',
      en: 'The guards and the winged disc: the closest frame to Achaemenid stone-carvers.',
    },
  }),
  image({
    id: 'persepolis-rostam',
    category: 'persepolis',
    base: '/media/persepolis/persepolis__context__04-naqsh-e-rostam',
    width: 1080,
    height: 1072,
    widths: [480, 960],
    title: { fa: 'نقش رستم', en: 'Naqsh-e Rostam' },
    alt: {
      fa: 'آرامگاه‌های صخر‌ه‌ای شاهان هخامنشی در دل کوه نقش رستم',
      en: 'The rock-cut tombs of Achaemenid kings carved into the Naqsh-e Rostam cliff',
    },
    description: {
      fa: 'آرامگاه‌های صخره‌ای شاهان هخامنشی؛ تاریخ در دل کوه کنده شده است.',
      en: 'The rock-cut tombs of Achaemenid kings: history carved into the cliff itself.',
    },
    objectPosition: 'center 45%',
  }),
  image({
    id: 'naqsh-square',
    category: 'naqsh-e-jahan',
    base: '/media/naqsh-e-jahan/naqsh-e-jahan__hero__01',
    width: 1400,
    height: 800,
    widths: [480, 960, 1400],
    title: { fa: 'میدان نقش جهان', en: 'Naqsh-e Jahan Square' },
    alt: {
      fa: 'نمای باز میدان نقش جهان و کاشی‌های آبی اصفهان',
      en: 'An open view of Naqsh-e Jahan Square and its blue Isfahan tiles',
    },
    description: {
      fa: 'قاب باز میدان و کاشی‌های آبی؛ اصفهان در اندازهٔ یک میدان.',
      en: 'The open square and its blue tiles: Isfahan measured as a single plaza.',
    },
  }),
  image({
    id: 'naqsh-square-portrait',
    category: 'naqsh-e-jahan',
    base: '/media/naqsh-e-jahan/naqsh-e-jahan__hero__02-square',
    width: 1600,
    height: 2000,
    widths: [480, 960, 1600],
    title: { fa: 'میدان در قاب ایستاده', en: 'The Square in a Vertical Frame' },
    alt: {
      fa: 'نمای عمودی از میدان نقش جهان و ایوان‌های دو طرف',
      en: 'A vertical view of Naqsh-e Jahan Square and its facing portals',
    },
    description: {
      fa: 'نگاهی ایستاده به میدان؛ ایوان‌ها و آسمان در یک قاب بلند.',
      en: 'A standing view of the square: portals and sky in one tall frame.',
    },
  }),
  image({
    id: 'naqsh-glass',
    category: 'naqsh-e-jahan',
    base: '/media/naqsh-e-jahan/naqsh-e-jahan__interior__01-lotfollah-glass',
    width: 1080,
    height: 1526,
    widths: [480, 960],
    title: { fa: 'نور در شیشه', en: 'Light Through Glass' },
    alt: {
      fa: 'نور رنگی شیشه‌های مسجد شیخ لطف‌الله بر کاشی و سنگ',
      en: 'Coloured light from the Sheikh Lotfollah windows on tile and stone',
    },
    description: {
      fa: 'نور رنگی شیشه‌ها بر کاشی و سنگ؛ معماری ایرانی به‌اندازهٔ یک پرتو.',
      en: 'Coloured window light on tile and stone: Iranian architecture reduced to a ray.',
    },
    objectPosition: 'center 42%',
  }),
  image({
    id: 'naqsh-dome-gold',
    category: 'naqsh-e-jahan',
    base: '/media/naqsh-e-jahan/naqsh-e-jahan__interior__03-lotfollah-dome-gold',
    width: 1080,
    height: 1615,
    widths: [480, 960],
    title: { fa: 'گنبد طلایی', en: 'The Golden Dome' },
    alt: {
      fa: 'گنبد و کاشی‌کاری طلایی و لاجوردی مسجد شیخ لطف‌الله از درون',
      en: 'The gold and lapis dome interior of the Sheikh Lotfollah Mosque',
    },
    description: {
      fa: 'کاشی طلایی و لاجوردی گنبد از درون؛ هندسه‌ای که به آسمان می‌رسد.',
      en: 'Gold and lapis tilework inside the dome: geometry that reaches for the sky.',
    },
    objectPosition: 'center 35%',
  }),
  image({
    id: 'pasargadae-cyrus',
    category: 'pasargadae',
    base: '/media/pasargadae/pasargadae__detail__04-cyrus-golden',
    width: 1080,
    height: 828,
    widths: [480, 960],
    title: { fa: 'آرامگاه کوروش در نور طلایی', en: 'The Tomb of Cyrus in Golden Light' },
    alt: {
      fa: 'آرامگاه کوروش در دشت پاسارگاد با نور گرم',
      en: 'The tomb of Cyrus on the Pasargadae plain in warm light',
    },
    description: {
      fa: 'آرامگاه کوروش در دشت پاسارگاد؛ سنگ سفید و نور گرم دشت.',
      en: 'The tomb of Cyrus on the Pasargadae plain: white stone and warm field light.',
    },
  }),
  image({
    id: 'pasargadae-night',
    category: 'pasargadae',
    base: '/media/pasargadae/pasargadae__hero__03-cyrus-milky-way',
    width: 1080,
    height: 1364,
    widths: [480, 960],
    title: { fa: 'کوروش زیر آسمان شب', en: 'Cyrus Beneath the Night Sky' },
    alt: {
      fa: 'آرامگاه کوروش در شب و رد کهکشان بر فراز دشت',
      en: 'The tomb of Cyrus at night with the Milky Way above the plain',
    },
    description: {
      fa: 'آرامگاه در شب و رد کهکشان بر فراز دشت؛ تنها سنگ و آسمان.',
      en: 'The tomb at night with the Milky Way overhead: just stone and sky.',
    },
    objectPosition: 'center 38%',
  }),
  image({
    id: 'pasargadae-sunset',
    category: 'pasargadae',
    base: '/media/pasargadae/pasargadae__detail__05-cyrus-sunset',
    width: 1080,
    height: 730,
    widths: [480, 960],
    title: { fa: 'غروب پاسارگاد', en: 'Sunset at Pasargadae' },
    alt: {
      fa: 'آرامگاه کوروش در پاسارگاد زیر آسمان سرخ غروب',
      en: 'The tomb of Cyrus at Pasargadae beneath a red sunset sky',
    },
    description: {
      fa: 'آرامگاه کوروش زیر آسمان سرخ؛ سنگ سفید و آتش غروب.',
      en: 'The tomb of Cyrus under a red sky: white stone and a burning sunset.',
    },
  }),
  image({
    id: 'bisotun-relief',
    category: 'bisotun',
    base: '/media/bisotun/bisotun__detail__01',
    width: 950,
    height: 767,
    widths: [480, 950],
    title: { fa: 'سنگ‌نگارهٔ بیستون', en: 'The Bisotun Relief' },
    alt: {
      fa: 'جزئیات کتیبه و سنگ‌نگارهٔ بیستون',
      en: 'Details of the Bisotun inscription and relief',
    },
    description: {
      fa: 'جزئیات سنگ و کتیبه؛ جایی که صخره به سند تبدیل می‌شود.',
      en: 'Stone and inscription in close-up: where a cliff becomes a document.',
    },
  }),
  image({
    id: 'bisotun-darius',
    category: 'bisotun',
    base: '/media/bisotun/bisotun__hero__02-relief-darius',
    width: 1400,
    height: 1758,
    widths: [480, 960, 1400],
    title: { fa: 'داریوش بر صخره', en: 'Darius on the Cliff' },
    alt: {
      fa: 'نقش‌برجستهٔ داریوش و همراهانش بر صخرهٔ بیستون',
      en: 'The relief of Darius and his companions on the Bisotun cliff',
    },
    description: {
      fa: 'داریوش و همراهانش بر صخره؛ روایتی که از سنگ بالا رفته است.',
      en: 'Darius and his companions on the cliff: a narrative carved upward.',
    },
    objectPosition: 'center 30%',
  }),
  image({
    id: 'takht-soleyman',
    category: 'takht-e-soleyman',
    base: '/media/takht-e-soleyman/takht-e-soleyman__detail__02',
    width: 1000,
    height: 707,
    widths: [480, 960],
    title: { fa: 'تخت سلیمان', en: 'Takht-e Soleyman' },
    alt: {
      fa: 'دیوارها و آبگیر آتشگاه تخت سلیمان',
      en: 'The walls and water basin of the Takht-e Soleyman fire temple',
    },
    description: {
      fa: 'دیوارها و آبگیر آتشگاه؛ آتش و آب در یک محوطه.',
      en: 'The walls and water basin of the fire temple: fire and water in one site.',
    },
  }),
  image({
    id: 'shushtar-sunset',
    category: 'shushtar',
    base: '/media/shushtar-hydraulic-system/shushtar-hydraulic-system__hero-secondary__01-sunset',
    width: 1600,
    height: 1207,
    widths: [480, 960, 1600],
    title: { fa: 'آب در غروب شوشتر', en: 'Water at Dusk in Shushtar' },
    alt: {
      fa: 'جریان آب و سازهٔ آبی شوشتر در نور غروب',
      en: 'The water flow and hydraulic structures of Shushtar in dusk light',
    },
    description: {
      fa: 'جریان آب و سازهٔ سنگی در غروب؛ مهندسی آب به‌اندازهٔ یک منظره.',
      en: 'Water and stone structures at dusk: hydraulic engineering as landscape.',
    },
  }),
  image({
    id: 'persian-garden',
    category: 'persian-garden',
    base: '/media/persian-garden/persian-garden__hero__01',
    width: 1024,
    height: 682,
    widths: [480, 960],
    title: { fa: 'باغ ایرانی', en: 'The Persian Garden' },
    alt: {
      fa: 'کوشک و آب و گیاه در باغ ایرانی',
      en: 'A pavilion, water and planting in a Persian garden',
    },
    description: {
      fa: 'کوشک، آب و گیاه در یک قاب آرام؛ باغ به‌عنوان архитектура.',
      en: 'Pavilion, water and planting in one calm frame: the garden as architecture.',
    },
  }),
  image({
    id: 'chogha-zanbil',
    category: 'chogha-zanbil',
    base: '/media/chogha-zanbil/chogha-zanbil__hero__03-aerial',
    width: 1080,
    height: 808,
    widths: [480, 960],
    title: { fa: 'چغازنبیل از بالا', en: 'Chogha Zanbil from Above' },
    alt: {
      fa: 'زیگورات چغازنبیل و دشت خوزستان از نمای بالا',
      en: 'The Chogha Zanbil ziggurat and the Khuzestan plain from above',
    },
    description: {
      fa: 'زیگورات و دشت پیرامون از نمای بالا؛ لایه‌های خشتی تاریخ.',
      en: 'The ziggurat and its plain from above: history in mud-brick layers.',
    },
  }),
  image({
    id: 'hyrcanian-mist',
    category: 'hyrcanian-forests',
    base: '/media/hyrcanian-forests/hyrcanian-forests__hero__02-misty-valley',
    width: 1600,
    height: 855,
    widths: [480, 960, 1600],
    title: { fa: 'مه جنگل هیرکانی', en: 'Mist in the Hyrcanian Forest' },
    alt: {
      fa: 'مه صبحگاهی بر دره‌های جنگل هیرکانی',
      en: 'Morning mist over the valleys of the Hyrcanian forest',
    },
    description: {
      fa: 'مه صبحگاهی بر دره‌ها؛ جنگلی که قدمتش به پیش از تاریخ می‌رسد.',
      en: 'Morning mist over the valleys: a forest older than history.',
    },
  }),
];

/**
 * The fourteen frames chosen for the Stories hero. The order is an editorial
 * arc: day, square, gold, rock, gilded interior, water, garden, glass, sunset,
 * tombs, columns, night, cosmos, mist. It alternates sites so two frames of the
 * same site rarely sit back to back.
 */
export const HERO_SHOWCASE_DEFAULT_IDS = [
  'persepolis-sky',
  'naqsh-square',
  'pasargadae-cyrus',
  'bisotun-darius',
  'naqsh-dome-gold',
  'shushtar-sunset',
  'persian-garden',
  'naqsh-glass',
  'pasargadae-sunset',
  'persepolis-rostam',
  'persepolis-sunset',
  'persepolis-night',
  'pasargadae-night',
  'hyrcanian-mist',
] as const;

const BY_ID = new Map(SHOWCASE_CANDIDATES.map((item) => [item.id, item]));

/** Resolve ids in the requested order, dropping unknown or duplicate ids. */
export function resolveShowcaseImages(ids: readonly string[]): ShowcaseImage[] {
  const seen = new Set<string>();
  const out: ShowcaseImage[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const found = BY_ID.get(id);
    if (found) {
      seen.add(id);
      out.push(found);
    }
  }
  return out;
}

export const HERO_SHOWCASE_IMAGES = resolveShowcaseImages(HERO_SHOWCASE_DEFAULT_IDS);

export const HERO_SHOWCASE_DEFAULTS = {
  intervalMs: 5000,
  fadeMs: 1000,
  transition: 'kenburns' as const,
  caption: 'overlay' as const,
  thumbnails: true,
  tier: 'high' as const,
  skin: 'auto' as const,
};

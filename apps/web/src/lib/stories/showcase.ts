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
  | 'hyrcanian-forests'
  | 'hormuz';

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
  hormuz: 'water',
};

/** Night frames get their own chapter regardless of the site they belong to. */
const NIGHT_FRAME_IDS = new Set(['persepolis-night']);

function chapterFor(input: ImageInput): ShowcaseChapter {
  if (input.chapter) return input.chapter;
  if (NIGHT_FRAME_IDS.has(input.id)) return 'night';
  return CHAPTER_BY_CATEGORY[input.category];
}

function image(input: ImageInput): ShowcaseImage {
  const widest = input.widths[input.widths.length - 1] ?? input.width;
  // The rail/sidebar draws a thumb at 80–120 px (≈240–320 device px at DPR 2–3), so
  // it must not use the 480 px first srcset step: thirty candidates at 480 JPEG
  // weighed 1.5 MB. The editorial frames ship a dedicated 320 px thumb; heritage
  // frames use the pipeline's 240 px step.
  const thumb = input.base.startsWith('/media/showcase/')
    ? `${input.base}-thumb.jpg`
    : url(input.base, Math.min(240, input.width), 'jpg');
  return {
    id: input.id,
    category: input.category,
    chapter: chapterFor(input),
    src: url(input.base, widest, 'jpg'),
    thumb,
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
 * Thirty candidate frames across ten heritage sites. These are the
 * images the visitor can pick from in /stories/showcase.
 */
export const SHOWCASE_CANDIDATES: ShowcaseImage[] = [
  image({
    id: 'persepolis-sky',
    category: 'persepolis',
    base: '/media/persepolis/persepolis-11-dramatic-sky-hero',
    width: 2000,
    height: 1327,
    widths: [480, 960, 1080, 1280, 1600, 2000],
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
    widths: [480, 960, 1080, 1280, 1600, 1920],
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
    widths: [480, 960, 1080, 1280, 1600, 2000],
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
    widths: [480, 960, 1080, 1280, 1600, 2212],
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
    widths: [480, 960, 1080, 1280, 1400],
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
    widths: [480, 960, 1080, 1280, 1600],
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
    widths: [480, 960, 1080, 1280, 1600],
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
    widths: [480, 960, 1080, 1280, 1600],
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
  image({
    id: 'persepolis-gate-sky',
    category: 'persepolis',
    base: '/media/showcase/persepolis-gate-sky',
    width: 1080,
    height: 710,
    widths: [480, 720, 960, 1080],
    chapter: 'stone',
    title: { fa: 'دروازهٔ ملل زیر آسمان', en: 'Gate of All Nations Under the Sky' },
    alt: {
      fa: 'ستون‌ها و دروازهٔ سنگی تخت جمشید در برابر آسمان آبی و ابرهای سفید',
      en: 'The stone gate and columns of Persepolis beneath a blue sky and white clouds',
    },
    description: {
      fa: 'ستون‌های برافراشته و دروازهٔ سنگی؛ ورودی باشکوهی که هنوز آسمان را قاب می‌گیرد.',
      en: 'Standing columns and a stone gate: a monumental entrance that still frames the sky.',
    },
  }),
  image({
    id: 'naqsh-dusk-reflection',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/naqsh-dusk-reflection',
    width: 1080,
    height: 492,
    widths: [480, 720, 960, 1080],
    chapter: 'water',
    title: { fa: 'غروب آینه‌ای میدان', en: 'The Square in Mirror Dusk' },
    alt: {
      fa: 'میدان نقش جهان در غروب بنفش با انعکاس ایوان‌ها و گنبد در آب',
      en: 'Naqsh-e Jahan Square at violet dusk, its portals and dome reflected in the water',
    },
    description: {
      fa: 'غروب بنفش و انعکاس ایوان‌ها در آب؛ میدان به آینه بدل می‌شود.',
      en: 'A violet dusk and the portals mirrored in water: the square becomes a mirror.',
    },
  }),
  image({
    id: 'lotfollah-gold-dome',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/lotfollah-gold-dome',
    width: 1080,
    height: 728,
    widths: [480, 720, 960, 1080],
    chapter: 'tile',
    title: { fa: 'گنبد طلایی', en: 'The Golden Dome' },
    alt: {
      fa: 'نمای درونی گنبد طلایی و کاشی‌کاری لاجوردی مسجد شیخ لطف‌الله',
      en: 'The gold interior and lapis tilework of the Sheikh Lotfollah Mosque dome',
    },
    description: {
      fa: 'طلای کاشی و لاجورد درون گنبد؛ نور از پنجره‌ها به هندسه می‌رسد.',
      en: 'Gold tile and lapis inside the dome: light from the windows meets geometry.',
    },
  }),
  image({
    id: 'stained-glass-carpet',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/stained-glass-carpet',
    width: 1080,
    height: 814,
    widths: [480, 720, 960, 1080],
    chapter: 'tile',
    title: { fa: 'نور رنگی و فرش', en: 'Stained Light and Carpet' },
    alt: {
      fa: 'نور رنگی پنجره‌های شیشه‌رنگی بر فرش و ستون‌های سنگی اصفهان',
      en: 'Coloured light from stained-glass windows across the carpet and stone columns of Isfahan',
    },
    description: {
      fa: 'نور رنگی پنجره‌ها بر فرش و سنگ؛ کف زمین به تابلوی رنگ بدل می‌شود.',
      en: 'Coloured window light on carpet and stone: the floor becomes a painting of colour.',
    },
  }),
  image({
    id: 'naqsh-day-panorama',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/naqsh-day-panorama',
    width: 1080,
    height: 678,
    widths: [480, 720, 960, 1080],
    chapter: 'tile',
    title: { fa: 'میدان در روشنایی روز', en: 'The Square in Daylight' },
    alt: {
      fa: 'نمای باز میدان نقش جهان با حوض، باغچه‌ها و ایوان‌ها در روز',
      en: 'An open day view of Naqsh-e Jahan Square with its pool, gardens and portals',
    },
    description: {
      fa: 'حوض، چمن و ایوان‌ها در روشنایی روز؛ میدان در کامل‌ترین قاب.',
      en: 'Pool, lawn and portals in daylight: the square in its fullest frame.',
    },
  }),
  image({
    id: 'lotfollah-blue-dome',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/lotfollah-blue-dome',
    width: 1080,
    height: 721,
    widths: [480, 720, 960, 1080],
    chapter: 'tile',
    title: { fa: 'گنبد لاجوردی', en: 'The Lapis Dome' },
    alt: {
      fa: 'نمای درونی گنبد لاجوردی مسجد شیخ لطف‌الله با کاشی‌های آبی و طلایی',
      en: 'The lapis interior of the Sheikh Lotfollah dome with blue and gold tiles',
    },
    description: {
      fa: 'آبی لاجورد و طلایی؛ گنبد از درون آسمانی کوچک می‌سازد.',
      en: 'Lapis blue and gold: the dome makes a small sky of its interior.',
    },
  }),
  image({
    id: 'lotfollah-warm-dome',
    category: 'naqsh-e-jahan',
    base: '/media/showcase/lotfollah-warm-dome',
    width: 1080,
    height: 712,
    widths: [480, 720, 960, 1080],
    chapter: 'tile',
    title: { fa: 'گنبد در نور گرم', en: 'The Dome in Warm Light' },
    alt: {
      fa: 'گنبد مسجد شیخ لطف‌الله در نور گرم با کاشی‌های طلایی و آبی',
      en: 'The Sheikh Lotfollah dome in warm light with gold and blue tiles',
    },
    description: {
      fa: 'نور گرم بر کاشی‌های گنبد؛ هندسه‌ای که آرام می‌درخشد.',
      en: 'Warm light on the dome’s tiles: a geometry that glows quietly.',
    },
  }),
  image({
    id: 'naqsh-rostam-sunset',
    category: 'persepolis',
    base: '/media/showcase/naqsh-rostam-sunset',
    width: 1080,
    height: 721,
    widths: [480, 720, 960, 1080],
    chapter: 'stone',
    title: { fa: 'نقش رستم در غروب', en: 'Naqsh-e Rostam at Dusk' },
    alt: {
      fa: 'آرامگاه‌های صخره‌ای شاهان هخامنشی در نقش رستم زیر نور غروب',
      en: 'The rock-cut Achaemenid tombs of Naqsh-e Rostam in dusk light',
    },
    description: {
      fa: 'آرامگاه‌های صخره‌ای در غروب؛ تاریخ در دل کوه کنده شده است.',
      en: 'Rock-cut tombs at dusk: history carved into the mountain.',
    },
  }),
  image({
    id: 'hormuz-red-beach-aerial',
    category: 'hormuz',
    base: '/media/showcase/hormuz-red-beach-aerial',
    width: 1080,
    height: 1174,
    widths: [480, 720, 960, 1080],
    chapter: 'water',
    title: { fa: 'ساحل سرخ هرمز از بالا', en: 'Hormuz Red Beach from Above' },
    alt: {
      fa: 'نمای هوایی ساحل سرخ جزیرهٔ هرمز و آب فیروزه‌ای خلیج فارس',
      en: 'An aerial view of Hormuz’s red beach and the turquoise water of the Persian Gulf',
    },
    description: {
      fa: 'خاک سرخ و آب فیروزه‌ای؛ جزیره‌ای که رنگش باورنکردنی است.',
      en: 'Red earth and turquoise water: an island whose colour seems unreal.',
    },
  }),
  image({
    id: 'hormuz-red-cliff',
    category: 'hormuz',
    base: '/media/showcase/hormuz-red-cliff',
    width: 1080,
    height: 1348,
    widths: [480, 720, 960, 1080],
    chapter: 'water',
    title: { fa: 'صخرهٔ سرخ هرمز', en: 'The Red Cliff of Hormuz' },
    alt: {
      fa: 'صخره و ساحل سرخ جزیرهٔ هرمز در کنار آب آبی خلیج فارس',
      en: 'The red cliff and shore of Hormuz beside the blue water of the Persian Gulf',
    },
    description: {
      fa: 'صخره‌های سرخ در کنار آب؛ مرز خشکی و دریا در هرمز.',
      en: 'Red cliffs beside the water: the edge of land and sea at Hormuz.',
    },
  }),
  image({
    id: 'hyrcanian-autumn-clouds',
    category: 'hyrcanian-forests',
    base: '/media/showcase/hyrcanian-autumn-clouds',
    width: 1080,
    height: 622,
    widths: [480, 720, 960, 1080],
    chapter: 'forest',
    title: { fa: 'ابر و پاییز هیرکانی', en: 'Clouds and Autumn in Hyrcania' },
    alt: {
      fa: 'ابرها بر فراز کوه‌های جنگل هیرکانی و درختان پاییزی',
      en: 'Clouds over the mountains of the Hyrcanian forest and autumn trees',
    },
    description: {
      fa: 'ابرها بر فراز جنگل و رنگ پاییز؛ هیرکانی در یک قاب.',
      en: 'Clouds above the forest and the colour of autumn: Hyrcania in one frame.',
    },
  }),
  image({
    id: 'hyrcanian-cloud-village',
    category: 'hyrcanian-forests',
    base: '/media/showcase/hyrcanian-cloud-village',
    width: 1080,
    height: 1081,
    widths: [480, 720, 960, 1080],
    chapter: 'forest',
    title: { fa: 'روستا بالای ابرها', en: 'Village Above the Clouds' },
    alt: {
      fa: 'روستایی بر دامنهٔ سبز کوه‌های هیرکانی بالای دریای ابر',
      en: 'A village on a green Hyrcanian mountainside above a sea of clouds',
    },
    description: {
      fa: 'روستا بر فراز دریای ابر؛ زندگی در بلندای جنگل.',
      en: 'A village above a sea of cloud: life at the height of the forest.',
    },
  }),
  // Three added frames; ids named after the matched artwork.
  // NOTE: no image input; matching recovers subject + project alt, but exact
  // wording/visual + any alt-vs-file_name conflicts need human review.
  image({
    id: 'persian-garden-fin-pavilion',
    category: 'persian-garden',
    base: '/media/showcase/persian-garden-fin-pavilion',
    width: 1080,
    height: 724,
    widths: [480, 720, 960, 1080],
    chapter: 'water',
    title: { fa: 'باغ ایرانی؛ پاویلیون فین', en: 'Persian Garden; Fin Pavilion' },
    alt: {
      fa: 'باغ ایرانی با پاویلیون فین؛ متن دقیق برای دسترسی‌پذیری نیازمند بازبینی است',
      en: 'Persian garden with a fin pavilion; precise accessibility text needs review',
    },
    description: {
      fa: 'پاویلیون فین در باغ ایرانی؛ توضیح دقیق نیازمند تأیید است.',
      en: 'Fin pavilion in a Persian garden; precise description needs confirmation.',
    },
  }),
  image({
    id: 'persian-garden-miniature-garden',
    category: 'persian-garden',
    base: '/media/showcase/persian-garden-miniature-garden',
    width: 1080,
    height: 1356,
    widths: [480, 720, 960, 1080],
    chapter: 'water',
    title: { fa: 'باغ مینیاتور', en: 'Miniature Garden' },
    alt: {
      fa: 'باغ مینیاتور ایرانی؛ متن دقیق برای دسترسی‌پذیری نیازمند بازبینی است',
      en: 'Persian miniature garden; precise accessibility text needs review',
    },
    description: {
      fa: 'باغ مینیاتور؛ توضیح دقیق نیازمند تأیید است.',
      en: 'Miniature garden; precise description needs confirmation.',
    },
  }),
];

/**
 * The twenty-five frames chosen for the Stories hero. The order is an
 * editorial arc: stone, square, tile and dome, the gilded interior, water and
 * garden, the red coast of Hormuz, night and cosmos, then the Hyrcanian forest.
 * It alternates sites so two frames of the same site rarely sit back to back.
 */
export const HERO_SHOWCASE_DEFAULT_IDS = [
  'persepolis-gate-sky',
  'persepolis-sky',
  'persepolis-sunset',
  'persepolis-rostam',
  'naqsh-rostam-sunset',
  'naqsh-dusk-reflection',
  'naqsh-square',
  'lotfollah-gold-dome',
  'naqsh-day-panorama',
  'lotfollah-blue-dome',
  'lotfollah-warm-dome',
  'stained-glass-carpet',
  'naqsh-glass',
  'naqsh-dome-gold',
  'pasargadae-sunset',
  'shushtar-sunset',
  'persian-garden',
  'hormuz-red-beach-aerial',
  'hormuz-red-cliff',
  'persepolis-night',
  'hyrcanian-mist',
  'hyrcanian-autumn-clouds',
  'hyrcanian-cloud-village',
  'persian-garden-fin-pavilion',
  'persian-garden-miniature-garden',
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
  intervalMs: 3000,
  fadeMs: 1000,
  transition: 'kenburns' as const,
  caption: 'overlay' as const,
  thumbnails: true,
  tier: 'high' as const,
  skin: 'auto' as const,
};

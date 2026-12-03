import type { Story, StorySeries } from './types';

/**
 * File-based catalogue for the Stories platform.
 *
 * Every entry points at a real file in /public/media/stories (the original clips
 * supplied for this project). Posters and timeline sprites are generated from the
 * videos themselves, so a preview can never show a frame that is not in the film.
 *
 * This module is intentionally backend-agnostic: `getStories()` is the only read
 * path used by the UI, so a future CMS/API can replace the array without touching
 * a component. See docs/stories/README.md for the content contract.
 */

const creator = { fa: 'استودیو پرشیانا', en: 'PERSIANA Studio' } as const;

export const STORY_SERIES: StorySeries[] = [
  {
    id: 'pars-bastan',
    slug: 'pars-bastan',
    title: { fa: 'پارس باستان', en: 'Ancient Pars' },
    description: {
      fa: 'از دروازهٔ ملل تا آرامگاه کوروش؛ چهار نگاه کوتاه به سنگ، خط و شاهکارهای هخامنشی.',
      en: 'From the Gate of All Nations to the tomb of Cyrus: four short looks at Achaemenid stone, script and space.',
    },
    poster: '/media/stories/posters/persepolis-lamassu.jpg',
    order: 1,
    tags: ['persepolis', 'pasargadae', 'achaemenid'],
  },
  {
    id: 'khat-va-sang',
    slug: 'khat-va-sang',
    title: { fa: 'خط و سنگ', en: 'Script & Stone' },
    description: {
      fa: 'دو نگاه نزدیک به کتیبه و نقش‌برجستهٔ بیستون؛ جایی که سنگ سخن می‌گوید.',
      en: 'Two close readings of the Bisotun inscription and relief, where stone learns to speak.',
    },
    poster: '/media/stories/posters/bisotun-relief.jpg',
    order: 2,
    tags: ['bisotun', 'cuneiform', 'relief'],
  },
  {
    id: 'ab-va-bagh',
    slug: 'ab-va-bagh',
    title: { fa: 'آب و باغ', en: 'Water & Garden' },
    description: {
      fa: 'آب در سازهٔ شوشتر و کوشکی در باغ ایرانی؛ زندگی در دل خشکی.',
      en: 'Water at Shushtar and a pavilion in a Persian garden: life engineered into a dry land.',
    },
    poster: '/media/stories/posters/persian-garden-pavilion.jpg',
    order: 3,
    tags: ['shushtar', 'persian-garden', 'water'],
  },
  {
    id: 'meydan',
    slug: 'meydan',
    title: { fa: 'شهر و میدان', en: 'City & Square' },
    description: {
      fa: 'نقش جهان در غروب و گنبدی رو به آسمان؛ دو قاب از قلب اصفهان.',
      en: 'Naqsh-e Jahan at dusk and a dome open to the sky: two frames from the heart of Isfahan.',
    },
    poster: '/media/stories/posters/naqsh-e-jahan-imam-mosque.jpg',
    order: 4,
    tags: ['isfahan', 'naqsh-e-jahan', 'architecture'],
  },
  {
    id: 'jangal-e-hirkani',
    slug: 'jangal-e-hirkani',
    title: { fa: 'جنگل هیرکانی', en: 'Hyrcanian Forest' },
    description: {
      fa: 'مه، تابلو و مسیر؛ دو قدم آرام در جنگل‌های شمال ایران.',
      en: 'Mist, a sign and a path: two quiet steps through the forests of northern Iran.',
    },
    poster: '/media/stories/posters/hyrcanian-forest-path.jpg',
    order: 5,
    tags: ['hyrcanian', 'forest', 'nature'],
  },
  {
    id: 'takht-e-soleyman',
    slug: 'takht-e-soleyman',
    title: { fa: 'تخت سلیمان', en: 'Takht-e Soleyman' },
    description: {
      fa: 'چشم‌انداز تپه و روایت راهنما از یکی از بزرگ‌ترین محوطه‌های تاریخی ایران.',
      en: 'The hill landscape and a local guide’s account of one of Iran’s great archaeological sites.',
    },
    poster: '/media/stories/posters/takht-e-soleyman-aerial.jpg',
    order: 6,
    tags: ['takht-e-soleyman', 'landscape', 'guide'],
  },
  {
    id: 'posht-e-sahne',
    slug: 'posht-e-sahne',
    title: { fa: 'پشت صحنه', en: 'Behind the Scenes' },
    description: {
      fa: 'تولید روایت‌ها؛ از دوربین تا میز تدوین. مجموعه‌ای که با انتشار روایت‌های تازه گسترش می‌یابد.',
      en: 'How the stories are made, from camera to edit desk. A collection that grows with each release.',
    },
    poster: '/media/stories/posters/behind-the-scenes-editing.jpg',
    order: 7,
    tags: ['studio', 'editing', 'production'],
  },
];

const STORIES_RAW: Story[] = [
  {
    id: 'st-01',
    slug: 'persepolis-lamassu',
    title: { fa: 'لماسوی پارسه', en: 'The Lamassu of Persepolis' },
    description: {
      fa: 'جزئیاتی از سنگ‌نگاره‌های تخت جمشید: نگهبانان سنگی و سرستون‌های دروازهٔ ملل، در نور روز.',
      en: 'Details from Persepolis: the stone guardians and column capitals of the Gate of All Nations in daylight.',
    },
    poster: '/media/stories/posters/persepolis-lamassu.jpg',
    sprite: '/media/stories/sprites/persepolis-lamassu.jpg',
    src: '/media/stories/videos/persepolis-lamassu.mp4',
    duration: 31.02,
    publishedAt: '2026-12-02',
    featured: true,
    order: 1,
    seriesId: 'pars-bastan',
    episodeNumber: 1,
    heritageSlug: 'persepolis',
    tags: ['persepolis', 'stone', 'relief', 'achaemenid'],
    creator,
    location: { fa: 'تخت جمشید، فارس', en: 'Persepolis, Fars' },
  },
  {
    id: 'st-02',
    slug: 'persepolis-relief',
    title: { fa: 'نقش‌برجسته‌های آپادانا', en: 'Reliefs of the Apadana' },
    description: {
      fa: 'حرکت نور بر نقش‌برجسته‌های پلکان آپادانا؛ نمایی نزدیک از حجاران و صف‌های نمایندگان.',
      en: 'Light moving across the Apadana stairway reliefs: a close view of masons and delegations.',
    },
    poster: '/media/stories/posters/persepolis-relief.jpg',
    sprite: '/media/stories/sprites/persepolis-relief.jpg',
    src: '/media/stories/videos/persepolis-relief.mp4',
    duration: 25.17,
    publishedAt: '2026-11-30',
    order: 2,
    seriesId: 'pars-bastan',
    episodeNumber: 2,
    heritageSlug: 'persepolis',
    tags: ['persepolis', 'stone', 'relief', 'achaemenid'],
    creator,
    location: { fa: 'تخت جمشید، فارس', en: 'Persepolis, Fars' },
  },
  {
    id: 'st-03',
    slug: 'persepolis-inscription',
    title: { fa: 'خط میخی پارسه', en: 'Cuneiform at Persepolis' },
    description: {
      fa: 'نگاهی نزدیک به کتیبه‌های میخی و بافت سنگ در تخت جمشید.',
      en: 'A close look at the cuneiform inscriptions and stone surface at Persepolis.',
    },
    poster: '/media/stories/posters/persepolis-inscription.jpg',
    sprite: '/media/stories/sprites/persepolis-inscription.jpg',
    src: '/media/stories/videos/persepolis-inscription.mp4',
    duration: 26.72,
    publishedAt: '2026-11-28',
    order: 3,
    seriesId: 'pars-bastan',
    episodeNumber: 3,
    heritageSlug: 'persepolis',
    tags: ['persepolis', 'inscription', 'cuneiform', 'stone'],
    creator,
    location: { fa: 'تخت جمشید، فارس', en: 'Persepolis, Fars' },
  },
  {
    id: 'st-04',
    slug: 'pasargadae-cyrus-tomb',
    title: { fa: 'آرامگاه کوروش', en: 'The Tomb of Cyrus' },
    description: {
      fa: 'آرامگاه کوروش در دشت پاسارگاد، در نور صبح و میان کوه‌های پارس.',
      en: 'The tomb of Cyrus on the Pasargadae plain, in morning light and framed by the mountains of Pars.',
    },
    poster: '/media/stories/posters/pasargadae-cyrus-tomb.jpg',
    sprite: '/media/stories/sprites/pasargadae-cyrus-tomb.jpg',
    src: '/media/stories/videos/pasargadae-cyrus-tomb.mp4',
    duration: 29.6,
    publishedAt: '2026-11-27',
    order: 4,
    seriesId: 'pars-bastan',
    episodeNumber: 4,
    heritageSlug: 'pasargadae',
    tags: ['pasargadae', 'achaemenid', 'tomb', 'stone'],
    creator,
    location: { fa: 'پاسارگاد، فارس', en: 'Pasargadae, Fars' },
  },
  {
    id: 'st-05',
    slug: 'shushtar-water',
    title: { fa: 'آبشارهای شوشتر', en: 'The Waters of Shushtar' },
    description: {
      fa: 'آب در سازهٔ تاریخی شوشتر؛ پیوند مهندسی آب و زندگی شهری در خوزستان.',
      en: 'Water in the historic hydraulic system of Shushtar: engineering and urban life in Khuzestan.',
    },
    poster: '/media/stories/posters/shushtar-water.jpg',
    sprite: '/media/stories/sprites/shushtar-water.jpg',
    src: '/media/stories/videos/shushtar-water.mp4',
    duration: 14.72,
    publishedAt: '2026-12-01',
    order: 5,
    seriesId: 'ab-va-bagh',
    episodeNumber: 1,
    heritageSlug: 'shushtar-hydraulic-system',
    tags: ['shushtar', 'water', 'engineering', 'khuzestan'],
    creator,
    location: { fa: 'شوشتر، خوزستان', en: 'Shushtar, Khuzestan' },
  },
  {
    id: 'st-06',
    slug: 'naqsh-e-jahan-imam-mosque',
    title: { fa: 'میدان نقش جهان در غروب', en: 'Naqsh-e Jahan at Dusk' },
    description: {
      fa: 'قوس‌ها و کاشی‌کاری میدان نقش جهان در نور غروب؛ قابی از اصفهان.',
      en: 'Arches and tilework of Naqsh-e Jahan Square at dusk: a frame from Isfahan.',
    },
    poster: '/media/stories/posters/naqsh-e-jahan-imam-mosque.jpg',
    sprite: '/media/stories/sprites/naqsh-e-jahan-imam-mosque.jpg',
    src: '/media/stories/videos/naqsh-e-jahan-imam-mosque.mp4',
    duration: 24.49,
    publishedAt: '2026-11-29',
    featured: true,
    order: 6,
    seriesId: 'meydan',
    episodeNumber: 1,
    heritageSlug: 'naqsh-e-jahan',
    tags: ['isfahan', 'naqsh-e-jahan', 'architecture', 'dome'],
    creator,
    location: { fa: 'اصفهان', en: 'Isfahan' },
  },
  {
    id: 'st-07',
    slug: 'naqsh-e-jahan-dome',
    title: { fa: 'گنبد و آسمان', en: 'Dome & Sky' },
    description: {
      fa: 'نمایی از گنبد و ایوان‌های میدان نقش جهان، رو به آسمان آبی اصفهان.',
      en: 'A view of the dome and portals of Naqsh-e Jahan Square against the blue sky of Isfahan.',
    },
    poster: '/media/stories/posters/naqsh-e-jahan-dome.jpg',
    sprite: '/media/stories/sprites/naqsh-e-jahan-dome.jpg',
    src: '/media/stories/videos/naqsh-e-jahan-dome.mp4',
    duration: 28.6,
    publishedAt: '2026-11-26',
    order: 7,
    seriesId: 'meydan',
    episodeNumber: 2,
    heritageSlug: 'naqsh-e-jahan',
    tags: ['isfahan', 'naqsh-e-jahan', 'architecture', 'dome'],
    creator,
    location: { fa: 'اصفهان', en: 'Isfahan' },
  },
  {
    id: 'st-08',
    slug: 'hyrcanian-forest-sign',
    title: { fa: 'جنگل هیرکانی؛ تابلو', en: 'Hyrcanian Forest: The Sign' },
    description: {
      fa: 'تابلوی جنگل هیرکانی در مه؛ آغاز یک قدم‌زدن در جنگل‌های شمال ایران.',
      en: 'The Hyrcanian forest sign in the mist: the start of a walk in northern Iran.',
    },
    poster: '/media/stories/posters/hyrcanian-forest-sign.jpg',
    sprite: '/media/stories/sprites/hyrcanian-forest-sign.jpg',
    src: '/media/stories/videos/hyrcanian-forest-sign.mp4',
    duration: 23.32,
    publishedAt: '2026-11-25',
    order: 8,
    seriesId: 'jangal-e-hirkani',
    episodeNumber: 1,
    heritageSlug: 'hyrcanian-forests',
    tags: ['hyrcanian', 'forest', 'nature', 'mazandaran'],
    creator,
    location: { fa: 'جنگل‌های هیرکانی', en: 'Hyrcanian Forests' },
  },
  {
    id: 'st-09',
    slug: 'hyrcanian-forest-path',
    title: { fa: 'مسیر جنگل', en: 'The Forest Path' },
    description: {
      fa: 'یک دقیقه سکوت در مسیر جنگل‌های هیرکانی؛ خزه، مه و سایه.',
      en: 'A minute of quiet on a Hyrcanian forest path: moss, mist and shade.',
    },
    poster: '/media/stories/posters/hyrcanian-forest-path.jpg',
    sprite: '/media/stories/sprites/hyrcanian-forest-path.jpg',
    src: '/media/stories/videos/hyrcanian-forest-path.mp4',
    duration: 81.45,
    publishedAt: '2026-11-24',
    featured: true,
    order: 9,
    seriesId: 'jangal-e-hirkani',
    episodeNumber: 2,
    heritageSlug: 'hyrcanian-forests',
    tags: ['hyrcanian', 'forest', 'nature', 'mazandaran'],
    creator,
    location: { fa: 'جنگل‌های هیرکانی', en: 'Hyrcanian Forests' },
  },
  {
    id: 'st-10',
    slug: 'bisotun-inscription',
    title: { fa: 'کتیبهٔ بیستون', en: 'The Bisotun Inscription' },
    description: {
      fa: 'بافت سنگ و نشانه‌های میخی کتیبهٔ بیستون؛ نمایی نزدیک از یکی از مهم‌ترین اسناد جهان باستان.',
      en: 'Stone texture and cuneiform signs at Bisotun: a close view of a key document of the ancient world.',
    },
    poster: '/media/stories/posters/bisotun-inscription.jpg',
    sprite: '/media/stories/sprites/bisotun-inscription.jpg',
    src: '/media/stories/videos/bisotun-inscription.mp4',
    duration: 28.7,
    publishedAt: '2026-11-23',
    order: 10,
    seriesId: 'khat-va-sang',
    episodeNumber: 1,
    heritageSlug: 'bisotun',
    tags: ['bisotun', 'inscription', 'cuneiform', 'kermanshah'],
    creator,
    location: { fa: 'بیستون، کرمانشاه', en: 'Bisotun, Kermanshah' },
  },
  {
    id: 'st-11',
    slug: 'bisotun-relief',
    title: { fa: 'نقش‌برجستهٔ بیستون', en: 'The Bisotun Relief' },
    description: {
      fa: 'جزئیات نقش‌برجسته و پیکره‌های بیستون، در سایهٔ صخره.',
      en: 'Details of the Bisotun relief and its figures in the shadow of the cliff.',
    },
    poster: '/media/stories/posters/bisotun-relief.jpg',
    sprite: '/media/stories/sprites/bisotun-relief.jpg',
    src: '/media/stories/videos/bisotun-relief.mp4',
    duration: 10.13,
    publishedAt: '2026-11-22',
    order: 11,
    seriesId: 'khat-va-sang',
    episodeNumber: 2,
    heritageSlug: 'bisotun',
    tags: ['bisotun', 'relief', 'stone', 'kermanshah'],
    creator,
    location: { fa: 'بیستون، کرمانشاه', en: 'Bisotun, Kermanshah' },
  },
  {
    id: 'st-12',
    slug: 'takht-e-soleyman-aerial',
    title: { fa: 'تخت سلیمان از بالا', en: 'Takht-e Soleyman from Above' },
    description: {
      fa: 'چشم‌انداز تپه و دشت پیرامون تخت سلیمان؛ زمینی که تاریخ در آن لایه‌لایه شده است.',
      en: 'The hill and surrounding plains of Takht-e Soleyman: a land layered with history.',
    },
    poster: '/media/stories/posters/takht-e-soleyman-aerial.jpg',
    sprite: '/media/stories/sprites/takht-e-soleyman-aerial.jpg',
    src: '/media/stories/videos/takht-e-soleyman-aerial.mp4',
    duration: 21.78,
    publishedAt: '2026-11-21',
    order: 12,
    seriesId: 'takht-e-soleyman',
    episodeNumber: 1,
    heritageSlug: 'takht-e-soleyman',
    tags: ['takht-e-soleyman', 'landscape', 'west-azerbaijan', 'sasanian'],
    creator,
    location: { fa: 'تخت سلیمان، آذربایجان غربی', en: 'Takht-e Soleyman, West Azerbaijan' },
  },
  {
    id: 'st-13',
    slug: 'takht-e-soleyman-guide',
    title: { fa: 'روایت راهنما', en: 'The Guide’s Account' },
    description: {
      fa: 'راهنمای محلی از تخت سلیمان می‌گوید؛ روایتی شفاهی در دل محوطهٔ تاریخی.',
      en: 'A local guide speaks about Takht-e Soleyman: an oral account inside the archaeological site.',
    },
    poster: '/media/stories/posters/takht-e-soleyman-guide.jpg',
    sprite: '/media/stories/sprites/takht-e-soleyman-guide.jpg',
    src: '/media/stories/videos/takht-e-soleyman-guide.mp4',
    duration: 43.16,
    publishedAt: '2026-11-20',
    order: 13,
    seriesId: 'takht-e-soleyman',
    episodeNumber: 2,
    heritageSlug: 'takht-e-soleyman',
    tags: ['takht-e-soleyman', 'guide', 'west-azerbaijan', 'sasanian'],
    creator,
    location: { fa: 'تخت سلیمان، آذربایجان غربی', en: 'Takht-e Soleyman, West Azerbaijan' },
  },
  {
    id: 'st-14',
    slug: 'behind-the-scenes-editing',
    title: { fa: 'پشت صحنه: تدوین', en: 'Behind the Scenes: The Edit' },
    description: {
      fa: 'نگاهی به روند تولید دیجیتال روایت‌ها؛ از فایل خام تا قاب نهایی.',
      en: 'A look at how the stories are produced digitally: from raw file to final frame.',
    },
    poster: '/media/stories/posters/behind-the-scenes-editing.jpg',
    sprite: '/media/stories/sprites/behind-the-scenes-editing.jpg',
    src: '/media/stories/videos/behind-the-scenes-editing.mp4',
    duration: 19.46,
    publishedAt: '2026-12-03',
    order: 14,
    seriesId: 'posht-e-sahne',
    episodeNumber: 1,
    tags: ['studio', 'editing', 'production'],
    creator,
    location: { fa: 'استودیو پرشیانا', en: 'PERSIANA Studio' },
  },
  {
    id: 'st-15',
    slug: 'light-in-architecture',
    title: { fa: 'نور در معماری', en: 'Light in Architecture' },
    description: {
      fa: 'بازی نور و شیشه‌های رنگی در فضای معماری ایرانی؛ جستاری کوتاه در رنگ و سایه.',
      en: 'Light and stained glass in an Iranian architectural interior: a short essay in colour and shadow.',
    },
    poster: '/media/stories/posters/light-in-architecture.jpg',
    sprite: '/media/stories/sprites/light-in-architecture.jpg',
    src: '/media/stories/videos/light-in-architecture.mp4',
    duration: 29.79,
    publishedAt: '2026-11-19',
    order: 15,
    tags: ['architecture', 'light', 'stained-glass', 'shiraz'],
    creator,
    location: { fa: 'فارس', en: 'Fars' },
  },
  {
    id: 'st-16',
    slug: 'persian-garden-pavilion',
    title: { fa: 'ایوان باغ', en: 'The Garden Pavilion' },
    description: {
      fa: 'کوشکی در باغ ایرانی؛ سایه، آب و گیاه در یک قاب آرام.',
      en: 'A pavilion in a Persian garden: shade, water and planting in one calm frame.',
    },
    poster: '/media/stories/posters/persian-garden-pavilion.jpg',
    sprite: '/media/stories/sprites/persian-garden-pavilion.jpg',
    src: '/media/stories/videos/persian-garden-pavilion.mp4',
    duration: 25.84,
    publishedAt: '2026-11-18',
    order: 16,
    seriesId: 'ab-va-bagh',
    episodeNumber: 2,
    heritageSlug: 'persian-garden',
    tags: ['persian-garden', 'garden', 'pavilion', 'architecture'],
    creator,
    location: { fa: 'باغ ایرانی', en: 'Persian Garden' },
  },
];

/** Every supplied film is a vertical 720×1280 clip; keep the shape explicit for layout. */
export const STORIES: Story[] = STORIES_RAW.map((story) => ({ orientation: 'portrait', ...story }));

export const STORIES_BY_SLUG: ReadonlyMap<string, Story> = new Map(STORIES.map((s) => [s.slug, s]));
export const SERIES_BY_ID: ReadonlyMap<string, StorySeries> = new Map(STORY_SERIES.map((s) => [s.id, s]));
export const SERIES_BY_SLUG: ReadonlyMap<string, StorySeries> = new Map(STORY_SERIES.map((s) => [s.slug, s]));

/** Series that actually have episodes, in editorial order. */
export function getSeriesWithEpisodes(): { series: StorySeries; episodes: Story[] }[] {
  return STORY_SERIES.map((series) => ({
    series,
    episodes: STORIES.filter((s) => s.seriesId === series.id).sort((a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0)),
  }))
    .filter((entry) => entry.episodes.length > 0)
    .sort((a, b) => a.series.order - b.series.order);
}

export function getStory(slug: string): Story | undefined {
  return STORIES_BY_SLUG.get(slug);
}

export function getSeriesBySlug(slug: string): StorySeries | undefined {
  return SERIES_BY_SLUG.get(slug);
}

export function episodesOf(seriesId: string | undefined): Story[] {
  if (!seriesId) return [];
  return STORIES.filter((s) => s.seriesId === seriesId).sort((a, b) => (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0));
}

export function getFeaturedStory(): Story {
  return STORIES.find((s) => s.featured && s.order === 1) ?? STORIES[0]!;
}

export function getLatest(limit?: number): Story[] {
  return [...STORIES].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit ?? STORIES.length);
}

/** Editorial order for the curated groups. */
export function getCurated(): Story[] {
  return [...STORIES].filter((s) => s.featured).sort((a, b) => a.order - b.order);
}

export function nextInSeries(story: Story): Story | undefined {
  const episodes = episodesOf(story.seriesId);
  const index = episodes.findIndex((e) => e.slug === story.slug);
  if (index >= 0 && index < episodes.length - 1) return episodes[index + 1];
  return undefined;
}

/** Deterministic related list: series, shared heritage, shared tags, then latest. No opaque "AI" ranking. */
export function relatedStories(story: Story, limit = 6): Story[] {
  const scored = STORIES.filter((s) => s.slug !== story.slug).map((s) => {
    let score = 0;
    if (s.seriesId && s.seriesId === story.seriesId) score += 100;
    if (s.heritageSlug && s.heritageSlug === story.heritageSlug) score += 40;
    score += s.tags.filter((tag) => story.tags.includes(tag)).length * 10;
    if (s.featured) score += 2;
    return { s, score };
  });
  return scored
    .sort((a, b) => b.score - a.score || b.s.publishedAt.localeCompare(a.s.publishedAt))
    .slice(0, limit)
    .map((x) => x.s);
}

export const seriesTitle = (series: StorySeries | undefined, locale: 'fa' | 'en'): string => (series ? series.title[locale] : '');

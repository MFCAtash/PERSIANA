import type { Locale } from '@persiana/shared-utils';
import type { Work } from './content';

/**
 * T-01 / E-03 — a short verse paired with a work. The verse stays real text
 * (Amiri accent only in the UI); it is never used as body copy.
 * Each of the ten heritage works carries its own final couplet (Hafez, Rumi or
 * Ferdowsi) with a short English rendering; unknown slugs keep the Saadi fallback
 * rather than inventing an attribution.
 */
type Verse = { fa: string; poet_fa: string; poet_en: string; en: string };

const SAADI: Verse = {
  fa: 'بنی آدم اعضای یک پیکرند / که در آفرینش ز یک گوهرند',
  poet_fa: 'سعدی',
  poet_en: 'Saadi',
  en: 'The children of Adam are limbs of one body, made of one essence in creation.',
};

const HAFEZ = (fa: string, en: string): Verse => ({ fa, poet_fa: 'حافظ', poet_en: 'Hafez', en });
const RUMI = (fa: string, en: string): Verse => ({ fa, poet_fa: 'مولانا', poet_en: 'Rumi', en });
const FERDOWSI = (fa: string, en: string): Verse => ({ fa, poet_fa: 'فردوسی', poet_en: 'Ferdowsi', en });

const VERSES: Record<string, Verse> = {
  persepolis: FERDOWSI(
    'پی افکندم از نظم کاخی بلند / که از باد و باران نیابد گزند',
    'I raised from verse a lofty palace that wind and rain can never harm.',
  ),
  pasargadae: HAFEZ(
    'مرغ باغ ملکوتم نیم از عالم خاک / دو سه روزی قفسی ساخته‌اند از بدنم',
    'I am the bird of the celestial garden, not of this dusty world; for a few days they have made a cage of my body.',
  ),
  'chogha-zanbil': RUMI(
    'از جمادی مُردم و نامی شدم / وز نما مُردم به حیوان سر زدم',
    'I died to the mineral and became a growing thing; I died to growth and took on animal life.',
  ),
  bisotun: FERDOWSI(
    'ز نیرو بود مرد را راستی / ز سستی کژی زاید و کاستی',
    'In strength lies a man’s uprightness; from weakness crookedness and loss are born.',
  ),
  'takht-e-soleyman': HAFEZ(
    'در ازل پرتو حسنت ز تجلی دم زد / عشق پیدا شد و آتش به همه عالم زد',
    'In eternity the ray of Your beauty flashed forth; love appeared and set the whole world ablaze.',
  ),
  'armenian-monastic-ensembles': HAFEZ(
    'ما بدین در نه پی حشمت و جاه آمده‌ایم / از بد حادثه این جا به پناه آمده‌ایم',
    'We have not come to this door for pomp or rank; we have come here for refuge from misfortune.',
  ),
  'shushtar-hydraulic-system': RUMI(
    'ما ز بالاییم و بالا می‌رویم / ما از دریاییم و دریا می‌رویم',
    'We are from above and are going upward; we are from the sea and we are going to the sea.',
  ),
  'persian-garden': RUMI(
    'بنمای رخ که باغ و گلستانم آرزوست / بگشای لب که قند فراوانم آرزوست',
    'Show your face, for I long for the garden and the rosebed; open your lips, for I long for abundant sugar.',
  ),
  'hyrcanian-forests': HAFEZ(
    'سحر بلبل حکایت با صبا کرد / که عشق روی گل با ما چه‌ها کرد',
    'At dawn the nightingale told the morning breeze of what the love of the rose’s face has done to us.',
  ),
  'naqsh-e-jahan': RUMI(
    'تو مرا جان و جهانی چه کنم جان و جهان را / تو مرا گنج روانی چه کنم سود و زیان را',
    'You are my soul and my world — what shall I do with soul and world? You are my living treasure — what shall I do with profit and loss?',
  ),
};

export interface EpigraphData {
  verse: string;
  poet: string;
  translation?: string;
}

/** Always returns the Persian couplet; the EN UI also gets a short translation. */
export function epigraphFor(work: Work, locale: Locale): EpigraphData {
  const v = VERSES[work.slug] ?? SAADI;
  return { verse: v.fa, poet: locale === 'fa' ? v.poet_fa : v.poet_en, ...(locale === 'en' ? { translation: v.en } : {}) };
}

/** Exposed for coverage tests: every heritage work must have its own couplet. */
export const EPIGRAPH_SLUGS = Object.keys(VERSES);

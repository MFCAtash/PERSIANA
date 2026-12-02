import type { Locale } from '@persiana/shared-utils';
import type { Work } from './content';

/**
 * T-01 / E-03 — a short verse paired with a work. The verse stays real text
 * (nastaliq accent only in the UI); it is never used as body copy.
 * For the MVP only two widely-known, verified couplets are mapped; other works
 * use the first one rather than inventing an attribution.
 */
const SAADI = { fa: 'بنی آدم اعضای یک پیکرند / که در آفرینش ز یک گوهرند', poet_fa: 'سعدی', poet_en: 'Saadi', en: 'The children of Adam are limbs of one body.' };
const FERDOWSI = { fa: 'توانا بود هر که دانا بود / ز دانش دل پیر برنا بود', poet_fa: 'فردوسی', poet_en: 'Ferdowsi', en: 'Capable is he who is wise; knowledge makes the old heart young.' };

const VERSES: Record<string, typeof SAADI> = {
  persepolis: SAADI,
  pasargadae: FERDOWSI,
  bisotun: FERDOWSI,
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

import type { Locale } from '@persiana/shared-utils';

/**
 * Reading helpers shared by the journal index and article page.
 *
 * The estimate is deliberately simple and honest: a word count over the visible
 * text of the body, divided by a fixed reading speed. It is a reading aid, not a
 * claim about the text. Persian is read a little slower than English here, so the
 * two locales use separate speeds.
 */
export const WORDS_PER_MINUTE: Record<Locale, number> = { fa: 180, en: 200 };

/**
 * Counts words in Markdown/MDX source. Code fences, import/export lines, JSX
 * tags, image URLs and markdown punctuation are removed first; link labels stay.
 * Persian half-spaces (ZWNJ) remain inside a word, which is what a reader sees.
 */
export function countWords(source: string): number {
  const text = source
    .replace(/^\uFEFF/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/^\s*(?:import|export)\s[^\n]*$/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-zA-Z]+;/g, ' ')
    .replace(/[#>*_`~|]+/g, ' ');
  const words = text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return words?.length ?? 0;
}

/** Whole minutes, never zero for a non-empty body. */
export function readingMinutes(source: string, locale: Locale): number {
  const words = countWords(source);
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE[locale]));
}

/**
 * Long date for a frontmatter `YYYY-MM-DD`: Persian calendar for `fa`, Gregorian
 * for `en`. UTC keeps the build deterministic on every machine.
 */
export function formatDate(iso: string, locale: Locale): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Persian text helpers. normalizeFa is used at index-build time AND at query time
 * (ARCHITECTURE.md "Search"): both sides must fold text identically.
 */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Latin digits -> Persian digits (display). Other characters are untouched. */
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

/** Persian/Arabic-Indic digits -> Latin digits (parsing, search). */
export function toEnDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** Digits in the script of the locale (fa → Persian digits, en → Latin digits). */
export function localizeDigits(input: string | number, locale: string): string {
  return locale === 'fa' ? toFaDigits(toEnDigits(String(input))) : toEnDigits(String(input));
}

export interface NormalizeFaOptions {
  /** fold آ أ إ ٱ to ا (default true — what users expect from a search box) */
  foldAlef?: boolean;
  /** remove ZWNJ/ZWJ so «می‌خواهم» and «میخواهم» match (default true) */
  stripJoiners?: boolean;
  /** lower-case Latin letters (default true) */
  lowerLatin?: boolean;
}

/**
 * Normalises Persian/Arabic text for search and comparison.
 *  ي ى → ی · ك → ک · ۀ → ه · diacritics/tatweel removed · digits → Latin · ZWNJ removed · whitespace collapsed.
 */
export function normalizeFa(input: string, opts: NormalizeFaOptions = {}): string {
  const { foldAlef = true, stripJoiners = true, lowerLatin = true } = opts;
  let s = input.normalize('NFC').replace(/\u0000/g, ''); // NUL is stripped: PostgreSQL text parameters reject 0x00
  s = s
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ۀە]/g, 'ه')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, ''); // harakat, dagger alef, tatweel
  if (foldAlef) s = s.replace(/[آأإٱ]/g, 'ا');
  s = toEnDigits(s);
  s = stripJoiners ? s.replace(/[\u200C\u200D]/g, '') : s.replace(/[\u200C\u200D]/g, ' ');
  s = s.replace(/[\u200E\u200F\u202A-\u202E]/g, ''); // bidi marks
  if (lowerLatin) s = s.toLowerCase();
  return s.replace(/\s+/g, ' ').trim();
}

/** True if the text contains Arabic-script letters (used to choose fa/en collation or dir="auto" fallbacks). */
export function hasPersianScript(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input);
}

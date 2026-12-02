export const LOCALES = ['fa', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fa';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}
export type Dir = 'rtl' | 'ltr';
export function dirOf(locale: Locale): Dir {
  return locale === 'fa' ? 'rtl' : 'ltr';
}
export function otherLocale(locale: Locale): Locale {
  return locale === 'fa' ? 'en' : 'fa';
}
/** Picks the value for a locale, with fallback. pick({fa:'تخت',en:'Persepolis'}, 'en') */
export function pick<T>(values: Partial<Record<Locale, T>>, locale: Locale, fallback?: Locale): T | undefined {
  return values[locale] ?? (fallback ? values[fallback] : undefined);
}

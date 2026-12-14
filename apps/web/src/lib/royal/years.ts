/**
 * Persian year-range parsing for the royal timeline. The archive stores dates as
 * display strings («۵۵۹ تا ۵۳۰ پیش از میلاد», «حدود ۲۴۷ پیش از میلاد تا ۲۲۴ میلادی»);
 * the timeline needs numbers for proportional placement. This only *reads* the
 * digits already present in the owner's text — it never invents dates.
 *
 * Astronomical convention: a year is negative for «پیش از میلاد» (BCE) and
 * positive for «میلادی» (CE), so ordering and spans are simple arithmetic.
 */
import { localizeDigits, type Locale } from '@persiana/shared-utils';

export interface YearRange {
  start: number;
  end: number;
}

/** Maps Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII. */
export const toAsciiDigits = (s: string): string => s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 0xf));

const firstInt = (s: string): number | null => {
  const m = /\d+/.exec(s);
  return m ? Number(m[0]) : null;
};

const BCE = 'پیش از میلاد';
const CE = 'میلادی';

/**
 * Parses one Persian range. Returns null when no digits are present. Handles
 * `N1 تا N2 پیش از میلاد`, `N1 تا N2 میلادی`, a single year, and the mixed
 * `N1 پیش از میلاد تا N2 میلادی`.
 */
export function parseYearRangeFa(text: string): YearRange | null {
  if (!text) return null;
  const t = toAsciiDigits(text)
    .replace(/حدود/g, ' ')
    .replace(/[–—]/g, ' تا ')
    .trim();
  const parts = t.split(' تا ').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  const bceAny = t.includes(BCE);
  const ceAny = t.includes(CE);
  // When only one era word appears it applies to every bare number in the string.
  const fallback = bceAny && !ceAny ? -1 : 1;
  const sign = (part: string): number => (part.includes(CE) ? 1 : part.includes(BCE) ? -1 : fallback);

  const first = parts[0] as string;
  const n0 = firstInt(first);
  if (n0 === null) return null;
  const start = n0 * sign(first);
  if (parts.length === 1) return { start, end: start };

  const second = parts.slice(1).join(' ');
  const n1 = firstInt(second);
  return { start, end: n1 === null ? start : n1 * sign(second) };
}

/** Short axis label for an astronomical year: «۵۰۰ ق.م» / «۲۵۰ م» (or BCE/CE in English). */
export function formatAxisYear(year: number, locale: Locale = 'fa'): string {
  const digits = localizeDigits(Math.abs(year), locale);
  if (year < 0) return `${digits} ${locale === 'fa' ? 'ق.م' : 'BCE'}`;
  return `${digits} ${locale === 'fa' ? 'م' : 'CE'}`;
}

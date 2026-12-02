/**
 * Derived taxonomy for filters (province, period) — pure, no I/O.
 * Works carry free-text Persian values (`province: "فارس، اصفهان و یزد"`, `period: "هخامنشی (کتیبهٔ اصلی)؛ با لایه‌های…"`).
 * Here they are split into stable keys + bilingual labels. Nothing is invented: a value that matches no key is simply
 * not offered as a facet (the text on the work page is untouched). Labels are translations of standard terms, not claims.
 */
import type { Locale } from '@persiana/shared-utils';

export const PROVINCES: Record<string, { fa: string; en: string }> = {
  fars: { fa: 'فارس', en: 'Fars' },
  isfahan: { fa: 'اصفهان', en: 'Isfahan' },
  kerman: { fa: 'کرمان', en: 'Kerman' },
  yazd: { fa: 'یزد', en: 'Yazd' },
  mazandaran: { fa: 'مازندران', en: 'Mazandaran' },
  'south-khorasan': { fa: 'خراسان جنوبی', en: 'South Khorasan' },
  khuzestan: { fa: 'خوزستان', en: 'Khuzestan' },
  kermanshah: { fa: 'کرمانشاه', en: 'Kermanshah' },
  'west-azerbaijan': { fa: 'آذربایجان غربی', en: 'West Azerbaijan' },
  'east-azerbaijan': { fa: 'آذربایجان شرقی', en: 'East Azerbaijan' },
  golestan: { fa: 'گلستان', en: 'Golestan' },
  gilan: { fa: 'گیلان', en: 'Gilan' },
};

/** Order matters only for display. `match` are Persian stems found in the free-text period. */
export const PERIODS: { key: string; fa: string; en: string; match: string[] }[] = [
  { key: 'elamite', fa: 'ایلامی', en: 'Elamite', match: ['ایلامی'] },
  { key: 'median', fa: 'ماد', en: 'Median', match: ['ماد'] },
  { key: 'achaemenid', fa: 'هخامنشی', en: 'Achaemenid', match: ['هخامنشی'] },
  { key: 'parthian', fa: 'اشکانی', en: 'Parthian', match: ['اشکانی'] },
  { key: 'sasanian', fa: 'ساسانی', en: 'Sasanian', match: ['ساسانی'] },
  { key: 'ilkhanid', fa: 'ایلخانی', en: 'Ilkhanid', match: ['ایلخانی'] },
  { key: 'safavid', fa: 'صفوی', en: 'Safavid', match: ['صفوی'] },
  { key: 'zand-qajar', fa: 'زند و قاجار', en: 'Zand and Qajar', match: ['زندیه', 'قاجار'] },
];

const byFa = new Map(Object.entries(PROVINCES).map(([k, v]) => [v.fa, k]));

/** "فارس، اصفهان و یزد" → ['fars','isfahan','yazd']; unknown names are skipped. */
export function provinceKeys(text: string | undefined | null): string[] {
  if (!text) return [];
  const keys = text.split(/\s*[،,]\s*|\s+و\s+/).map((s) => byFa.get(s.trim())).filter((k): k is string => Boolean(k));
  return [...new Set(keys)];
}

/** Persian free-text period → period keys (one work may have several). Matching is on stems, in text order of PERIODS. */
export function periodKeys(text: string | undefined | null): string[] {
  if (!text) return [];
  return PERIODS.filter((p) => p.match.some((m) => new RegExp(`(^|[^\\u0600-\\u06FF])${m}`).test(text))).map((p) => p.key);
}

export function provinceLabel(key: string, locale: Locale): string {
  return PROVINCES[key]?.[locale] ?? key;
}
export function periodLabel(key: string, locale: Locale): string {
  return PERIODS.find((p) => p.key === key)?.[locale] ?? key;
}
/** Province line for cards: localised names joined with the locale's separator. */
export function provinceLine(text: string | undefined | null, locale: Locale): string {
  const keys = provinceKeys(text);
  if (keys.length === 0) return locale === 'fa' ? (text ?? '') : '';
  return keys.map((k) => provinceLabel(k, locale)).join(locale === 'fa' ? '، ' : ', ');
}

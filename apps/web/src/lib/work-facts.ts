import { localizeDigits, type Locale } from '@persiana/shared-utils';

/** A key/value fact with no React nodes, so it can cross the server → client boundary. */
export interface FactLine {
  label: string;
  value: string;
  /** render as the warning badge (the confidence has not been verified) */
  warning?: boolean;
}

export interface LiveFactLabels {
  unescoId: string;
  province: string;
  period: string;
  type: string;
  inscribed: string;
  criteria: string;
  confidence: string;
}

export interface LiveHeritage {
  unesco_id: number;
  province?: { name: { fa: string; en: string } } | null;
  period?: { name: { fa: string; en: string } } | null;
  category: string;
  unesco_year?: number | null;
  criteria?: string[];
  confidence: string;
}

/**
 * Key facts derived from the canonical API record. Only fields the record actually carries are
 * shown; nothing is invented to fill a gap. The static page uses the same shape, so switching
 * between the two does not change how a fact is rendered.
 */
export function liveFactLines(detail: LiveHeritage, locale: Locale, labels: LiveFactLabels, categoryLabel: string): FactLine[] {
  const facts: FactLine[] = [{ label: labels.unescoId, value: localizeDigits(String(detail.unesco_id), locale) }];
  if (detail.province) facts.push({ label: labels.province, value: detail.province.name[locale] });
  if (detail.period) facts.push({ label: labels.period, value: detail.period.name[locale] });
  facts.push({ label: labels.type, value: categoryLabel });
  if (detail.unesco_year) facts.push({ label: labels.inscribed, value: localizeDigits(detail.unesco_year, locale) });
  if (detail.criteria?.length) facts.push({ label: labels.criteria, value: detail.criteria.join(', ') });
  facts.push({ label: labels.confidence, value: detail.confidence, ...(detail.confidence === 'unverified' ? { warning: true } : {}) });
  return facts;
}

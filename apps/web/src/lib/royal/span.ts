/**
 * Position helpers for the royal "reign bar" (a miniature, data-driven timeline under each
 * king card). Pure arithmetic over the *owner's own date text* — it never invents a date;
 * `parseYearRangeFa` already turned «۵۵۹ تا ۵۳۰ پیش از میلاد» into signed years. Unit-tested
 * in `tests/royal-span.test.ts`.
 */

export interface YearSpan {
  start: number;
  end: number;
}

export interface SpanPercent {
  /** Left edge, 0–100 (physical left; the bar is rendered `dir="ltr"`). */
  left: number;
  /** Visible width, 0–100; a small minimum keeps a one-year reign visible. */
  width: number;
}

const MIN_VISIBLE = 1.5;

/** Clamp a span onto a `[min, max]` axis and return percentages. */
export function spanToPercent(start: number, end: number, min: number, max: number): SpanPercent {
  if (![start, end, min, max].every(Number.isFinite) || max <= min) return { left: 0, width: 0 };
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  const span = max - min;
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const left = clamp(((lo - min) / span) * 100);
  const right = clamp(((hi - min) / span) * 100);
  const width = Math.max(right - left, MIN_VISIBLE);
  return { left, width: Math.min(width, 100 - left) };
}

/** The union of every span, padded to a whole-number axis; `null` when there is nothing to place. */
export function reignRange(spans: readonly (YearSpan | null | undefined)[]): YearSpan | null {
  const all: number[] = [];
  for (const s of spans) {
    if (!s) continue;
    if (!Number.isFinite(s.start) || !Number.isFinite(s.end)) continue;
    all.push(s.start, s.end);
  }
  if (all.length === 0) return null;
  return { start: Math.min(...all), end: Math.max(...all) };
}
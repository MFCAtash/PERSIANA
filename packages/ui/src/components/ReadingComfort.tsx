'use client';
import { useEffect, useState } from 'react';
import { cn, localizeDigits } from '@persiana/shared-utils';

const KEY = 'persiana-reading';
const SCALES = [0.9, 1, 1.1, 1.2, 1.3] as const;
const LINES = [1, 1.15, 1.3] as const;

export interface ReadingComfortLabels {
  group: string;
  smaller: string;
  larger: string;
  line: string;
  reset: string;
  status: string;
}

const FA: ReadingComfortLabels = {
  group: 'آسایش خواندن',
  smaller: 'کوچک‌تر کردن متن',
  larger: 'بزرگ‌تر کردن متن',
  line: 'تغییر فاصلهٔ خط',
  reset: 'بازنشانی به حالت پیش‌فرض',
  status: 'اندازه و فاصلهٔ متن',
};

const EN: ReadingComfortLabels = {
  group: 'Reading comfort',
  smaller: 'Smaller text',
  larger: 'Larger text',
  line: 'Change line spacing',
  reset: 'Reset reading settings',
  status: 'Text size and spacing',
};

export interface ReadingComfortProps {
  locale?: 'fa' | 'en';
  labels?: Partial<ReadingComfortLabels>;
  className?: string;
}

/**
 * «آسایش خواندن» (T-04): type size + line height, never a theme switch (ADR-0003).
 * Applies CSS variables to <html>; article CSS scales only `.prose-body` / `.article`.
 * The setting is stored locally (privacy-first, no network) and announced politely.
 */
export function ReadingComfort({ locale = 'fa', labels, className }: ReadingComfortProps) {
  const L = { ...(locale === 'fa' ? FA : EN), ...labels };
  const [scaleIdx, setScaleIdx] = useState<number>(1);
  const [lineIdx, setLineIdx] = useState<number>(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { scale?: number; line?: number };
        const s = SCALES.findIndex((v) => Math.abs(v - (parsed.scale ?? 1)) < 0.001);
        const l = LINES.findIndex((v) => Math.abs(v - (parsed.line ?? 1)) < 0.001);
        if (s >= 0) setScaleIdx(s);
        if (l >= 0) setLineIdx(l);
      }
    } catch {
      /* private mode / disabled storage: defaults are fine */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.style.setProperty('--he-reading-scale', String(SCALES[scaleIdx]));
    root.style.setProperty('--he-reading-line', String(LINES[lineIdx]));
    root.setAttribute('data-reading', 'on');
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ scale: SCALES[scaleIdx], line: LINES[lineIdx] }));
    } catch {
      /* ignore */
    }
  }, [ready, scaleIdx, lineIdx]);

  const scale = SCALES[scaleIdx] ?? 1;
  const line = LINES[lineIdx] ?? 1;
  const status = `${L.status}: ${localizeDigits(Math.round(scale * 100), locale)}٪${line > 1 ? ` · ${localizeDigits(Math.round((line - 1) * 100), locale)}٪` : ''}`;

  return (
    <div className={cn('he-reading', className)} role="group" aria-label={L.group}>
      <span className="he-reading-glyph" aria-hidden="true">ا</span>
      <button type="button" className="he-reading-btn" onClick={() => setScaleIdx((i) => Math.max(0, i - 1))} disabled={scaleIdx === 0} aria-label={L.smaller}>−</button>
      <span className="he-reading-status" aria-live="polite" aria-atomic="true">{status}</span>
      <button type="button" className="he-reading-btn" onClick={() => setScaleIdx((i) => Math.min(SCALES.length - 1, i + 1))} disabled={scaleIdx === SCALES.length - 1} aria-label={L.larger}>+</button>
      <button type="button" className="he-reading-btn he-reading-line" onClick={() => setLineIdx((i) => (i + 1) % LINES.length)} aria-label={L.line} aria-pressed={line > 1}>↕</button>
      <button type="button" className="he-reading-btn he-reading-reset" onClick={() => { setScaleIdx(1); setLineIdx(0); }} aria-label={L.reset}>↺</button>
    </div>
  );
}

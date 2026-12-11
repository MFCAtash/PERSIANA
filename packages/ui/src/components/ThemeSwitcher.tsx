'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@persiana/shared-utils';
import { defaultMaqamForTheme, MAQAM_META, THEME_FAMILY_NAMES, type MaqamName, type ThemeFamilyMode, type ThemeFamilyName } from './Maqam';
import type { Theme } from './primitives';

const KEY = 'persiana-theme';

/** Accent of each family — used only for the selector's little swatches. */
const SWATCH: Record<ThemeFamilyName, string> = {
  'persepolis-stone': '#C5A15B',
  'naqsh-tile': '#E0A526',
  'chogha-adobe': '#B7835A',
  'pasargadae-green': '#4F6B4A',
  'bisotun-stone': '#A5673F',
  'takht-fire': '#D9622B',
  'armenian-basalt': '#9C3F2E',
  'shushtar-water': '#1C4E7C',
  'persian-garden': '#1F6B54',
  'hyrcanian-mist': '#1E3B2C',
  'safavid-isfahani': '#B23A2E',
  'sasanian-silver': '#C9CED3',
};

/** Short labels for the compact dropdown. Full names remain in MAQAM_META. */
const SHORT: Record<ThemeFamilyName, { fa: string; en: string }> = {
  'persepolis-stone': { fa: 'سنگ و زر', en: 'Gold' },
  'naqsh-tile': { fa: 'فیروزه و کاشی', en: 'Turquoise' },
  'chogha-adobe': { fa: 'گل و آفتاب', en: 'Adobe' },
  'pasargadae-green': { fa: 'سبز و سنگ', en: 'Green' },
  'bisotun-stone': { fa: 'سنگ‌نگاره', en: 'Relief' },
  'takht-fire': { fa: 'آتش و آیینه', en: 'Fire' },
  'armenian-basalt': { fa: 'سنگ و آجر', en: 'Basalt' },
  'shushtar-water': { fa: 'آب و آسیاب', en: 'Water' },
  'persian-garden': { fa: 'چهارباغ', en: 'Garden' },
  'hyrcanian-mist': { fa: 'مه و سبز', en: 'Mist' },
  'safavid-isfahani': { fa: 'اصفهانی', en: 'Isfahan' },
  'sasanian-silver': { fa: 'نقره', en: 'Silver' },
};

const SHORT_NAME = (name: MaqamName, locale: 'fa' | 'en') => SHORT[name as ThemeFamilyName]?.[locale] ?? MAQAM_META[name][locale];

export interface ThemeSwitcherProps {
  locale?: 'fa' | 'en';
  /** The page's fixed theme (ADR-0003), used by the reset action. */
  pageTheme?: Theme;
  className?: string;
}

/**
 * Global theme switcher (ADR-0019 amendment): sets data-maqam + data-mode on <html>
 * so every page re-points the same semantic tokens. Choice is local-only.
 */
export function ThemeSwitcher({ locale = 'fa', pageTheme = 'dark', className }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<MaqamName>(defaultMaqamForTheme(pageTheme));
  const [mode, setMode] = useState<ThemeFamilyMode>(pageTheme === 'dark' ? 'cinematic' : 'editorial');
  const root = useRef<HTMLDivElement>(null);

  // Restore only on mount. localStorage is written ONLY by explicit user actions —
  // never by an effect — so React Strict Mode's double effect run cannot overwrite
  // a saved choice with the server default.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { maqam?: string; mode?: string };
      const nextMaqam = saved.maqam && MAQAM_META[saved.maqam as MaqamName] ? (saved.maqam as MaqamName) : null;
      const nextMode = saved.mode === 'cinematic' || saved.mode === 'editorial' ? saved.mode : null;
      if (nextMaqam) setCurrent(nextMaqam);
      if (nextMode) setMode(nextMode);
      const el = document.documentElement;
      if (nextMaqam) el.setAttribute('data-maqam', nextMaqam);
      if (nextMode) el.setAttribute('data-mode', nextMode);
      // An explicit saved choice means ONE family rules the whole project (maqams.css §4).
      if (nextMaqam) el.setAttribute('data-maqam-scope', 'user');
      else el.removeAttribute('data-maqam-scope');
    } catch {
      /* private mode: defaults are fine */
    }
  }, []);

  const apply = (maqam: MaqamName, nextMode: ThemeFamilyMode) => {
    setCurrent(maqam);
    setMode(nextMode);
    const el = document.documentElement;
    el.setAttribute('data-maqam', maqam);
    el.setAttribute('data-mode', nextMode);
    // Explicit selection: section maqams across every page yield to this family.
    el.setAttribute('data-maqam-scope', 'user');
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ maqam, mode: nextMode }));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', escape); };
  }, [open]);

  const reset = () => {
    const maqam = defaultMaqamForTheme(pageTheme);
    const nextMode: ThemeFamilyMode = pageTheme === 'dark' ? 'cinematic' : 'editorial';
    setCurrent(maqam);
    setMode(nextMode);
    const el = document.documentElement;
    el.setAttribute('data-maqam', maqam);
    el.setAttribute('data-mode', nextMode);
    // Back to the page defaults: no saved choice remains, so section maqams
    // (work heroes, galleries…) are free to carry their own family again.
    el.removeAttribute('data-maqam-scope');
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  const currentFullName = MAQAM_META[current][locale];

  return (
    <div className={cn('he-theme-switch', className)} ref={root}>
      <button
        type="button"
        className="he-theme-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${locale === 'fa' ? 'انتخاب تم' : 'Choose theme'}: ${currentFullName}`}
        title={currentFullName}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="he-theme-trigger-dot" style={{ background: SWATCH[current as ThemeFamilyName] ?? 'var(--color-accent-primary)' }} aria-hidden="true" />
        <span className="he-theme-trigger-label">{SHORT_NAME(current, locale)}</span>
        <svg className="he-theme-trigger-chev" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M2.6 4.4 6 7.8l3.4-3.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className="he-theme-pop" role="dialog" aria-label={locale === 'fa' ? 'انتخاب تم' : 'Choose theme'}>
          <div className="he-theme-pop-head">
            <strong>{locale === 'fa' ? 'تم‌های هنری ایران' : 'Iranian art themes'}</strong>
            <button type="button" className="he-theme-reset" onClick={reset}>
              {locale === 'fa' ? 'پیشفرض' : 'Default'}
            </button>
          </div>
          <div className="he-theme-modes" role="group" aria-label={locale === 'fa' ? 'حالت نور' : 'Light mode'}>
            {(['cinematic', 'editorial'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => apply(current, m)}>
                {m === 'cinematic' ? (locale === 'fa' ? 'سینمایی' : 'Cinematic') : (locale === 'fa' ? 'تحریریه' : 'Editorial')}
              </button>
            ))}
          </div>
          <div className="he-theme-grid" role="group" aria-label={locale === 'fa' ? 'تم‌ها' : 'Themes'}>
            {THEME_FAMILY_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                className="he-theme-option"
                aria-pressed={current === name}
                title={MAQAM_META[name][locale]}
                onClick={() => { apply(name, mode); setOpen(false); }}
              >
                <span className="he-theme-swatch" style={{ background: SWATCH[name] }} aria-hidden="true" />
                <span className="he-theme-name">{SHORT[name][locale]}</span>
                <span className="he-theme-check" aria-hidden="true">✓</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

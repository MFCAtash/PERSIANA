'use client';
import {
  CORE_MAQAMS,
  MAQAM_META,
  THEME_FAMILY_NAMES,
  type MaqamName,
  type ThemeFamilyMode,
} from './Maqam';
import { SHORT, swatchFor } from './ThemeSwitcher';

/**
 * ThemeSwitcherPanel — the popover body, lazy-loaded on first open from ThemeSwitcher.
 *
 * It is the complete Haft-Eghlim switcher: the two light modes plus every palette in
 * the design language, grouped into the twelve art-and-architecture families and the
 * nine base maqams. The trigger button stays in the shell chunk; only this panel code
 * travels as its own chunk.
 */
export function ThemeSwitcherPanel({
  locale,
  mode,
  current,
  onApply,
  onPick,
  onReset,
}: {
  locale: 'fa' | 'en';
  mode: ThemeFamilyMode;
  current: MaqamName;
  onApply: (maqam: MaqamName, nextMode: ThemeFamilyMode) => void;
  onPick: (maqam: MaqamName) => void;
  onReset: () => void;
}) {
  const fa = locale === 'fa';
  const option = (name: MaqamName, short = false) => (
    <button
      key={name}
      type="button"
      className="he-theme-option"
      aria-pressed={current === name}
      title={MAQAM_META[name][locale]}
      onClick={() => onPick(name)}
    >
      <span className="he-theme-swatch" style={{ background: swatchFor(name) }} aria-hidden="true" />
      <span className="he-theme-name">
        {short ? (SHORT[name as (typeof THEME_FAMILY_NAMES)[number]]?.[locale] ?? MAQAM_META[name][locale]) : MAQAM_META[name][locale]}
      </span>
      <span className="he-theme-check" aria-hidden="true">✓</span>
    </button>
  );

  return (
    <div className="he-theme-pop" role="dialog" aria-label={fa ? 'انتخاب تم' : 'Choose theme'}>
      <div className="he-theme-pop-head">
        <strong>{fa ? 'تم‌های هنری ایران' : 'Iranian art themes'}</strong>
        <button type="button" className="he-theme-reset" onClick={onReset}>
          {fa ? 'پیش‌فرض' : 'Default'}
        </button>
      </div>
      <div className="he-theme-modes" role="group" aria-label={fa ? 'حالت نور' : 'Light mode'}>
        {(['cinematic', 'editorial'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => onApply(current, m)}>
            {m === 'cinematic' ? (fa ? 'سینمایی' : 'Cinematic') : (fa ? 'تحریریه' : 'Editorial')}
          </button>
        ))}
      </div>
      <div className="he-theme-scroll">
        <p className="he-theme-section-title">
          {fa ? `خانواده‌های هنری (${THEME_FAMILY_NAMES.length})` : `Art families (${THEME_FAMILY_NAMES.length})`}
        </p>
        <div className="he-theme-grid" role="group" aria-label={fa ? 'خانواده‌های هنری' : 'Art families'}>
          {THEME_FAMILY_NAMES.map((name) => option(name, true))}
        </div>
        <p className="he-theme-section-title">
          {fa ? `مقام‌های پایه (${CORE_MAQAMS.length})` : `Base maqams (${CORE_MAQAMS.length})`}
        </p>
        <div className="he-theme-grid he-theme-grid--core" role="group" aria-label={fa ? 'مقام‌های پایه' : 'Base maqams'}>
          {CORE_MAQAMS.map((name) => option(name))}
        </div>
      </div>
    </div>
  );
}

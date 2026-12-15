'use client';
import { MAQAM_META, THEME_FAMILY_NAMES, type MaqamName, type ThemeFamilyMode } from './Maqam';
import { SHORT, SWATCH } from './ThemeSwitcher';

/**
 * ThemeSwitcherPanel — the popover body (mode toggle + family grid), lazy-loaded
 * on first open from ThemeSwitcher. The trigger button stays in the shell chunk;
 * only this panel code travels as its own chunk.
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
  return (
    <div className="he-theme-pop" role="dialog" aria-label={locale === 'fa' ? 'انتخاب تم' : 'Choose theme'}>
      <div className="he-theme-pop-head">
        <strong>{locale === 'fa' ? 'تم‌های هنری ایران' : 'Iranian art themes'}</strong>
        <button type="button" className="he-theme-reset" onClick={onReset}>
          {locale === 'fa' ? 'پیشفرض' : 'Default'}
        </button>
      </div>
      <div className="he-theme-modes" role="group" aria-label={locale === 'fa' ? 'حالت نور' : 'Light mode'}>
        {(['cinematic', 'editorial'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => onApply(current, m)}>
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
            onClick={() => onPick(name)}
          >
            <span className="he-theme-swatch" style={{ background: SWATCH[name] }} aria-hidden="true" />
            <span className="he-theme-name">{SHORT[name][locale]}</span>
            <span className="he-theme-check" aria-hidden="true">✓</span>
          </button>
        ))}
      </div>
    </div>
  );
}

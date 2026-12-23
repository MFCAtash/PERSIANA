'use client';
import { useState } from 'react';
import { localizeDigits } from '@persiana/shared-utils';
import {
  CORE_MAQAMS,
  MAQAM_META,
  THEME_FAMILY_NAMES,
  type MaqamName,
  type ThemeFamilyMode,
} from './Maqam';
import { SHORT, swatchFor } from './ThemeSwitcher';

type Group = 'families' | 'core';

/**
 * ThemeSwitcherPanel — the popover body, lazy-loaded on first open from ThemeSwitcher.
 *
 * It is the complete Haft-Eghlim switcher: the two light modes plus every palette in
 * the design language, grouped into the twelve art-and-architecture families and the
 * nine base maqams. Both groups stay in the DOM as named groups; the calm tabs at the
 * top show one pane at a time so the panel keeps one fixed height with no scrolling.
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
  const [tab, setTab] = useState<Group>('families');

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

  const tabs: { id: Group; label: string; count: number }[] = [
    { id: 'families', label: fa ? 'خانواده‌های هنری' : 'Art families', count: THEME_FAMILY_NAMES.length },
    { id: 'core', label: fa ? 'مقام‌های پایه' : 'Base maqams', count: CORE_MAQAMS.length },
  ];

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
      <div className="he-theme-tabs" role="tablist" aria-label={fa ? 'گروه تم‌ها' : 'Theme groups'}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`he-theme-tab-${t.id}`}
            className="he-theme-tab"
            aria-selected={tab === t.id}
            aria-controls={`he-theme-pane-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            {t.label} <small>{localizeDigits(t.count, locale)}</small>
          </button>
        ))}
      </div>
      <div
        id="he-theme-pane-families"
        className="he-theme-pane"
        role="tabpanel"
        aria-labelledby="he-theme-tab-families"
        data-active={tab === 'families'}
      >
        <div className="he-theme-grid" role="group" aria-label={fa ? 'خانواده‌های هنری' : 'Art families'}>
          {THEME_FAMILY_NAMES.map((name) => option(name, true))}
        </div>
      </div>
      <div
        id="he-theme-pane-core"
        className="he-theme-pane"
        role="tabpanel"
        aria-labelledby="he-theme-tab-core"
        data-active={tab === 'core'}
      >
        <div className="he-theme-grid he-theme-grid--core" role="group" aria-label={fa ? 'مقام‌های پایه' : 'Base maqams'}>
          {CORE_MAQAMS.map((name) => option(name))}
        </div>
      </div>
      <p className="he-theme-note">
        {fa ? 'ارتفاع ثابت · بدون اسکرول · جابه‌جایی بین دو تب' : 'Fixed height · no scrolling · switch between two tabs'}
      </p>
    </div>
  );
}

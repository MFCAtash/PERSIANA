'use client';

import { useEffect, useState } from 'react';

type RcTheme = 'auto' | 'light' | 'sepia' | 'dark' | 'contrast';
interface RcState {
  size: number; // em multiplier
  space: number; // line-height
  theme: RcTheme;
}

const KEY = 'persiana.rc';
const DEFAULTS: RcState = { size: 1, space: 1.75, theme: 'auto' };

/** ReadingComfort — reading comfort controls; persisted; applies CSS vars + data-rc-theme. */
export function ReadingComfort({ locale }: { locale?: string }) {
  const fa = (locale ?? 'fa') === 'fa';
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<RcState>(() => {
    if (typeof window === 'undefined') return DEFAULTS;
    try {
      const saved = localStorage.getItem(KEY);
      return saved ? { ...DEFAULTS, ...JSON.parse(saved) } : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  });


  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--rc-size', String(state.size));
    root.style.setProperty('--rc-space', String(state.space));
    root.setAttribute('data-rc-theme', state.theme);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  return (
    <div className="rc">
      <button type="button" className="rc-toggle" aria-expanded={open} aria-label={fa ? 'راحتی مطالعه' : 'Reading comfort'} onClick={() => setOpen((v) => !v)}>
        Aa
      </button>
      {open ? (
        <div className="rc-panel" role="group" aria-label={fa ? 'تنظیمات مطالعه' : 'Reading settings'}>
          <label className="rc-row">
            <span>{fa ? 'اندازه متن' : 'Text size'}</span>
            <input type="range" min={0.85} max={1.5} step={0.05} value={state.size} onChange={(e) => setState((s) => ({ ...s, size: Number(e.target.value) }))} />
          </label>
          <label className="rc-row">
            <span>{fa ? 'فاصلهٔ خط' : 'Line spacing'}</span>
            <input type="range" min={1.4} max={2.4} step={0.05} value={state.space} onChange={(e) => setState((s) => ({ ...s, space: Number(e.target.value) }))} />
          </label>
          <div className="rc-row">
            <span>{fa ? 'تم متن' : 'Text theme'}</span>
            <select value={state.theme} onChange={(e) => setState((s) => ({ ...s, theme: e.target.value as RcTheme }))}>
              <option value="auto">{fa ? 'خودکار' : 'Auto'}</option>
              <option value="light">{fa ? 'روشن' : 'Light'}</option>
              <option value="sepia">{fa ? 'طومار' : 'Sepia'}</option>
              <option value="dark">{fa ? 'تیره' : 'Dark'}</option>
              <option value="contrast">{fa ? 'کنتراست بالا' : 'High contrast'}</option>
            </select>
          </div>
          <button type="button" className="rc-reset" onClick={() => setState(DEFAULTS)}>{fa ? 'بازنشانی' : 'Reset'}</button>
        </div>
      ) : null}
    </div>
  );
}

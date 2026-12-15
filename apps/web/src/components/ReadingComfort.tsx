'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

export type RcTheme = 'auto' | 'light' | 'sepia' | 'dark' | 'contrast';
export interface RcState {
  size: number; // em multiplier
  space: number; // line-height
  theme: RcTheme;
}

// The settings panel is an enhancement: its code loads on first open only.
const ReadingComfortPanel = dynamic(
  () => import('./ReadingComfortPanel').then((m) => m.ReadingComfortPanel),
  { ssr: false },
);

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
        <ReadingComfortPanel
          fa={fa}
          state={state}
          onSize={(v) => setState((s) => ({ ...s, size: v }))}
          onSpace={(v) => setState((s) => ({ ...s, space: v }))}
          onTheme={(v) => setState((s) => ({ ...s, theme: v }))}
          onReset={() => setState(DEFAULTS)}
        />
      ) : null}
    </div>
  );
}

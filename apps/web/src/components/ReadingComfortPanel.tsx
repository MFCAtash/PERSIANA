'use client';

import type { RcState, RcTheme } from './ReadingComfort';

/**
 * ReadingComfortPanel — the settings panel body, lazy-loaded on first open
 * (see ReadingComfort). The toggle stays in the shell chunk; only this panel
 * code (sliders/select/reset) travels as its own chunk.
 */
export function ReadingComfortPanel({
  fa,
  state,
  onSize,
  onSpace,
  onTheme,
  onReset,
}: {
  fa: boolean;
  state: RcState;
  onSize: (v: number) => void;
  onSpace: (v: number) => void;
  onTheme: (v: RcTheme) => void;
  onReset: () => void;
}) {
  return (
    <div className="rc-panel" role="group" aria-label={fa ? 'تنظیمات مطالعه' : 'Reading settings'}>
      <label className="rc-row">
        <span>{fa ? 'اندازه متن' : 'Text size'}</span>
        <input type="range" min={0.85} max={1.5} step={0.05} value={state.size} onChange={(e) => onSize(Number(e.target.value))} />
      </label>
      <label className="rc-row">
        <span>{fa ? 'فاصلهٔ خط' : 'Line spacing'}</span>
        <input type="range" min={1.4} max={2.4} step={0.05} value={state.space} onChange={(e) => onSpace(Number(e.target.value))} />
      </label>
      <div className="rc-row">
        <span>{fa ? 'تم متن' : 'Text theme'}</span>
        <select value={state.theme} onChange={(e) => onTheme(e.target.value as RcTheme)}>
          <option value="auto">{fa ? 'خودکار' : 'Auto'}</option>
          <option value="light">{fa ? 'روشن' : 'Light'}</option>
          <option value="sepia">{fa ? 'طومار' : 'Sepia'}</option>
          <option value="dark">{fa ? 'تیره' : 'Dark'}</option>
          <option value="contrast">{fa ? 'کنتراست بالا' : 'High contrast'}</option>
        </select>
      </div>
      <button type="button" className="rc-reset" onClick={onReset}>{fa ? 'بازنشانی' : 'Reset'}</button>
    </div>
  );
}

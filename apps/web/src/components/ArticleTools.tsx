'use client';
import { useState, type ReactNode } from 'react';

type State = 'idle' | 'done' | 'failed';

/** Copy-link and print. No share widgets and no third-party calls (privacy page): the link goes to the clipboard, nowhere else. */
export function ArticleTools({ copyLabel, copiedLabel, failedLabel, printLabel, children }: { copyLabel: string; copiedLabel: string; failedLabel: string; printLabel: string; children?: ReactNode }) {
  const [state, setState] = useState<State>('idle');
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href.split('#')[0] ?? window.location.href); setState('done'); } catch { setState('failed'); }
    window.setTimeout(() => setState('idle'), 2500);
  };
  return (
    <div className="ui-tools">
      {children}
      <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copyLabel}</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>{printLabel}</button>
      <span className="cap" role="status" aria-live="polite">{state === 'done' ? copiedLabel : state === 'failed' ? failedLabel : ''}</span>
    </div>
  );
}

'use client';
import { useState, useSyncExternalStore, type ReactNode } from 'react';

type State = 'idle' | 'done' | 'failed';

/** Browser capability, not a reactive store: the subscription is intentionally empty. */
const subscribe = () => () => {};
const canShareNow = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const canShareOnServer = () => false;

/**
 * Copy-link, print and an optional native share button. No share widgets and no
 * third-party calls (privacy page): the link goes to the clipboard or to the
 * browser/OS share sheet, nowhere else. The share button only appears when the
 * browser exposes the Web Share API (progressive enhancement).
 */
export function ArticleTools({
  copyLabel,
  copiedLabel,
  failedLabel,
  printLabel,
  shareLabel,
  children,
}: {
  copyLabel: string;
  copiedLabel: string;
  failedLabel: string;
  printLabel: string;
  shareLabel?: string;
  children?: ReactNode;
}) {
  const [state, setState] = useState<State>('idle');
  const canShare = useSyncExternalStore(subscribe, canShareNow, canShareOnServer);
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href.split('#')[0] ?? window.location.href); setState('done'); } catch { setState('failed'); }
    window.setTimeout(() => setState('idle'), 2500);
  };
  const share = async () => {
    try { await navigator.share({ title: document.title, url: window.location.href.split('#')[0] ?? window.location.href }); } catch { /* cancelled or unavailable: no state change */ }
  };
  return (
    <div className="ui-tools">
      {children}
      {shareLabel && canShare ? <button type="button" className="btn btn-ghost btn-sm" onClick={share}>{shareLabel}</button> : null}
      <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copyLabel}</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>{printLabel}</button>
      <span className="cap" role="status" aria-live="polite">{state === 'done' ? copiedLabel : state === 'failed' ? failedLabel : ''}</span>
    </div>
  );
}

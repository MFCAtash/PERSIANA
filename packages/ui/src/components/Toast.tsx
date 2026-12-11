'use client';

import { useEffect, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastProps {
  /** Short message (already localised). */
  message: ReactNode;
  /** Optional heading shown above the message. */
  title?: ReactNode;
  /** Semantic tone; `error` announces assertively. */
  tone?: ToastTone;
  /** Called when dismissed (button) or when `duration` elapses. */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button. */
  dismissLabel?: string;
  /** Auto-dismiss after N ms; `0` / omitted keeps it until dismissed. Errors should usually not auto-dismiss. */
  duration?: number;
  id?: string;
  className?: string;
}

/**
 * Toast — one transient announcement. `role="status"` (polite) for info /
 * success / warning, `role="alert"` (assertive) for error. A dismiss button is
 * always rendered so keyboard and screen-reader users can clear it. Render
 * inside `ToastRegion`; never block reading.
 */
export function Toast({ message, title, tone = 'info', onDismiss, dismissLabel = 'بستن', duration = 0, id, className }: ToastProps) {
  useEffect(() => {
    if (!duration || !onDismiss) return;
    const t = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(t);
  }, [duration, onDismiss]);

  return (
    <div id={id} className={cn('ui-toast', `ui-toast--${tone}`, className)} role={tone === 'error' ? 'alert' : 'status'} data-tone={tone}>
      {title ? <p className="ui-toast-title">{title}</p> : null}
      <div className="ui-toast-msg">{message}</div>
      {onDismiss ? (
        <button type="button" className="ui-toast-dismiss" aria-label={dismissLabel} onClick={onDismiss}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
        </button>
      ) : null}
    </div>
  );
}

export interface ToastRegionProps {
  /** Accessible name of the region (e.g. «اعلان‌ها» / "Notifications"). */
  label?: string;
  children?: ReactNode;
  /** Live-region politeness for plain content; individual `Toast`s carry their own roles. */
  className?: string;
}

/** Fixed overlay region for stacked toasts; `aria-live` lets nothing inside be missed. */
export function ToastRegion({ label = 'اعلان‌ها', children, className }: ToastRegionProps) {
  return (
    <div className={cn('ui-toast-region', className)} role="region" aria-label={label} aria-live="polite" aria-relevant="additions">
      {children}
    </div>
  );
}

import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export type CalloutTone = 'note' | 'info' | 'success' | 'warning' | 'error';

const ICONS: Record<CalloutTone, ReactNode> = {
  note: <path d="M4 12l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />,
  info: <><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M8 7.2v4.6M8 4.8h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
  success: <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />,
  warning: <><path d="M8 2.5l6 11H2z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M8 6.5v3M8 11.8h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
  error: <><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
};

export interface CalloutProps {
  /** Body of the callout. */
  children: ReactNode;
  /** Optional heading. */
  title?: ReactNode;
  tone?: CalloutTone;
  /** `note` (default) / `info` are `role="note"`; `warning` / `error` announce; `success` reports. */
  live?: boolean;
  className?: string;
}

/**
 * Callout — inline aside that draws attention without interrupting. Distinct
 * from `Note` (subtle plain aside) and `Toast` (transient floating
 * announcement). `warning` / `error` tones add `role="alert"` when `live`,
 * otherwise `role="note"`. Icon + colour are reinforced by the heading, never
 * colour alone; forced-colors keeps a border.
 */
export function Callout({ children, title, tone = 'note', live = false, className }: CalloutProps) {
  const urgent = live && (tone === 'warning' || tone === 'error');
  return (
    <aside className={cn('ui-callout', `ui-callout--${tone}`, className)} role={urgent ? 'alert' : 'note'} data-tone={tone}>
      <span className="ui-callout-icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16" focusable="false">{ICONS[tone]}</svg>
      </span>
      <div className="ui-callout-body">
        {title ? <p className="ui-callout-title">{title}</p> : null}
        <div className="ui-callout-msg">{children}</div>
      </div>
    </aside>
  );
}

'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface PopoverProps {
  /** Content of the trigger button. */
  trigger: ReactNode;
  /** Content shown inside the popover. */
  children: ReactNode;
  /** Accessible name of the popover region (falls back to `triggerLabel`). */
  label?: string;
  /** Accessible name of the trigger button (if `trigger` is not plain text). */
  triggerLabel?: string;
  /** `popover="auto"` (light dismiss + Escape, default) or `"manual"`. */
  mode?: 'auto' | 'manual';
  className?: string;
  panelClassName?: string;
  /** Trigger button type. */
  type?: 'button' | 'submit';
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Popover — non-modal anchored panel built on the native `popover` attribute:
 * light dismiss, Escape, focus return to the trigger and top-layer rendering
 * are browser-provided. Focus moves into the panel on open when nothing inside
 * is focused. Distinct from `Tooltip` (hint on hover/focus, no interaction) and
 * `Dialog` (modal blocking). Falls back to a rendered `<details>`-free hidden
 * panel only when `popover` is unsupported.
 */
export function Popover({ trigger, children, label, triggerLabel, mode = 'auto', className, panelClassName, type = 'button' }: PopoverProps) {
  const id = useId();
  const panelId = `${id}-panel`;
  const triggerId = `${id}-trigger`;
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState(false);
  useEffect(() => { setSupported('popover' in HTMLElement.prototype); }, []);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const active = document.activeElement;
    if (active && panel.contains(active)) return;
    const first = panel.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel).focus({ preventScroll: true });
  }, [open]);

  // Track native open state.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !supported) return;
    const onToggle = (e: Event) => {
      const newState = (e as Event & { newState?: string }).newState;
      setOpen(newState === 'open');
    };
    panel.addEventListener('toggle', onToggle);
    return () => panel.removeEventListener('toggle', onToggle);
  }, [supported]);

  const plainTrigger = typeof trigger === 'string' || typeof trigger === 'number' ? String(trigger) : undefined;

  return (
    <span className={cn('ui-popover-root', className)}>
      {supported ? (
        <button
          id={triggerId}
          type={type}
          className="ui-popover-trigger"
          // React 19: `popoverTarget` maps to `popovertarget`.
          popoverTarget={panelId}
          popoverTargetAction="toggle"
          aria-expanded={open}
          aria-controls={panelId}
          {...(triggerLabel ? { 'aria-label': triggerLabel } : {})}
        >
          {trigger}
        </button>
      ) : (
        <button
          id={triggerId}
          type={type}
          className="ui-popover-trigger"
          aria-expanded={open}
          aria-controls={panelId}
          {...(triggerLabel ? { 'aria-label': triggerLabel } : {})}
          onClick={() => setOpen((v) => !v)}
        >
          {trigger}
        </button>
      )}
      <div
        id={panelId}
        ref={panelRef}
        className={cn('ui-popover-panel', panelClassName)}
        role="dialog"
        aria-modal="false"
        aria-label={label ?? triggerLabel ?? plainTrigger}
        tabIndex={-1}
        {...(supported ? { popover: mode } : { hidden: !open })}
      >
        {children}
      </div>
    </span>
  );
}

'use client';
import { cloneElement, useCallback, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/tooltip.css';

export interface TooltipProps {
  content: string;
  /** Exactly one focusable element (button, link…). It receives aria-describedby. */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  placement?: 'top' | 'bottom';
  /** Hover delay in ms (focus shows immediately). */
  delay?: number;
}

/** Supplementary label (never the only name of a control). Shows on hover/focus, hides on blur/leave/Escape; the bubble is inside the hover area (WCAG 1.4.13). */
export function Tooltip({ content, children, placement = 'top', delay = 300 }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => { if (t.current) clearTimeout(t.current); t.current = null; };
  const show = useCallback((wait: number) => { clear(); t.current = setTimeout(() => setOpen(true), wait); }, []);
  const hide = useCallback(() => { clear(); setOpen(false); }, []);
  useEffect(() => clear, []);
  const prior = children.props['aria-describedby'];
  return (
    <span className="ui-tip" onMouseEnter={() => show(delay)} onMouseLeave={hide} onFocusCapture={() => show(0)} onBlurCapture={hide}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); hide(); } }}>
      {cloneElement(children, { 'aria-describedby': [prior, id].filter(Boolean).join(' ') })}
      <span id={id} role="tooltip" className={cn('ui-tip-bubble', `is-${placement}`)} data-open={open} hidden={!open}>{content}</span>
    </span>
  );
}

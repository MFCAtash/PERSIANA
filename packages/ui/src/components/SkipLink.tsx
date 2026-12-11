import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface SkipLinkProps {
  /** Fragment target id (with or without leading `#`). */
  target?: string;
  /** Visible label when focused. */
  label?: ReactNode;
  className?: string;
}

/**
 * SkipLink — first focusable element on a page; jumps past repeated navigation
 * to `target` (default `#main`). Visually hidden until focused; `:focus`
 * reveals it. Keep the target element with `id` + `tabIndex={-1}` if it is not
 * natively focusable. Do not combine with an app-level `.skip` link.
 */
export function SkipLink({ target = '#main', label = 'رفتن به محتوای اصلی', className }: SkipLinkProps) {
  const href = target.startsWith('#') ? target : `#${target}`;
  return (
    <a className={cn('skip', 'ui-skip-link', className)} href={href}>
      {label}
    </a>
  );
}

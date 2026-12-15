'use client';
import type { ReactElement } from 'react';
import { cn } from '@persiana/shared-utils';
import { Tooltip } from './Tooltip';
import '../styles/parts/kashi-tooltip.css';

export interface KashiTooltipProps {
  /** The glossary term (used as the trigger label when no child is given). */
  term: string;
  /** Short definition (plain text; the tooltip API takes a string). */
  definition: string;
  /** Optional existing focusable trigger. Receives aria-describedby. */
  children?: ReactElement<{ 'aria-describedby'?: string }>;
  placement?: 'top' | 'bottom';
  className?: string;
}

/**
 * «کاشی» — a glazed-tile glossary tooltip. Reuses the accessible Tooltip
 * (hover + focus, Escape, WCAG 1.4.13) and only re-skins the bubble.
 */
export function KashiTooltip({ term, definition, children, placement = 'top', className }: KashiTooltipProps) {
  return (
    <span className={cn('he-kashi', className)}>
      <Tooltip content={definition} placement={placement}>
        {children ?? (
          <button type="button" className="he-term">
            {term}
          </button>
        )}
      </Tooltip>
    </span>
  );
}

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/chahar-bagh-grid.css';

export interface ChaharBaghGridProps extends ComponentPropsWithoutRef<'div'> {
  /** four = Persian garden quadrants; two = twin axes; auto = fluid cards. */
  variant?: 'four' | 'two' | 'auto';
  /** Draw the central water channel (decorative). */
  channels?: boolean;
}

/**
 * «چهارباغ» — a layout grid with the two water axes of a Persian garden.
 * The channels are pseudo-elements (no extra DOM); children stay above them.
 */
export function ChaharBaghGrid({ variant = 'auto', channels = true, className, children, ...rest }: ChaharBaghGridProps) {
  return (
    <div className={cn('he-chahar', className)} data-variant={variant} data-channels={channels ? 'true' : 'false'} {...rest}>
      {children}
    </div>
  );
}

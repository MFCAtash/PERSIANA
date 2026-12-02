import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import { RosetteLoader } from '../signature/RosetteLoader';
import { buttonClass } from './primitives';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  /** Shows the rosette spinner, sets aria-busy, blocks clicks; the label stays (never removed). */
  loading?: boolean;
  loadingLabel?: string;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, loadingLabel, iconStart, iconEnd, fullWidth, className, children, onClick, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonClass({ variant, size }), loading && 'is-loading', fullWidth && 'ui-block', className)}
      aria-busy={loading || undefined}
      onClick={(e) => { if (loading) { e.preventDefault(); return; } onClick?.(e); }}
      {...rest}
    >
      {loading ? <RosetteLoader label={loadingLabel ?? ''} size={18} decorative={!loadingLabel} /> : iconStart}
      <span>{children}</span>
      {iconEnd}
    </button>
  );
});

'use client';
import { useId } from 'react';
import { cn } from '@persiana/shared-utils';
import { circlePath, diamondPath, rosettePath, steppedMerlonPath } from '../lib/geometry';
import { cssId } from '../hooks';

export type FriezeVariant = 'stepped' | 'rosette-chain' | 'pearl';

/** Pure: tile width and path data for one repeat of the frieze (height = 24). */
export function friezeTile(variant: FriezeVariant): { w: number; d: string } {
  if (variant === 'stepped') return { w: 32, d: steppedMerlonPath(4, 20, { steps: 3, sw: 4, sh: 4 }) };
  if (variant === 'pearl') return { w: 20, d: circlePath(10, 12, 3.4) + circlePath(0, 12, 1.4) + circlePath(20, 12, 1.4) };
  return { w: 40, d: rosettePath(12, 12, { petals: 8, r0: 1.5, R: 9, w: 3 }) + diamondPath(30, 12, 3) };
}

/** Horizontal repeating band inspired by Apadana reliefs. Decorative; height in px. */
export function FriezeStrip({ variant = 'stepped', height = 24, className }: { variant?: FriezeVariant; height?: number; className?: string }) {
  const id = `fz-${cssId(useId())}`;
  const { w, d } = friezeTile(variant);
  return (
    <svg className={cn('ui-frieze', className)} data-sig="frieze" data-variant={variant} aria-hidden="true" focusable="false" width="100%" height={height}
      style={{ color: 'var(--color-ornament-primary)', opacity: 'var(--ornament-opacity-frieze)' }}>
      <defs><pattern id={id} width={w} height={24} patternUnits="userSpaceOnUse"><path d={d} fill="currentColor" /></pattern></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

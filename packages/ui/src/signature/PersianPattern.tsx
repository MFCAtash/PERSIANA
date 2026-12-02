'use client';
import { useId, type CSSProperties } from 'react';
import { cn } from '@persiana/shared-utils';
import { circlePath, diamondPath, f, rosettePath, starPath } from '../lib/geometry';
import { cssId } from '../hooks';

export interface PersianPatternProps {
  /** 'star' = girih-style {n/k} star with ring; 'rosette' = petal rosette field. */
  variant?: 'star' | 'rosette';
  /** Number of tips / petals (6–16). Default 8 (khatam). */
  points?: number;
  /** Star step k (2 = classic). Ignored for rosette. */
  step?: number;
  /** Tile edge in px. */
  scale?: number;
  /** Line width in px (hairline 1, regular 1.5, fine 2). */
  strokeWidth?: number;
  /** 0–1; default reads --ornament-opacity-pattern. */
  opacity?: number;
  /** Any CSS colour; default is the themed ornament token. */
  color?: string;
  /** Rotation of the whole tile in degrees. */
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}

export const clampPoints = (n: number): number => Math.min(16, Math.max(6, Math.round(n)));

/** Pure: path data for one square tile of side `scale` (testable without DOM). */
export function patternTilePaths({ variant = 'star', points = 8, step = 2, scale = 96 }: Pick<PersianPatternProps, 'variant' | 'points' | 'step' | 'scale'>): { main: string; ring: string; corners: string } {
  const n = clampPoints(points);
  const c = scale / 2;
  const R = scale * 0.44;
  const k = Math.min(Math.max(2, Math.round(step)), Math.floor((n - 1) / 2));
  const main = variant === 'rosette' ? rosettePath(c, c, { petals: n, r0: scale * 0.06, R, w: scale * 0.1 }) : starPath(c, c, R, n, k, -90);
  const ring = circlePath(c, c, variant === 'rosette' ? scale * 0.1 : R * 0.42);
  const d = scale * 0.07;
  const corners = [[0, 0], [scale, 0], [0, scale], [scale, scale]].map(([x, y]) => diamondPath(x as number, y as number, d)).join('') + diamondPath(c, 0, d * 0.7) + diamondPath(c, scale, d * 0.7) + diamondPath(0, c, d * 0.7) + diamondPath(scale, c, d * 0.7);
  return { main, ring, corners };
}

/** Parametric, code-generated geometric field. Decorative (aria-hidden). Counts as one "signature" element (max 3/page). */
export function PersianPattern({ variant = 'star', points = 8, step = 2, scale = 96, strokeWidth = 1, opacity, color, rotate = 0, className, style }: PersianPatternProps) {
  const id = `pp-${cssId(useId())}`;
  const { main, ring, corners } = patternTilePaths({ variant, points, step, scale });
  return (
    <svg className={cn('ui-pattern', className)} data-sig="pattern" aria-hidden="true" focusable="false" width="100%" height="100%" preserveAspectRatio="none"
      style={{ color: color ?? 'var(--color-ornament-primary)', opacity: opacity ?? 'var(--ornament-opacity-pattern)', ...style }}>
      <defs>
        <pattern id={id} width={scale} height={scale} patternUnits="userSpaceOnUse" patternTransform={`rotate(${f(rotate)})`}>
          <g fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke">
            <path d={main} /><path d={ring} /><path d={corners} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

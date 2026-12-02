import { cn } from '@persiana/shared-utils';
import { diamondPath, rosettePath, steppedMerlonPath } from '../lib/geometry';

export type DividerVariant = 'stepped' | 'rosette' | 'line';
const W = 560;
const H = 24;

/** Inline, themeable divider (currentColor = --color-ornament-primary). Decorative. */
export function OrnamentalDivider({ variant = 'rosette', className }: { variant?: DividerVariant; className?: string }) {
  const cx = W / 2;
  const cy = H / 2;
  let centre: string;
  let gap: number;
  if (variant === 'stepped') { centre = steppedMerlonPath(cx - 12, cy + 6, { steps: 3, sw: 4, sh: 4 }); gap = 24; }
  else if (variant === 'rosette') { centre = rosettePath(cx, cy, { petals: 8, r0: 2, R: 10, w: 3.2 }) + diamondPath(cx - 20, cy, 2.5) + diamondPath(cx + 20, cy, 2.5); gap = 32; }
  else { centre = diamondPath(cx, cy, 3); gap = 10; }
  return (
    <svg className={cn('ui-divider', className)} data-sig="divider" data-variant={variant} aria-hidden="true" focusable="false" viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="xMidYMid meet" style={{ color: 'var(--color-ornament-primary)' }}>
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <line x1="0" y1={cy} x2={cx - gap} y2={cy} /><line x1={cx + gap} y1={cy} x2={W} y2={cy} />
      </g>
      <path d={centre} fill="currentColor" fillOpacity={variant === 'line' ? 1 : 0.9} />
    </svg>
  );
}

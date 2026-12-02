import { cn } from '@persiana/shared-utils';
import { rosettePath } from '../lib/geometry';

/** Slow-turning rosette spinner. role=status with a text label; rotation is removed under prefers-reduced-motion (CSS). */
export function RosetteLoader({ label, size = 32, decorative = false, className }: { label: string; size?: number; decorative?: boolean; className?: string }) {
  const svg = (
    <svg className="ui-rosette-svg" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={rosettePath(16, 16, { petals: 8, r0: 2, R: 14, w: 4.2 })} fill="currentColor" fillOpacity="0.9" />
    </svg>
  );
  if (decorative) return <span className={cn('ui-rosette', className)} data-sig="loader" aria-hidden="true">{svg}</span>;
  return <span className={cn('ui-rosette', className)} data-sig="loader" role="status">{svg}<span className="ui-vh">{label}</span></span>;
}

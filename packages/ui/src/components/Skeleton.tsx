import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/ui-skel.css';
import '../styles/parts/ui-card.css';

export interface SkeletonProps { variant?: 'line' | 'block' | 'circle'; width?: CSSProperties['width']; height?: CSSProperties['height']; className?: string }
/** Placeholder shape. Decorative: wrap groups in <SkeletonGroup label="…"> so assistive tech hears one "loading" status. */
export function Skeleton({ variant = 'line', width, height, className }: SkeletonProps) {
  return <span aria-hidden="true" className={cn('ui-skel', `ui-skel-${variant}`, className)} style={{ width, height }} />;
}

export function SkeletonGroup({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={cn('ui-skel-group', className)} role="status" aria-busy="true" aria-label={label}>{children}</div>;
}

/** Ready-made card placeholder matching <Card>. */
export function CardSkeleton({ label }: { label: string }) {
  return (
    <SkeletonGroup label={label} className="ui-card">
      <Skeleton variant="block" height={150} />
      <div className="ui-card-body"><Skeleton width="70%" height={18} /><Skeleton width="45%" /><Skeleton width="90%" /></div>
    </SkeletonGroup>
  );
}

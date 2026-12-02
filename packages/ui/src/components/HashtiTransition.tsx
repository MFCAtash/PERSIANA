'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface HashtiTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * «هشتی» (M-07) — a gentle vestibule opening around newly mounted content.
 * Content is visible by default; the octagonal clip animation only runs after
 * mount and only under `prefers-reduced-motion: no-preference`. It never gates LCP.
 */
export function HashtiTransition({ children, className }: HashtiTransitionProps) {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const enter = () => setEntered(true);
    const hasRaf = typeof window.requestAnimationFrame === 'function';
    const id = hasRaf ? window.requestAnimationFrame(enter) : window.setTimeout(enter, 0);
    return () => {
      if (hasRaf) window.cancelAnimationFrame(id);
      else window.clearTimeout(id);
    };
  }, []);
  return (
    <div className={cn('he-hashti', className)} data-he-in={entered ? 'true' : 'false'}>
      {children}
    </div>
  );
}

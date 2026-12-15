'use client';
import { useEffect, useRef } from 'react';
import { cn } from '@persiana/shared-utils';
import '../styles/parts/badgir-progress.css';

export interface BadgirProgressProps {
  className?: string;
  /** If set, the bar becomes a labelled progressbar; omit for pure decoration. */
  label?: string;
}

/**
 * «بادگیر» — reading progress drawn as a windcatcher's airflow.
 * rAF-throttled, passive listener, fixed position (no layout shift), CSS scaleX only.
 * Decorative by default; pass `label` for a real progressbar.
 */
export function BadgirProgress({ className, label }: BadgirProgressProps) {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const raf = (cb: FrameRequestCallback) =>
      typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(cb) : window.setTimeout(() => cb(Date.now()), 16);
    const caf = (id: number) => {
      if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(id);
      else window.clearTimeout(id);
    };
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
      fill.current?.style.setProperty('--he-progress', String(ratio));
      if (root.current && label) root.current.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    };
    const request = () => {
      if (frame) return;
      frame = raf(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      if (frame) caf(frame);
    };
  }, [label]);

  return (
    <div
      ref={root}
      className={cn('he-badgir', className)}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? 0 : undefined}
    >
      <span ref={fill} className="he-badgir-fill" />
    </div>
  );
}

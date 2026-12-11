import type { ReactNode } from 'react';

/** ReadingProgress — gold scroll progress bar, CSS scroll-timeline with fallback. */
export function ReadingProgress() {
  return <div className="rp" aria-hidden="true" />;
}

/** PullQuote — magazine pull quote with mark. */
export function PullQuote({ children, cite }: { children: string; cite?: string }) {
  return (
    <blockquote className="ds-pull">
      <span className="ds-pull-mark" aria-hidden="true">«</span>
      <p>{children}</p>
      {cite ? <cite className="ds-pull-cite">{cite}</cite> : null}
    </blockquote>
  );
}

/** Seal — round wax-seal wrapper around any mark. */
export function Seal({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <span className="ds-seal" aria-label={label} role={label ? 'img' : undefined}>
      <span className="ds-seal-inner">{children}</span>
    </span>
  );
}

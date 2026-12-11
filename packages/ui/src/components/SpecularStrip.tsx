import type { CSSProperties, ReactNode } from 'react';

export interface SpecularStripProps {
  children: ReactNode;
  label?: string;
  className?: string;
}

/** Horizontal scroll-snap rail with hidden scrollbar and edge fade. */
export function SpecularStrip({ children, label, className = '' }: SpecularStripProps) {
  return (
    <div className={`ds-strip${className ? ` ${className}` : ''}`} role="list" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

export interface SpecularItemProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function SpecularItem({ children, className = '', style }: SpecularItemProps) {
  return (
    <div className={`ds-strip-item${className ? ` ${className}` : ''}`} role="listitem" style={style}>
      {children}
    </div>
  );
}

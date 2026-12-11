'use client';

import type { CSSProperties, FocusEvent, PointerEvent, ReactNode } from 'react';

export interface HaloCardProps {
  title?: ReactNode;
  kicker?: ReactNode;
  children?: ReactNode;
  href?: string;
  glass?: boolean;
  museum?: boolean;
  focusable?: boolean;
  className?: string;
  style?: CSSProperties;
}

function moveHalo(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
  const deg = (Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2) * 180) / Math.PI + 90;
  el.style.setProperty('--mx', `${x}%`);
  el.style.setProperty('--my', `${y}%`);
  el.style.setProperty('--mxdeg', `${deg}deg`);
}

function centerHalo(event: FocusEvent<HTMLElement> | PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  el.style.setProperty('--mx', '50%');
  el.style.setProperty('--my', '50%');
  el.style.setProperty('--mxdeg', '0deg');
}

/**
 * HaloCard — a surface with a pointer-reactive halo, conic rim and optional
 * frosted glass. The effect is decorative; focus gives keyboard users a centred
 * halo and the card keeps its normal reading order.
 */
export function HaloCard({
  title,
  kicker,
  children,
  href,
  glass = false,
  museum = false,
  focusable = false,
  className = '',
  style,
}: HaloCardProps) {
  const inner = (
    <>
      <span className="ds-halo" aria-hidden="true" />
      <span className="ds-rim" aria-hidden="true" />
      {kicker ? <span className="ds-kicker">{kicker}</span> : null}
      {title ? <h3 className="ds-halo-title">{title}</h3> : null}
      <div className="ds-halo-body">{children}</div>
    </>
  );

  const cls = `ds-halo-card${glass ? ' is-glass' : ''}${museum ? ' is-museum' : ''}${focusable ? ' is-focusable' : ''}${className ? ` ${className}` : ''}`;
  const handlers = {
    onPointerMove: moveHalo,
    onPointerLeave: centerHalo,
    onFocus: focusable ? centerHalo : undefined,
    onBlur: focusable ? centerHalo : undefined,
    tabIndex: focusable ? 0 : undefined,
  };

  if (href) {
    return (
      <a className={cls} href={href} style={style} {...handlers}>
        {inner}
      </a>
    );
  }
  return (
    <div className={cls} style={style} role={focusable ? 'group' : undefined} {...handlers}>
      {inner}
    </div>
  );
}

'use client';

import type { CSSProperties, FocusEvent, PointerEvent, ReactNode } from 'react';

export interface LightFrameProps {
  children: ReactNode;
  /** Floor reflection (CSS `box-reflect`; unsupported browsers keep the flat image). */
  reflect?: boolean;
  /** Film-grain overlay from an inline SVG noise tile. */
  grain?: boolean;
  /** Dimmed “museum night” treatment for low-light exhibition pages. */
  museum?: boolean;
  /** Add one keyboard tab stop so the halo can be explored without a pointer. */
  focusable?: boolean;
  /** Accessible name for the focusable media frame. */
  label?: string;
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
  el.style.setProperty('--my', '42%');
  el.style.setProperty('--mxdeg', '0deg');
}

/**
 * LightFrame — one media frame with a double halo, conic rim, one-shot glint,
 * optional floor reflection, film grain and a dimmed museum variant.
 *
 * Pointer movement only updates CSS variables (no React render, no layout
 * shift). Keyboard users get the same centred halo by tabbing to the frame.
 */
export function LightFrame({
  children,
  reflect = true,
  grain = true,
  museum = false,
  focusable = false,
  label,
  className = '',
  style,
}: LightFrameProps) {
  const cls = `ds-frame${reflect ? ' has-reflect' : ''}${grain ? ' has-grain' : ''}${museum ? ' is-museum' : ''}${focusable ? ' is-focusable' : ''}${className ? ` ${className}` : ''}`;

  return (
    <figure
      className={cls}
      style={style}
      tabIndex={focusable ? 0 : undefined}
      role={focusable ? 'group' : undefined}
      aria-label={focusable ? label : undefined}
      onPointerMove={moveHalo}
      onPointerLeave={centerHalo}
      onFocus={focusable ? centerHalo : undefined}
      onBlur={focusable ? centerHalo : undefined}
    >
      <span className="ds-frame-halo ds-frame-halo--inner" aria-hidden="true" />
      <span className="ds-frame-halo ds-frame-halo--outer" aria-hidden="true" />
      <span className="ds-frame-rim" aria-hidden="true" />
      <span className="ds-frame-glint" aria-hidden="true" />
      <span className="ds-frame-inner">{children}</span>
      <span className="ds-frame-grain" aria-hidden="true" />
    </figure>
  );
}

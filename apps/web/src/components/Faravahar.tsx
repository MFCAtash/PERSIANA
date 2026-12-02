import type { CSSProperties } from 'react';

/**
 * Faravahar — the winged royal emblem of ancient Iran, redrawn as a compact,
 * symmetric vector mark. Every colour derives from `currentColor`, so the mark
 * follows the active theme's accent (gold in Most versions, bronze on light ones).
 * Gradients and the halo give it the requested embossed, luminous finish.
 */
export function Faravahar({
  idPrefix = 'fv',
  className,
  title,
  glow = true,
  animated = false,
  style,
}: {
  /** Must be unique per rendered instance so gradient/halo IDs never collide. */
  idPrefix?: string;
  className?: string;
  title?: string;
  glow?: boolean;
  animated?: boolean;
  style?: CSSProperties;
}) {
  const gold = `${idPrefix}-gold`;
  const halo = `${idPrefix}-halo`;
  const feather = `${idPrefix}-feather`;
  const wing = `${idPrefix}-wing`;

  const stop = (mix: string): CSSProperties => ({ stopColor: `color-mix(in srgb, currentColor ${mix})` });

  return (
    <svg
      viewBox="0 0 128 128"
      className={className}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      data-faravahar=""
      data-glow={glow ? '' : undefined}
      data-animated={animated ? '' : undefined}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" style={stop('55%, white)')} />
          <stop offset="0.42" style={stop('100%, transparent)')} />
          <stop offset="1" style={stop('72%, black)')} />
        </linearGradient>
        <radialGradient id={halo} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.25" style={{ stopColor: 'currentColor', stopOpacity: 0.28 }} />
          <stop offset="0.7" style={{ stopColor: 'currentColor', stopOpacity: 0.08 }} />
          <stop offset="1" style={{ stopColor: 'currentColor', stopOpacity: 0 }} />
        </radialGradient>
        <path id={feather} d="M0 0C13-8 31-13 49-10 39-2 18 5 0 0Z" />
        <g id={wing}>
          <g transform="translate(62 46)">
            <use href={`#${feather}`} transform="rotate(-34) scale(.72)" />
            <use href={`#${feather}`} transform="rotate(-26) scale(.82)" />
            <use href={`#${feather}`} transform="rotate(-18) scale(.92)" />
            <use href={`#${feather}`} transform="rotate(-10) scale(1)" />
            <use href={`#${feather}`} transform="rotate(-2) scale(.96)" />
            <use href={`#${feather}`} transform="translate(2 8) rotate(8) scale(.84)" />
            <use href={`#${feather}`} transform="translate(3 9) rotate(0) scale(.78)" />
            <use href={`#${feather}`} transform="translate(4 16) rotate(16) scale(.66)" />
          </g>
        </g>
      </defs>

      {/* halo and the disc of kingship behind the head */}
      <circle cx="64" cy="45" r="52" fill={`url(#${halo})`} />
      <circle cx="64" cy="30" r="18" fill="none" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.4" />
      <circle cx="64" cy="30" r="13" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.8" />

      {/* the two feathered wings, mirrored around the vertical axis */}
      <g fill={`url(#${gold})`} stroke="currentColor" strokeOpacity="0.32" strokeWidth="0.7" strokeLinejoin="round">
        <use href={`#${wing}`} />
        <use href={`#${wing}`} transform="translate(128 0) scale(-1 1)" />
      </g>

      {/* crown: three points, the classic royal headdress */}
      <path d="M54 27 55 11 64 20 73 11 74 27Z" fill={`url(#${gold})`} stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.8" strokeLinejoin="round" />
      <circle cx="64" cy="9" r="1.8" fill="currentColor" />

      {/* head and torso */}
      <circle cx="64" cy="30" r="7.4" fill={`url(#${gold})`} stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.8" />
      <path d="M57 38C53 46 55 55 60 64H68C73 55 75 46 71 38C68 41 60 41 57 38Z" fill={`url(#${gold})`} stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.8" />

      {/* arms presenting the ring — a reference to the faravahar's hand and disc */}
      <path d="M56 43C49 48 49 57 58 56M72 43C79 48 79 57 70 56" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="64" cy="54" r="5.4" fill="none" stroke={`url(#${gold})`} strokeWidth="2.4" />

      {/* the three tail plumes */}
      <g fill={`url(#${gold})`} stroke="currentColor" strokeOpacity="0.35" strokeWidth="0.7">
        <path d="M62 62C57 74 55 87 59 101C63 92 65 78 65 66Z" />
        <path d="M64 63C64 76 64 90 64 104C66 90 66 76 66 63Z" />
        <path d="M66 62C71 74 73 87 69 101C65 92 63 78 63 66Z" />
      </g>
    </svg>
  );
}

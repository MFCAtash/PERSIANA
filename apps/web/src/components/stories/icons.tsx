import type { SVGProps } from 'react';

/** Small, dependency-free icon set for the Stories UI. All icons inherit currentColor. */
type P = SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  viewBox: '0 0 24 24',
  width: 22,
  height: 22,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  focusable: 'false' as const,
  'aria-hidden': true,
  ...props,
});

export const IconPlay = (p: P) => (
  <svg {...base(p)} fill="currentColor" stroke="none"><path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.2-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2Z" /></svg>
);
export const IconPause = (p: P) => (
  <svg {...base(p)} fill="currentColor" stroke="none"><rect x="6" y="4.5" width="4" height="15" rx="1" /><rect x="14" y="4.5" width="4" height="15" rx="1" /></svg>
);
export const IconReplay = (p: P) => (
  <svg {...base(p)}><path d="M4 5v5h5" /><path d="M4.6 10a8 8 0 1 1 1.7 6.1" /></svg>
);
export const IconVolume = (p: P) => (
  <svg {...base(p)}><path d="M4 9v6h3.5L12 19V5L7.5 9H4Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18 6a8.5 8.5 0 0 1 0 12" /></svg>
);
export const IconMute = (p: P) => (
  <svg {...base(p)}><path d="M4 9v6h3.5L12 19V5L7.5 9H4Z" /><path d="m16 9 5 6M21 9l-5 6" /></svg>
);
export const IconBack10 = (p: P) => (
  <svg {...base(p)}><path d="M4 5v5h5" /><path d="M4.6 10a8 8 0 1 1 1.7 6.1" /><text x="12" y="15.5" textAnchor="middle" fontSize="6.4" fill="currentColor" stroke="none" fontFamily="inherit">10</text></svg>
);
export const IconForward10 = (p: P) => (
  <svg {...base(p)}><path d="M20 5v5h-5" /><path d="M19.4 10a8 8 0 1 0-1.7 6.1" /><text x="12" y="15.5" textAnchor="middle" fontSize="6.4" fill="currentColor" stroke="none" fontFamily="inherit">10</text></svg>
);
export const IconFullscreen = (p: P) => (
  <svg {...base(p)}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
);
export const IconExitFullscreen = (p: P) => (
  <svg {...base(p)}><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
);
export const IconCinema = (p: P) => (
  <svg {...base(p)}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 10h2M15 10h2M7 14h2M15 14h2" /></svg>
);
export const IconPip = (p: P) => (
  <svg {...base(p)}><rect x="3" y="5" width="18" height="14" rx="2" /><rect x="12.5" y="11.5" width="7" height="6" rx="1" fill="currentColor" stroke="none" /></svg>
);
export const IconSettings = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V20h-3v-.09A1.7 1.7 0 0 0 10.7 18.4a1.7 1.7 0 0 0-1.87.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7.05 14.7 1.7 1.7 0 0 0 5.5 13.68H5v-3h.5A1.7 1.7 0 0 0 7.05 9.65a1.7 1.7 0 0 0-.34-1.87l-.06-.06 2.12-2.12.06.06a1.7 1.7 0 0 0 1.87.34A1.7 1.7 0 0 0 11.73 4.5V4h3v.5a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06 2.12 2.12-.06.06a1.7 1.7 0 0 0-.34 1.87 1.7 1.7 0 0 0 1.56 1.03H21v3h-.5A1.7 1.7 0 0 0 19.4 15Z" /></svg>
);
export const IconCheck = (p: P) => (
  <svg {...base(p)}><path d="m4.5 12.5 5 5 10-11" /></svg>
);
export const IconHeart = (p: P) => (
  <svg {...base(p)}><path d="M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z" /></svg>
);
export const IconShare = (p: P) => (
  <svg {...base(p)}><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></svg>
);
export const IconLink = (p: P) => (
  <svg {...base(p)}><path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 1 0-5.7-5.7L11.5 6.3" /><path d="M14 10.5a4 4 0 0 0-5.7 0L5.5 13.3a4 4 0 1 0 5.7 5.7l1.3-1.3" /></svg>
);
export const IconClock = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const IconNext = (p: P) => (
  <svg {...base(p)}><path d="m6 5 9 7-9 7V5Z" fill="currentColor" stroke="none" /><path d="M18 5v14" /></svg>
);
export const IconPrev = (p: P) => (
  <svg {...base(p)}><path d="m18 5-9 7 9 7V5Z" fill="currentColor" stroke="none" /><path d="M6 5v14" /></svg>
);
export const IconClose = (p: P) => (
  <svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconSearch = (p: P) => (
  <svg {...base(p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 4.5 4.5" /></svg>
);
export const IconGrid = (p: P) => (
  <svg {...base(p)}><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></svg>
);
export const IconList = (p: P) => (
  <svg {...base(p)}><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" fill="currentColor" /><circle cx="4" cy="12" r="1" fill="currentColor" /><circle cx="4" cy="18" r="1" fill="currentColor" /></svg>
);
export const IconBookmark = (p: P) => (
  <svg {...base(p)}><path d="M6.5 4h11v16l-5.5-4-5.5 4V4Z" /></svg>
);
export const IconHistory = (p: P) => (
  <svg {...base(p)}><path d="M4 5v5h5" /><path d="M4.6 10A8 8 0 1 1 6 16.4" /><path d="M12 8v4.4l3 1.8" /></svg>
);
export const IconArrow = (p: P) => (
  <svg {...base(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconInfo = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.2" /></svg>
);
export const IconSparkle = (p: P) => (
  <svg {...base(p)}><path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" /></svg>
);

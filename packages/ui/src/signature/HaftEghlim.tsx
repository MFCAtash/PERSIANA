import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import {
  circlePath,
  diamondPath,
  f,
  polar,
  rosettePath,
  starPath,
  steppedMerlonPath,
} from '../lib/geometry';

/**
 * Haft-Eghlim v2 · «باغِ SVG» — twelve pure geometry ornaments.
 *
 * Rules (same as PersianPattern / OrnamentalDivider):
 *  · no DOM measurement, deterministic output → SSR and client render identically;
 *  · `currentColor` only, so every maqam themes them without extra CSS;
 *  · decorative by default: aria-hidden + focusable="false";
 *  · `counted` opts a single instance into the "max 3 signature elements per page"
 *    budget (data-sig). Everything else stays uncounted.
 */
export interface OrnamentProps {
  className?: string;
  /** CSS size; number = px. Default is fluid (100% of the slot, height auto). */
  size?: number | string;
  /** Stroke width in px (viewBox units are 1:1 for most ornaments). */
  strokeWidth?: number;
  /** primary (gold) · secondary (turquoise/henna) · subtle */
  tone?: 'primary' | 'secondary' | 'subtle';
  /** Add data-sig for the per-page signature budget. Default false. */
  counted?: boolean;
  /** Optional accessible title. Omit for pure decoration (the default). */
  title?: string;
}

interface FrameProps extends OrnamentProps {
  viewBox: string;
  children: ReactNode;
  /** Fill the whole slot width (default) or sit inline with text. */
  inline?: boolean;
}

function Frame({ viewBox, children, className, size, tone = 'primary', counted = false, title, inline = false }: FrameProps) {
  const style = (size === undefined ? undefined : { '--he-orn-size': typeof size === 'number' ? `${size}px` : size }) as CSSProperties | undefined;
  return (
    <svg
      className={cn('he-orn', inline && 'he-orn-inline', className)}
      data-tone={tone}
      data-sized={size === undefined ? undefined : 'true'}
      data-sig={counted ? 'haft-ornament' : undefined}
      style={style}
      viewBox={viewBox}
      width="100%"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

const sw = (v?: number) => v ?? 1.5;

/* 01 · شمسه — sunburst medallion. Section opener, signature mark. */
export function Shamsa(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const petals = rosettePath(100, 100, { petals: 24, r0: 26, R: 84, w: 9 });
  const inner = rosettePath(100, 100, { petals: 12, r0: 8, R: 42, w: 12, rot: -90 });
  const dots = Array.from({ length: 8 }, (_, i) => {
    const [x, y] = polar(100, 100, 68, 22.5 + i * 45);
    return <circle key={i} cx={f(x)} cy={f(y)} r="2.4" fill="currentColor" stroke="none" opacity="0.7" />;
  });
  return (
    <Frame viewBox="0 0 200 200" {...props}>
      <circle cx="100" cy="100" r="94" strokeWidth={w * 0.7} strokeDasharray="2 6" opacity="0.55" />
      <circle cx="100" cy="100" r="88" strokeWidth={w} />
      <path d={petals} strokeWidth={w * 0.8} opacity="0.85" />
      <circle cx="100" cy="100" r="52" strokeWidth={w * 0.8} opacity="0.7" />
      <path d={inner} strokeWidth={w * 0.9} />
      <path d={starPath(100, 100, 28, 12, 3)} strokeWidth={w * 0.7} opacity="0.8" />
      <circle cx="100" cy="100" r="5" fill="currentColor" stroke="none" />
      {dots}
    </Frame>
  );
}

/* 02 · گره — girih star {n/k} with ring. 8, 10 and 12 tips are the classics. */
export function GerehStar({ n = 8, k = 2, ...props }: OrnamentProps & { n?: 6 | 8 | 10 | 12 | 16; k?: number }) {
  const w = sw(props.strokeWidth);
  const safeK = Math.max(2, Math.min(k, Math.floor((n - 1) / 2)));
  const ring = Array.from({ length: n }, (_, i) => {
    const [x, y] = polar(100, 100, 76, (360 / n) * i);
    return <circle key={i} cx={f(x)} cy={f(y)} r="3" fill="currentColor" stroke="none" opacity="0.65" />;
  });
  return (
    <Frame viewBox="0 0 200 200" {...props}>
      <path d={starPath(100, 100, 88, n, safeK)} strokeWidth={w} />
      <circle cx="100" cy="100" r="68" strokeWidth={w * 0.7} opacity="0.6" />
      <path d={starPath(100, 100, 52, n, safeK, 180 / n)} strokeWidth={w * 0.7} opacity="0.85" />
      <path d={starPath(100, 100, 26, n, safeK)} strokeWidth={w * 0.8} />
      {ring}
    </Frame>
  );
}

/* 03 · اسلیمی — symmetrical tendril scroll with leaves. Soft separators. */
export function EslimiTendril(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const leaf = (x: number, y: number, deg: number, s: number) => {
    const [x1, y1] = polar(x, y, s, deg - 24);
    const [x2, y2] = polar(x, y, s * 1.6, deg);
    const [x3, y3] = polar(x, y, s, deg + 24);
    return `M${f(x)} ${f(y)}Q${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)}Q${f(x3)} ${f(y3)} ${f(x)} ${f(y)}Z`;
  };
  return (
    <Frame viewBox="0 0 200 120" {...props}>
      <path d="M8 60C34 8 74 6 100 48C124 88 158 96 192 52" strokeWidth={w} />
      <path d="M8 60C34 112 74 114 100 72C124 32 158 24 192 68" strokeWidth={w} />
      <path d={leaf(52, 34, -58, 11)} strokeWidth={w * 0.7} opacity="0.8" />
      <path d={leaf(148, 86, 122, 11)} strokeWidth={w * 0.7} opacity="0.8" />
      <path d={leaf(50, 88, 58, 10)} strokeWidth={w * 0.7} opacity="0.8" />
      <path d={leaf(150, 34, -122, 10)} strokeWidth={w * 0.7} opacity="0.8" />
      <circle cx="100" cy="60" r="5" fill="currentColor" stroke="none" opacity="0.8" />
      <circle cx="24" cy="60" r="2.5" fill="currentColor" stroke="none" opacity="0.6" />
      <circle cx="176" cy="60" r="2.5" fill="currentColor" stroke="none" opacity="0.6" />
    </Frame>
  );
}

/* 04 · کاربندی — ceiling web: ribs + concentric arcs. Architecture chapter. */
export function KarbandiWeb(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const ribs = Array.from({ length: 9 }, (_, i) => {
    const x = 20 + i * 20;
    return <path key={i} d={`M100 10Q${f(100 + (x - 100) * 0.35)} 58 ${x} 110`} strokeWidth={w * 0.65} opacity="0.75" />;
  });
  const arcs = Array.from({ length: 5 }, (_, i) => {
    const rx = 22 + i * 17;
    const ry = 8 + i * 13;
    return <path key={i} d={`M${f(100 - rx)} 110A${f(rx)} ${f(ry)} 0 0 1 ${f(100 + rx)} 110`} strokeWidth={w * 0.7} opacity="0.6" />;
  });
  return (
    <Frame viewBox="0 0 200 120" {...props}>
      <path d="M12 110H188" strokeWidth={w} />
      {arcs}
      {ribs}
      <circle cx="100" cy="10" r="3" fill="currentColor" stroke="none" />
      <path d="M84 116H116" strokeWidth={w * 1.6} opacity="0.8" />
    </Frame>
  );
}

/* 05 · مقرنس — stepped cascade of pointed niches. Steppers, staged reveals. */
export function MuqarnasCascade(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const rows = Array.from({ length: 4 }, (_, row) => {
    const y = 28 + row * 26;
    const cells = 5;
    const wCell = 160 / cells;
    const offset = row % 2 === 0 ? 0 : wCell / 2;
    return Array.from({ length: cells }, (_, col) => {
      const x = 20 + offset + col * wCell;
      return (
        <path
          key={`${row}-${col}`}
          d={`M${f(x)} ${f(y + 20)}Q${f(x)} ${f(y + 6)} ${f(x + wCell / 2)} ${f(y)}Q${f(x + wCell)} ${f(y + 6)} ${f(x + wCell)} ${f(y + 20)}`}
          strokeWidth={w * 0.7}
          opacity={0.55 + row * 0.1}
        />
      );
    });
  });
  return (
    <Frame viewBox="0 0 200 140" {...props}>
      {rows}
      <path d="M20 24H180" strokeWidth={w} />
      <path d="M20 128H180" strokeWidth={w} />
      <path d="M100 24V10" strokeWidth={w * 0.8} />
      <circle cx="100" cy="8" r="2.6" fill="currentColor" stroke="none" />
    </Frame>
  );
}

/* 06 · بته‌جقه — paisley. Route / caravan markers. */
export function Boteh(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  return (
    <Frame viewBox="0 0 160 200" {...props}>
      <path
        d="M96 184C52 166 28 122 48 82C66 46 108 28 130 54C150 78 138 112 110 118C90 122 78 108 86 94C92 84 104 84 108 92"
        strokeWidth={w}
      />
      <path
        d="M96 168C62 152 44 118 60 88C74 60 104 46 120 66C134 84 124 106 104 110"
        strokeWidth={w * 0.7}
        opacity="0.65"
      />
      <path d={`M${f(86)} 184H${f(110)}`} strokeWidth={w * 1.4} opacity="0.8" />
      <circle cx="70" cy="138" r="4" fill="currentColor" stroke="none" opacity="0.55" />
      <circle cx="86" cy="116" r="2.6" fill="currentColor" stroke="none" opacity="0.55" />
      <circle cx="60" cy="88" r="2.2" fill="currentColor" stroke="none" opacity="0.4" />
    </Frame>
  );
}

/* 07 · ترنج — carpet medallion. Gallery index / featured work. */
export function Toranj(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  return (
    <Frame viewBox="0 0 200 200" {...props}>
      <circle cx="100" cy="100" r="94" strokeWidth={w * 0.7} strokeDasharray="1 7" opacity="0.6" />
      <path d={diamondPath(100, 100, 86)} strokeWidth={w} />
      <path d={diamondPath(100, 100, 66)} strokeWidth={w * 0.7} opacity="0.7" />
      <path d={rosettePath(100, 100, { petals: 12, r0: 14, R: 58, w: 13 })} strokeWidth={w * 0.8} />
      <path d={starPath(100, 100, 30, 8, 2)} strokeWidth={w * 0.75} />
      <circle cx="100" cy="100" r="7" fill="currentColor" stroke="none" />
      {[0, 1, 2, 3].map((i) => {
        const [x, y] = polar(100, 100, 76, 45 + i * 90);
        return <circle key={i} cx={f(x)} cy={f(y)} r="2.6" fill="currentColor" stroke="none" opacity="0.7" />;
      })}
    </Frame>
  );
}

/* 08 · محراب — prayer niche. Quote/source frames; the "inscription" page. */
export function MihrabNiche(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  return (
    <Frame viewBox="0 0 160 220" {...props}>
      <path d="M20 210V88Q20 32 80 6Q140 32 140 88V210" strokeWidth={w} />
      <path d="M36 210V96Q36 50 80 28Q124 50 124 96V210" strokeWidth={w * 0.7} opacity="0.7" />
      <path d="M52 210V104Q52 68 80 52Q108 68 108 104V210" strokeWidth={w * 0.55} opacity="0.5" />
      <path d="M16 210H144" strokeWidth={w * 1.3} />
      <path d="M20 146H36M124 146H140M20 186H36M124 186H140" strokeWidth={w * 0.7} opacity="0.7" />
      <path d="M80 6V24" strokeWidth={w * 0.7} />
      <circle cx="80" cy="30" r="9" strokeWidth={w * 0.7} />
      <path d="M80 39V52" strokeWidth={w * 0.6} opacity="0.7" />
      <circle cx="80" cy="34" r="2.4" fill="currentColor" stroke="none" />
    </Frame>
  );
}

/* 09 · هشتی — octagon vestibule. Page/section transitions, onboarding. */
export function HashtiOctagon(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const oct = Array.from({ length: 8 }, (_, i) => polar(100, 100, 92, 22.5 + i * 45));
  const octPath = 'M' + oct.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
  const inner = Array.from({ length: 8 }, (_, i) => polar(100, 100, 62, 22.5 + i * 45));
  const innerPath = 'M' + inner.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
  const ticks = Array.from({ length: 8 }, (_, i) => {
    const a = polar(100, 100, 70, 22.5 + i * 45);
    const b = polar(100, 100, 84, 22.5 + i * 45);
    return <path key={i} d={`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`} strokeWidth={w * 0.7} opacity="0.65" />;
  });
  return (
    <Frame viewBox="0 0 200 200" {...props}>
      <path d={octPath} strokeWidth={w} />
      <path d={innerPath} strokeWidth={w * 0.8} />
      <path d={starPath(100, 100, 44, 8, 2, 22.5)} strokeWidth={w * 0.7} opacity="0.8" />
      <circle cx="100" cy="100" r="14" strokeWidth={w * 0.7} />
      <path d={diamondPath(100, 100, 7)} strokeWidth={w * 0.6} />
      {ticks}
    </Frame>
  );
}

/* 10 · بادگیر — windcatcher. Scroll progress and air/ventilation motifs. */
export function Badgir(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const merlons = Array.from({ length: 5 }, (_, i) => {
    const x = 58 + i * 18;
    return <rect key={i} x={x} y="48" width="12" height="12" strokeWidth={w * 0.7} />;
  });
  const slots = Array.from({ length: 4 }, (_, i) => {
    const x = 66 + i * 18;
    return <rect key={i} x={x} y="74" width="10" height="96" rx="4" strokeWidth={w * 0.65} opacity="0.85" />;
  });
  return (
    <Frame viewBox="0 0 200 220" {...props}>
      <path d="M54 60H146V200H54Z" strokeWidth={w} />
      <path d="M44 200H156" strokeWidth={w * 1.4} />
      <path d="M50 208H150" strokeWidth={w * 0.8} opacity="0.6" />
      {merlons}
      <path d="M54 48H146" strokeWidth={w * 0.8} />
      {slots}
      <path d="M54 182H146" strokeWidth={w * 0.7} opacity="0.7" />
      <path d="M100 48V28" strokeWidth={w * 0.7} />
      <circle cx="100" cy="24" r="3.2" fill="currentColor" stroke="none" />
    </Frame>
  );
}

/* 11 · قنات — underground channel with shafts. Article contents / footnotes. */
export function QanatChannel(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  const shafts = Array.from({ length: 6 }, (_, i) => {
    const x = 14 + i * 42;
    return (
      <g key={i}>
        <path d={`M${x} 20V58`} strokeWidth={w * 0.7} opacity="0.7" />
        <circle cx={x} cy="17" r="3.2" strokeWidth={w * 0.7} />
        <path d={`M${x - 5} 58H${x + 5}`} strokeWidth={w * 0.9} opacity="0.8" />
      </g>
    );
  });
  return (
    <Frame viewBox="0 0 240 80" {...props}>
      <path d="M0 34H240" strokeWidth={w * 0.6} opacity="0.45" />
      <path d="M0 52H240" strokeWidth={w * 0.6} opacity="0.45" />
      <path d="M0 58H240" strokeWidth={w} />
      <path d="M0 66H240" strokeWidth={w * 0.8} opacity="0.7" />
      {shafts}
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`w${i}`} d={`M${8 + i * 30} 62H${20 + i * 30}`} strokeWidth={w * 0.8} opacity="0.6" />
      ))}
    </Frame>
  );
}

/* 12 · کتیبه — rectilinear "bana'i kufic" inscription band. Section headers. */
export function InscriptionBand(props: OrnamentProps) {
  const w = sw(props.strokeWidth);
  // Fixed pseudo-Kufic glyph runs: deterministic, no font, no hydration risk.
  const glyphs = Array.from({ length: 16 }, (_, i) => {
    const x = 12 + i * 18.4;
    const variant = i % 4;
    return (
      <g key={i}>
        <path d={`M${f(x)} 34H${f(x + 12)}`} strokeWidth={w * 0.9} />
        <path d={`M${f(x + 2)} 34V16`} strokeWidth={w * 0.8} />
        {variant !== 1 ? <path d={`M${f(x + 7)} 27H${f(x + 12)}V34`} strokeWidth={w * 0.7} /> : null}
        {variant === 2 ? <path d={`M${f(x + 2)} 21H${f(x + 9)}`} strokeWidth={w * 0.6} /> : null}
        {variant === 3 ? <circle cx={f(x + 10)} cy="19" r="2" fill="currentColor" stroke="none" /> : null}
      </g>
    );
  });
  return (
    <Frame viewBox="0 0 320 48" {...props}>
      <path d="M6 8H314" strokeWidth={w * 0.7} />
      <path d="M6 40H314" strokeWidth={w * 0.7} />
      {glyphs}
      <path d={diamondPath(6, 24, 2.6)} fill="currentColor" stroke="none" opacity="0.8" />
      <path d={diamondPath(314, 24, 2.6)} fill="currentColor" stroke="none" opacity="0.8" />
    </Frame>
  );
}

/* Convenience map for stories / docs / galleries. */
export const ORNAMENTS = {
  shamsa: Shamsa,
  'gereh-star': GerehStar,
  'eslimi-tendril': EslimiTendril,
  'karbandi-web': KarbandiWeb,
  'muqarnas-cascade': MuqarnasCascade,
  boteh: Boteh,
  toranj: Toranj,
  'mihrab-niche': MihrabNiche,
  'hashti-octagon': HashtiOctagon,
  badgir: Badgir,
  'qanat-channel': QanatChannel,
  'inscription-band': InscriptionBand,
} as const;

export type HaftOrnamentName = keyof typeof ORNAMENTS;

/** Small helper for the section opener: a 2-digit marker rendered as geometry (T-02). */
export function KuficNumber({ n, ...props }: OrnamentProps & { n: number }) {
  const value = Math.max(0, Math.min(99, Math.floor(n)));
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const blocks = (v: number, x: number) => {
    const lower = v % 5;
    const upper = Math.floor(v / 5) % 5;
    return (
      <g>
        <path d={`M${x} 44H${x + 18}`} strokeWidth={2} />
        <path d={`M${x + 3} 44V${44 - upper * 7 - 10}`} strokeWidth={2} />
        <path d={`M${x + 12} 44V${44 - lower * 7 - 10}`} strokeWidth={2} />
        <path d={`M${x + 3} ${34 - upper * 7}H${x + 12}`} strokeWidth={2} />
      </g>
    );
  };
  return (
    <Frame viewBox="0 0 52 52" inline {...props}>
      <path d="M2 48H50" strokeWidth={1.5} />
      {blocks(tens, 4)}
      {blocks(ones, 28)}
    </Frame>
  );
}

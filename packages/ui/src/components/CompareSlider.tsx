'use client';
import { useState, type CSSProperties } from 'react';
import { cn } from '@persiana/shared-utils';

export interface CompareImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface CompareSliderProps {
  before: CompareImage;
  after: CompareImage;
  labels: { before: string; after: string; slider: string };
  /** Initial divider position, 0–100. Default 50. */
  initial?: number;
  onPositionChange?: (position: number) => void;
  className?: string;
}

/**
 * «سابق/امروز» — a curtain comparison slider (E-02). The native range input
 * provides keyboard and screen-reader support; the visible divider is CSS only.
 * Images are pre-sized (width/height) to keep CLS at zero.
 */
export function CompareSlider({ before, after, labels, initial = 50, onPositionChange, className }: CompareSliderProps) {
  const [pos, setPos] = useState(() => Math.max(0, Math.min(100, initial)));
  const style = { '--he-compare-pos': `${pos}%` } as CSSProperties;
  const set = (next: number) => {
    setPos(next);
    onPositionChange?.(next);
  };
  return (
    <figure className={cn('he-compare', className)} style={style}>
      <img
        className="he-compare-img he-compare-before"
        src={before.src}
        alt={before.alt}
        width={before.width}
        height={before.height}
        draggable={false}
      />
      <img
        className="he-compare-img he-compare-after"
        src={after.src}
        alt={after.alt}
        width={after.width}
        height={after.height}
        draggable={false}
      />
      <span className="he-compare-tag" data-side="before">{labels.before}</span>
      <span className="he-compare-tag" data-side="after">{labels.after}</span>
      <span className="he-compare-line" aria-hidden="true">
        <span className="he-compare-handle" />
      </span>
      <input
        className="he-compare-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={pos}
        dir="ltr"
        aria-label={labels.slider}
        aria-valuetext={`${labels.before} ${pos}%`}
        onChange={(event) => set(Number(event.target.value))}
      />
    </figure>
  );
}

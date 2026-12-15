'use client';
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';
import { useModal, getDir } from '../hooks';
import { safeHref } from '../lib/safeUrl';
import '../styles/parts/media-client.css';

/* -------------------------------------------------------------- HotspotImage */
export interface Hotspot { id: string; x: number; y: number; label: string; body?: ReactNode }

export function HotspotImage({ src, alt, width, height, hotspots, label, closeLabel = 'بستن', className }: {
  src: string; alt: string; width?: number; height?: number; hotspots: Hotspot[]; label: string; closeLabel?: string; className?: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const uid = useId();
  const current = hotspots.find((h) => h.id === open);
  const cardId = `${uid}-card`;
  return (
    <figure className={cn('he-hotspot', className)} role="group" aria-label={label}>
      <img src={src} alt={alt} width={width} height={height} />
      {hotspots.map((spot) => {
        const buttonId = `${uid}-${spot.id}-btn`;
        const expanded = open === spot.id;
        return (
          <button
            key={spot.id}
            id={buttonId}
            type="button"
            className="he-hotspot-dot"
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            aria-expanded={expanded}
            aria-controls={expanded ? cardId : undefined}
            aria-label={spot.label}
            onClick={() => setOpen((v) => (v === spot.id ? null : spot.id))}
          />
        );
      })}
      {current ? (
        <figcaption id={cardId} className="he-hotspot-card" role="status" aria-live="polite">
          <b>{current.label}</b>
          {current.body ? <span>{current.body}</span> : null}
          <button type="button" onClick={() => setOpen(null)} aria-label={closeLabel}>×</button>
        </figcaption>
      ) : null}
    </figure>
  );
}

/* ------------------------------------------------------------------ Slideshow */
export interface Slide { src: string; alt: string; caption?: ReactNode; credit?: ReactNode }

export function Slideshow({ slides, open, onClose, label, closeLabel = 'بستن', prevLabel = 'قبلی', nextLabel = 'بعدی', className }: {
  slides: Slide[]; open: boolean; onClose: () => void; label: string; closeLabel?: string; prevLabel?: string; nextLabel?: string; className?: string;
}) {
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  useModal(panel, open, onClose);

  useEffect(() => {
    if (!open) return;
    const rtl = getDir(panel.current) === 'rtl';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); setIndex((i) => rtl ? (i + 1) % slides.length : (i - 1 + slides.length) % slides.length); }
      if (event.key === 'ArrowRight') { event.preventDefault(); setIndex((i) => rtl ? (i - 1 + slides.length) % slides.length : (i + 1) % slides.length); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, slides.length]);

  if (!open || slides.length === 0) return null;
  const slide = slides[index] ?? slides[0];
  if (!slide) return null;
  return (
    <div ref={panel} className={cn('he-slideshow', className)} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      <img src={slide.src} alt={slide.alt} />
      <figcaption aria-live="polite">{slide.caption}{slide.credit ? <span>{slide.credit}</span> : null}</figcaption>
      <button type="button" className="he-slideshow-close" onClick={onClose} aria-label={closeLabel}>×</button>
      <button type="button" className="he-slideshow-nav he-flip-prev" onClick={() => setIndex((i) => movePrev(i, slides.length, panel.current))} aria-label={prevLabel}>‹</button>
      <button type="button" className="he-slideshow-nav he-flip-next" onClick={() => setIndex((i) => moveNext(i, slides.length, panel.current))} aria-label={nextLabel}>›</button>
    </div>
  );
}

function movePrev(i: number, len: number, root: HTMLElement | null): number {
  return getDir(root) === 'rtl' ? (i + 1) % len : (i - 1 + len) % len;
}
function moveNext(i: number, len: number, root: HTMLElement | null): number {
  return getDir(root) === 'rtl' ? (i - 1 + len) % len : (i + 1) % len;
}

/* ------------------------------------------------------------ NegargarLightbox */
export interface NegargarItem { src: string; alt: string; caption?: string; credit?: string; license?: string; sourceUrl?: string }
export interface NegargarLabels { dialog: string; close: string; prev: string; next: string; zoomIn: string; zoomOut: string; creditMissing: string }

export function NegargarLightbox({ items, index, onIndexChange, onClose, labels, className }: {
  items: NegargarItem[]; index: number; onIndexChange: (i: number) => void; onClose: () => void; labels: NegargarLabels; className?: string;
}) {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null);
  const item = items[index];

  useModal(panel, true, onClose);

  const zoomIn = () => setScale((s) => Math.min(3, +(s + 0.25).toFixed(2)));
  const zoomOut = () => setScale((s) => Math.max(1, +(s - 0.25).toFixed(2)));
  const resetZoom = () => { setScale(1); setPan({ x: 0, y: 0 }); };

  useEffect(() => { setScale(1); setPan({ x: 0, y: 0 }); }, [index]);

  useEffect(() => {
    if (items.length === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); onIndexChange(movePrev(index, items.length, panel.current)); }
      if (event.key === 'ArrowRight') { event.preventDefault(); onIndexChange(moveNext(index, items.length, panel.current)); }
      if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomIn(); }
      if (event.key === '-') { event.preventDefault(); zoomOut(); }
      if (event.key === '0') { event.preventDefault(); resetZoom(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onIndexChange]);

  if (!item) return null;

  const down = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, pan };
  };
  const move = (event: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setPan({ x: d.pan.x + event.clientX - d.x, y: d.pan.y + event.clientY - d.y });
  };
  const up = (event: PointerEvent) => {
    drag.current = null;
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
  };

  return (
    <div ref={panel} className={cn('he-negargar', className)} role="dialog" aria-modal="true" aria-label={labels.dialog} tabIndex={-1}>
      <div ref={stage} className="he-negargar-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={item.src} alt={item.alt} draggable={false} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }} />
      </div>
      <div className="he-negargar-tools">
        <button type="button" onClick={zoomIn} aria-label={labels.zoomIn}>+</button>
        <button type="button" onClick={zoomOut} aria-label={labels.zoomOut}>−</button>
        <button type="button" className="he-flip-prev" onClick={() => onIndexChange(movePrev(index, items.length, panel.current))} aria-label={labels.prev}>‹</button>
        <button type="button" className="he-flip-next" onClick={() => onIndexChange(moveNext(index, items.length, panel.current))} aria-label={labels.next}>›</button>
        <button type="button" onClick={onClose} aria-label={labels.close}>×</button>
      </div>
      <div className="he-negargar-meta" aria-live="polite">
        {item.caption ? <p>{item.caption}</p> : null}
        <p>{item.credit ?? labels.creditMissing}{item.license ? ` · ${item.license}` : ''}</p>
        {item.sourceUrl && item.credit ? <a href={safeHref(item.sourceUrl)} target="_blank" rel="noopener noreferrer">منبع</a> : null}
      </div>
    </div>
  );
}

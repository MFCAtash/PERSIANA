'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { localizeDigits } from '@persiana/shared-utils';
import { getDir, useModal } from '../hooks';
import { CompareSlider } from './CompareSlider';

export interface LightboxItem {
  src: string;
  alt: string;
  /** Intrinsic size when known: reserves the box before load (no layout shift, sized-images audits). */
  width?: number;
  height?: number;
  caption?: string;
  /** Photographer / author. Required by the media policy; a visible fallback is shown if missing. */
  credit?: string;
  license?: string;
  sourceUrl?: string;
}
export interface LightboxLabels { close: string; next: string; prev: string; dialog: string; creditMissing: string; creditPrefix: string; licensePrefix: string; source: string; zoom?: string; compare?: string; download?: string; exit?: string }
export interface LightboxProps {
  open: boolean;
  items: LightboxItem[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  labels: LightboxLabels;
  locale?: 'fa' | 'en';
}

const Chev = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" focusable="false" className={flip ? 'ui-flip' : undefined}><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

/** Image viewer on top of the modal primitives. ←/→ follow reading direction; Home/End; credit + licence always visible; neighbours are preloaded. */
export function Lightbox({ open, items, index, onIndexChange, onClose, labels, locale = 'fa' }: LightboxProps) {
  const [zoom, setZoom] = useState(false);
  // Zoom-to-point: the transform-origin follows the click, so the detail the
  // reader tapped stays under their finger instead of jumping to the centre.
  const [origin, setOrigin] = useState('50% 50%');
  const [compare, setCompare] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  useModal(ref, open, onClose);
  const n = items.length;
  const i = Math.min(Math.max(index, 0), Math.max(n - 1, 0));
  const reset = () => { setZoom(false); setOrigin('50% 50%'); };
  const go = (to: number) => { if (n > 0) { reset(); onIndexChange((to + n) % n); } };

  useEffect(() => {
    if (!open) return;
    [i - 1, i + 1].forEach((k) => { const it = items[(k + n) % n]; if (it && typeof Image !== 'undefined') new Image().src = it.src; });
  }, [open, i, items, n]);

  if (!open || n === 0 || typeof document === 'undefined') return null;
  const it = items[i] as LightboxItem;
  const rtl = getDir(typeof document !== 'undefined' ? document.documentElement : null) === 'rtl';

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const nextKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === nextKey) { e.preventDefault(); go(i + 1); }
    else if (e.key === prevKey) { e.preventDefault(); go(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(n - 1); }
  }

  return createPortal(
    <div className="ui-scrim ui-lb-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-roledescription={labels.dialog} aria-label={it.alt} tabIndex={-1} className="ui-lightbox" onKeyDown={onKeyDown}>
        <div className="ui-lb-top">
          <span className="ui-lb-count" aria-live="polite">{localizeDigits(`${i + 1} / ${n}`, locale)}</span>
          <div className="ui-lb-tools">
            {n > 1 && labels.compare ? <button type="button" className="ui-iconbtn" aria-pressed={compare} aria-label={labels.compare} title={labels.compare} onClick={() => { setCompare((v) => !v); reset(); }}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>
            </button> : null}
            {!compare && labels.zoom ? <button type="button" className="ui-iconbtn" aria-pressed={zoom} aria-label={zoom ? labels.exit || labels.close : labels.zoom} title={zoom ? labels.exit || labels.close : labels.zoom} onClick={() => { if (zoom) reset(); else { setOrigin('50% 50%'); setZoom(true); } }}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M10.5 10.5 14 14M7 4.5v5M4.5 7h5" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>
            </button> : null}
            {labels.download ? <a className="ui-iconbtn" href={it.src} download aria-label={labels.download} title={labels.download}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 2v7.5M4.8 6.8 8 10l3.2-3.2M3 13h10" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a> : null}
            <button type="button" className="ui-iconbtn" aria-label={labels.close} onClick={onClose}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
            </button>
          </div>
        </div>
        <div className="ui-lb-stage">
          {n > 1 ? <button type="button" className="ui-iconbtn ui-lb-nav" aria-label={labels.prev} onClick={() => go(i - 1)}><Chev flip={!rtl} /></button> : <span />}
          {compare && n > 1 ? (
            <CompareSlider
              before={{ src: it.src, alt: it.alt }}
              after={{ src: items[(i + 1) % n]!.src, alt: items[(i + 1) % n]!.alt }}
              labels={{ before: it.alt, after: items[(i + 1) % n]!.alt, slider: labels.dialog }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={it.src}
              className={`ui-lb-img${zoom ? ' is-zoomed' : ''}`}
              style={{ transformOrigin: origin }}
              src={it.src}
              alt={it.alt}
              width={it.width}
              height={it.height}
              onClick={(e) => {
                if (zoom) { reset(); return; }
                const r = e.currentTarget.getBoundingClientRect();
                const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
                const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
                setOrigin(`${x}% ${y}%`);
                setZoom(true);
              }}
            />
          )}
          {n > 1 ? <button type="button" className="ui-iconbtn ui-lb-nav" aria-label={labels.next} onClick={() => go(i + 1)}><Chev flip={rtl} /></button> : <span />}
        </div>
        <div className="ui-lb-meta" id={`${uid}-m`}>
          {it.caption ? <p className="ui-lb-caption">{it.caption}</p> : null}
          <p className="ui-lb-credit" data-missing={it.credit ? undefined : 'true'}>
            {it.credit ? `${labels.creditPrefix}: ${it.credit}` : labels.creditMissing}
            {it.license ? ` · ${labels.licensePrefix}: ${it.license}` : ''}
            {it.sourceUrl ? <> · <a href={it.sourceUrl} rel="noopener noreferrer" target="_blank">{labels.source}</a></> : null}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

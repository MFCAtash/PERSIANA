'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { localizeDigits } from '@persiana/shared-utils';
import { getDir, useModal } from '../hooks';
import { CompareSlider } from './CompareSlider';

export interface LightboxItem {
  src: string;
  alt: string;
  caption?: string;
  /** Photographer / author. Required by the media policy; a visible fallback is shown if missing. */
  credit?: string;
  license?: string;
  sourceUrl?: string;
}
export interface LightboxLabels { close: string; next: string; prev: string; dialog: string; creditMissing: string; creditPrefix: string; licensePrefix: string; source: string; zoom?: string; compare?: string; exit?: string }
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
  const [compare, setCompare] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  useModal(ref, open, onClose);
  const n = items.length;
  const i = Math.min(Math.max(index, 0), Math.max(n - 1, 0));
  const go = (to: number) => { if (n > 0) onIndexChange((to + n) % n); };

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
            {n > 1 && labels.compare ? <button type="button" className="ui-iconbtn" aria-pressed={compare} aria-label={labels.compare} title={labels.compare} onClick={() => { setCompare((v) => !v); setZoom(false); }}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>
            </button> : null}
            {!compare && labels.zoom ? <button type="button" className="ui-iconbtn" aria-pressed={zoom} aria-label={zoom ? labels.exit || labels.close : labels.zoom} title={zoom ? labels.exit || labels.close : labels.zoom} onClick={() => setZoom((v) => !v)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M10.5 10.5 14 14M7 4.5v5M4.5 7h5" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>
            </button> : null}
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
            <img key={it.src} className={`ui-lb-img${zoom ? ' is-zoomed' : ''}`} src={it.src} alt={it.alt} onClick={() => setZoom((v) => !v)} />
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

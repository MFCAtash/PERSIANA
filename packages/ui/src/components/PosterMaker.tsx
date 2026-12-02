'use client';
import { useId, useRef, useState } from 'react';
import { cn } from '@persiana/shared-utils';
import { diamondPath, rosettePath, starPath } from '../lib/geometry';

export interface PosterMakerLabels {
  heading: string;
  name: string;
  nameHint: string;
  motif: string;
  motifLapis: string;
  motifCinnabar: string;
  download: string;
  print: string;
}

export interface PosterMakerProps {
  titleText: string;
  verseText: string;
  labels?: PosterMakerLabels;
  /** Optional print filename (without extension). */
  fileName?: string;
  className?: string;
}

const FA: PosterMakerLabels = {
  heading: 'کتیبهساز و پوسترساز',
  name: 'نام شما',
  nameHint: 'برای کتیبهٔ شخصی',
  motif: 'نقش',
  motifLapis: 'قالی لاجورد',
  motifCinnabar: 'قالی شنگرف',
  download: 'دریافت SVG',
  print: 'چاپ پوستر',
};

/**
 * E-07/E-08 «کتیبهساز / پوسترساز» — builds a poster entirely in the browser.
 * No server, no font/network request, no tracking. The preview is inline SVG
 * (the same geometry as the rest of the system) and can be saved or printed.
 */
export function PosterMaker({ titleText, verseText, labels = FA, fileName = 'persiana-poster', className }: PosterMakerProps) {
  const uid = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [name, setName] = useState('');
  const [motif, setMotif] = useState<'lapis' | 'cinnabar'>('lapis');

  const ink = motif === 'lapis' ? '#f3ead9' : '#2b2419';
  const paper = motif === 'lapis' ? '#0d1322' : '#f2efea';
  const gold = motif === 'lapis' ? '#d0a94f' : '#a9843f';
  const accent = motif === 'lapis' ? '#3aa7ad' : '#b23a2e';

  const save = () => {
    const node = svg.current;
    if (!node || typeof XMLSerializer === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const clone = node.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const source = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className={cn('he-poster-print', className)} aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="he-poster-heading">{labels.heading}</h2>
      <div className="he-poster-layout">
        <div className="he-poster-controls">
          <label className="he-poster-label" htmlFor={`${uid}-name`}>{labels.name}</label>
          <input id={`${uid}-name`} className="he-poster-input" value={name} placeholder={labels.nameHint} onChange={(event) => setName(event.target.value)} />
          <fieldset className="he-poster-fieldset">
            <legend className="he-poster-label">{labels.motif}</legend>
            <label className="he-poster-radio"><input type="radio" name={`${uid}-motif`} checked={motif === 'lapis'} onChange={() => setMotif('lapis')} />{labels.motifLapis}</label>
            <label className="he-poster-radio"><input type="radio" name={`${uid}-motif`} checked={motif === 'cinnabar'} onChange={() => setMotif('cinnabar')} />{labels.motifCinnabar}</label>
          </fieldset>
          <div className="he-poster-actions">
            <button type="button" className="btn btn-primary" onClick={save}>{labels.download}</button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>{labels.print}</button>
          </div>
        </div>

        <div className="he-poster-preview">
          <svg ref={svg} viewBox="0 0 600 800" width="100%" role="img" aria-label={`${titleText} — ${name || labels.nameHint}`} fontFamily="Amiri, serif">
            <rect width="600" height="800" fill={paper} />
            <rect x="24" y="24" width="552" height="752" fill="none" stroke={gold} strokeWidth="2" />
            <rect x="36" y="36" width="528" height="728" fill="none" stroke={gold} strokeWidth="1" opacity=".6" />
            <g transform="translate(300 190)" fill="none" stroke={gold} strokeWidth="1.6" opacity=".9">
              <path d={starPath(0, 0, 118, 12, 3, -90)} />
              <path d={rosettePath(0, 0, { petals: 12, r0: 18, R: 96, w: 20 })} />
              <circle r="60" stroke={accent} opacity=".8" />
              <path d={diamondPath(0, 0, 26)} />
              <circle r="8" fill={gold} stroke="none" />
            </g>
            <text x="300" y="400" textAnchor="middle" fill={ink} fontSize="46" fontWeight="700">{titleText}</text>
            <path d="M120 430H480" stroke={gold} strokeWidth="2" />
            <text x="300" y="510" textAnchor="middle" fill={gold} fontSize="34" fontFamily="Gulzar, Amiri, serif">{verseText}</text>
            <text x="300" y="690" textAnchor="middle" fill={ink} fontSize="26">{name || labels.nameHint}</text>
            <path d="M220 712H380" stroke={accent} strokeWidth="2" />
            <text x="300" y="750" textAnchor="middle" fill={gold} fontSize="16" letterSpacing="2">PERSIANA · HAFT-EGHLIM</text>
          </svg>
        </div>
      </div>
    </section>
  );
}

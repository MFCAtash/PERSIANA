'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface FilmFrame {
  src: string;
  alt: string;
  title: string;
  caption: string;
  href: string;
}

const DURATION = 5600;

/**
 * Cinematic intro: a self-contained, self-hosted photo essay over the ten
 * works. It behaves like a small film player — play/pause, previous/next,
 * progress, live captions — without loading a single video byte or contacting a
 * third party. Under reduced motion it opens paused and never auto-advances.
 */
export function CinematicIntro({ frames, locale }: { frames: FilmFrame[]; locale: Locale }) {
  const t = useTranslations('Video');
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const started = useRef(0);

  const frame = frames[index] ?? frames[0];

  useEffect(() => {
    if (!playing || reduced || frames.length < 2) return;
    started.current = Date.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - started.current) / DURATION);
      setProgress(p * 100);
      if (p >= 1) {
        setIndex((i) => (i + 1) % frames.length);
        setProgress(0);
        started.current = Date.now();
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [playing, reduced, frames.length, index]);

  const go = (delta: number) => {
    setProgress(0);
    started.current = Date.now();
    setIndex((i) => (i + delta + frames.length) % frames.length);
  };

  if (!frame) return null;

  return (
    <div className="he-cinema">
      <div className="he-cinema-stage">
        {frames.map((f, i) => (
          <img
            key={f.src}
            className={`he-cinema-frame${i === index ? ' is-active' : ''}`}
            src={f.src}
            alt={i === index ? f.alt : ''}
            aria-hidden={i === index ? undefined : 'true'}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ))}
        <div className="he-cinema-scrim" aria-hidden="true" />
        <div className="he-cinema-caption" aria-live="polite">
          <p className="he-cinema-kicker">
            {t('frame', {
              n: localizeDigits(index + 1, locale),
              total: localizeDigits(frames.length, locale),
            })}
          </p>
          <h2 className="he-cinema-title">{frame.title}</h2>
          <p className="he-cinema-lead">{frame.caption}</p>
          <Link className="he-cinema-open" href={frame.href}>{t('open')}</Link>
        </div>
        <div className="he-cinema-controls">
          <button
            type="button"
            className="he-cinema-btn"
            aria-label={t('prev')}
            onClick={() => go(-1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="he-cinema-btn he-cinema-play"
            aria-label={playing ? t('pause') : t('play')}
            aria-pressed={playing}
            onClick={() => {
              setProgress(0);
              started.current = Date.now();
              setPlaying((v) => !v);
            }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              {playing ? (
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
              ) : (
                <path d="M8 5v14l11-7Z" fill="currentColor" />
              )}
            </svg>
          </button>
          <button
            type="button"
            className="he-cinema-btn"
            aria-label={t('next')}
            onClick={() => go(1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div
            className="he-cinema-progress"
            role="progressbar"
            aria-label={t('progress')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <span style={{ inlineSize: `${progress}%` }} />
          </div>
        </div>
        {reduced ? <p className="he-cinema-note">{t('reduced')}</p> : null}
      </div>
    </div>
  );
}

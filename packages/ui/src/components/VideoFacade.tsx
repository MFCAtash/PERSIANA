'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@persiana/shared-utils';

export interface VideoFacadeProps {
  /** Self-hosted file only (the site makes no outbound requests, ADR-0001). */
  src: string;
  type?: string;
  poster: string;
  /** intrinsic poster size: reserves the box before anything loads (no layout shift) */
  width: number;
  height: number;
  title: string;
  playLabel: string;
  /** captions (WebVTT). Without them a visible notice is shown instead of pretending the video is accessible. */
  captionsSrc?: string;
  captionsLang?: string;
  captionsLabel?: string;
  captionsMissing: string;
  credit?: string;
  creditMissing: string;
  className?: string;
}

/**
 * Click-to-load video: until the click only the poster image exists (no video bytes, `preload` is never requested).
 * After the click the <video> replaces the poster, starts playing and receives focus. Credit/licence line is always visible.
 */
export function VideoFacade(p: VideoFacadeProps) {
  const [on, setOn] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (on) {
      video.current?.focus();
      // jsdom (and some browsers) may return undefined instead of a Promise.
      const playing = video.current?.play();
      if (playing && typeof playing.catch === 'function') void playing.catch(() => undefined);
    }
  }, [on]);
  return (
    <figure className={cn('ui-video', p.className)}>
      <div className="ui-video-box" style={{ aspectRatio: `${p.width} / ${p.height}` }}>
        {on ? (
          <video ref={video} controls playsInline preload="auto" poster={p.poster} aria-label={p.title} tabIndex={-1}>
            <source src={p.src} type={p.type ?? 'video/mp4'} />
            {p.captionsSrc ? <track kind="captions" src={p.captionsSrc} srcLang={p.captionsLang ?? 'fa'} label={p.captionsLabel ?? p.captionsLang ?? 'fa'} default /> : null}
          </video>
        ) : (
          <button type="button" className="ui-video-play" aria-label={p.playLabel} onClick={() => setOn(true)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.poster} alt="" width={p.width} height={p.height} loading="lazy" decoding="async" />
            <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M26 20v24l20-12Z" fill="currentColor" /></svg>
          </button>
        )}
      </div>
      <figcaption>
        <span>{p.credit ?? p.creditMissing}</span>
        {p.captionsSrc ? null : <span className="ui-video-note"> · {p.captionsMissing}</span>}
      </figcaption>
    </figure>
  );
}

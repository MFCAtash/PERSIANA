'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export interface AudioFacadeProps {
  /** Self-hosted audio file (no third-party embeds, ADR-0001). */
  src: string;
  title: ReactNode;
  playLabel: string;
  pauseLabel: string;
  credit?: ReactNode;
  className?: string;
}

/**
 * E-05 «صوت و روایت» — a privacy-friendly audio facade: nothing is loaded or
 * decoded until the visitor clicks. No autoplay, no tracking, no third-party player.
 * Reuses the VideoFacade contract (click-to-play) for narration tracks.
 */
export function AudioFacade({ src, title, playLabel, pauseLabel, credit, className }: AudioFacadeProps) {
  const [on, setOn] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (!on) return;
    const el = audio.current;
    if (!el) return;
    const played = el.play();
    if (played && typeof played.catch === 'function') void played.catch(() => setOn(false));
  }, [on]);

  const toggle = () => {
    const el = audio.current;
    if (!el) { setOn((v) => !v); return; }
    if (on) el.pause();
    setOn((v) => !v);
  };

  return (
    <figure className={cn('he-audio', className)}>
      <div className="he-audio-row">
        <button type="button" className="he-audio-btn" onClick={toggle} aria-label={on ? pauseLabel : playLabel} aria-pressed={on}>
          <span className="he-audio-icon" aria-hidden="true">{on ? 'Ⅱ' : '▶'}</span>
        </button>
        <div className="he-audio-copy">
          <span className="he-audio-title">{title}</span>
          <span className="he-audio-note">{on ? pauseLabel : playLabel}</span>
        </div>
      </div>
      {on ? <audio ref={audio} src={src} preload="none" controls={false} onEnded={() => setOn(false)} /> : null}
      {credit ? <figcaption className="he-audio-credit">{credit}</figcaption> : null}
    </figure>
  );
}

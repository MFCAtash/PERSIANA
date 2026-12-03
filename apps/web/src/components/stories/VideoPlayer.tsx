'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { useRouter } from '@/i18n/navigation';
import { formatPlaybackTime } from '@/lib/stories/format';
import { readStoryState, useStoryState } from '@/lib/stories/store';
import { useStoryVariants } from '@/lib/stories/variant';
import type { Story } from '@/lib/stories/types';
import {
  IconBack10,
  IconCinema,
  IconClose,
  IconExitFullscreen,
  IconForward10,
  IconFullscreen,
  IconMute,
  IconNext,
  IconPause,
  IconPip,
  IconPlay,
  IconReplay,
  IconSettings,
  IconVolume,
} from './icons';

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SPRITE_FRAMES = 12;
const SPRITE_W = 160;

type Menu = null | 'settings' | 'speed' | 'quality';

export function VideoPlayer({
  story,
  locale,
  next,
  skin = 'cinematic',
  className,
}: {
  story: Story;
  locale: Locale;
  next?: Story;
  skin?: 'cinematic' | 'gold' | 'noir';
  className?: string;
}) {
  const t = useTranslations('Stories');
  const router = useRouter();
  const { setProgress, recordView, setSettings } = useStoryState();
  const variants = useStoryVariants();

  const shellRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number | null>(null);
  const lastSaved = useRef(0);
  const lastEvent = useRef(0);
  const viewed = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(story.duration);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [ui, setUi] = useState(true);
  const [hover, setHover] = useState<{ ratio: number; time: number } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(false);
  const [resumed, setResumed] = useState(0);
  const [menu, setMenu] = useState<Menu>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [pip, setPip] = useState(false);
  const [canPip, setCanPip] = useState(false);
  const [ended, setEnded] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const qualities = story.qualities?.length ? story.qualities : [{ label: t('mainQuality'), src: story.src, height: 0 }];

  const save = useCallback(
    (position: number, total: number, complete = false) => {
      if (total > 0 && position > 0.5) setProgress(story.slug, position, total, complete);
    },
    [setProgress, story.slug],
  );

  const wake = useCallback(() => {
    setUi(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!videoRef.current?.paused) setUi(false);
    }, 2600);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      setEnded(false);
      setCountdown(null);
      void v.play().catch(() => setError(true));
    } else {
      v.pause();
    }
    wake();
  }, [wake]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min((v.duration || duration) - 0.1, v.currentTime + delta));
      wake();
    },
    [duration, wake],
  );

  const setVolumeSafe = useCallback(
    (value: number) => {
      const v = videoRef.current;
      const nextVolume = Math.max(0, Math.min(1, value));
      setVolume(nextVolume);
      if (v) {
        v.volume = nextVolume;
        v.muted = nextVolume === 0;
      }
      setMuted(nextVolume === 0);
      setSettings({ volume: nextVolume, muted: nextVolume === 0 });
    },
    [setSettings],
  );

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && v.volume === 0) {
      v.volume = 0.8;
      setVolume(0.8);
    }
    setSettings({ muted: nextMuted, volume: v.volume });
  }, [setSettings]);

  const changeRate = useCallback(
    (value: number) => {
      const v = videoRef.current;
      if (v) v.playbackRate = value;
      setRate(value);
      setSettings({ rate: value });
      setMenu(null);
    },
    [setSettings],
  );

  const chooseQuality = useCallback(
    (src: string) => {
      const v = videoRef.current;
      setMenu(null);
      if (!v || src === v.src.replace(window.location.origin, '')) return;
      const position = v.currentTime;
      const wasPlaying = !v.paused;
      const onLoaded = () => {
        v.currentTime = Math.min(position, (v.duration || story.duration) - 0.2);
        if (wasPlaying) void v.play().catch(() => undefined);
        v.removeEventListener('loadedmetadata', onLoaded);
      };
      v.addEventListener('loadedmetadata', onLoaded);
      v.src = src;
      v.load();
    },
    [story.duration],
  );

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.requestFullscreen();
    } catch {
      setError(false);
    }
  }, []);

  const toggleCinema = useCallback(() => {
    setCinema((value) => !value);
    setMenu(null);
  }, []);

  const togglePip = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      /* The browser may refuse PiP without a fresh user gesture; the button simply stays put. */
    }
  }, []);

  const onTimelinePointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
      const v = videoRef.current;
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      if (commit && v) v.currentTime = ratio * (v.duration || duration);
      setHover({ ratio, time: ratio * (v?.duration || duration) });
    },
    [duration],
  );

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
    v.playbackRate = rate;
  }, [muted, rate, volume]);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    const onEnterPip = () => setPip(true);
    const onLeavePip = () => setPip(false);
    document.addEventListener('fullscreenchange', onFullscreen);
    const v = videoRef.current;
    v?.addEventListener('enterpictureinpicture', onEnterPip);
    v?.addEventListener('leavepictureinpicture', onLeavePip);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen);
      v?.removeEventListener('enterpictureinpicture', onEnterPip);
      v?.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('st-cinema-open', cinema);
    return () => document.body.classList.remove('st-cinema-open');
  }, [cinema]);

  useEffect(() => {
    if (!cinema) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCinema(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cinema]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (event: PointerEvent) => {
      if (!shellRef.current?.contains(event.target as Node)) setMenu(null);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [menu]);

  // Persist the final position on unmount and when the tab is hidden.
  useEffect(() => {
    const flush = () => {
      const v = videoRef.current;
      if (v && v.duration) save(v.currentTime, v.duration, v.ended);
    };
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      flush();
    };
  }, [save]);

  // Auto next countdown.
  useEffect(() => {
    if (countdown === null || !next) return;
    if (countdown <= 0) {
      router.push(`/stories/${next.slug}`);
      return;
    }
    const id = window.setTimeout(() => setCountdown((value) => (value === null ? null : value - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, next, router]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target !== event.currentTarget && target.closest('button, a, input, select, textarea, [role="slider"], [role="menu"]')) return;
    const v = videoRef.current;
    if (!v) return;
    switch (event.key.toLowerCase()) {
      case ' ':
      case 'k':
        event.preventDefault();
        togglePlay();
        break;
      case 'arrowleft':
        event.preventDefault();
        seekBy(-10);
        break;
      case 'arrowright':
        event.preventDefault();
        seekBy(10);
        break;
      case 'arrowup':
        event.preventDefault();
        setVolumeSafe(v.volume + 0.08);
        wake();
        break;
      case 'arrowdown':
        event.preventDefault();
        setVolumeSafe(v.volume - 0.08);
        wake();
        break;
      case 'm':
        event.preventDefault();
        toggleMute();
        break;
      case 'f':
        event.preventDefault();
        void toggleFullscreen();
        break;
      case 'c':
        event.preventDefault();
        toggleCinema();
        break;
      case 'escape':
        if (cinema) setCinema(false);
        else if (menu) setMenu(null);
        else if (document.fullscreenElement) void document.exitFullscreen();
        break;
      default:
        break;
    }
    wake();
  };

  const cursorRatio = duration > 0 ? current / duration : 0;
  const spriteIndex = Math.min(SPRITE_FRAMES - 1, Math.max(0, Math.floor((hover?.ratio ?? 0) * SPRITE_FRAMES)));
  const spriteStyle: CSSProperties = {
    backgroundImage: `url(${story.sprite})`,
    backgroundPosition: `${-spriteIndex * SPRITE_W}px 0`,
  };

  return (
    <div
      ref={shellRef}
      tabIndex={0}
      dir="ltr"
      className={`st-player${cinema ? ' is-cinema' : ''}${fullscreen ? ' is-fullscreen' : ''}${ui ? ' ui-on' : ' ui-off'}${playing ? ' is-playing' : ' is-paused'}${className ? ` ${className}` : ''}`}
      data-skin={skin}
      data-layout={variants.layout}
      data-orientation={story.orientation ?? 'landscape'}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerLeave={() => {
        if (playing) setUi(false);
        setHover(null);
      }}
      aria-label={story.title[locale]}
    >
      <div className="st-player-stage">
        {/* Fill the letterbox with the film's own frame instead of a hard black bar. */}
        <div className="st-ambient" style={{ backgroundImage: `url(${story.poster})` }} aria-hidden="true" />
        <video
          ref={videoRef}
          className="st-video"
          poster={story.poster}
          preload="metadata"
          playsInline
          onClick={togglePlay}
          onLoadedMetadata={(event) => {
            const v = event.currentTarget;
            const total = Number.isFinite(v.duration) ? v.duration : story.duration;
            const savedSettings = readStoryState().settings;
            setDuration(total);
            setVolume(savedSettings.volume);
            setMuted(savedSettings.muted);
            setRate(savedSettings.rate);
            setCanPip(Boolean(document.pictureInPictureEnabled));
            v.volume = savedSettings.volume;
            v.muted = savedSettings.muted;
            v.playbackRate = savedSettings.rate;
            const requested = Number(new URLSearchParams(window.location.search).get('t'));
            const saved = Number.isFinite(requested) && requested > 0
              ? { position: Math.min(requested, total - 2), completed: false }
              : readStoryState().progress[story.slug];
            if (saved && !saved.completed && saved.position > 1 && saved.position < total - 4) {
              v.currentTime = saved.position;
              setResumed(saved.position);
              window.setTimeout(() => setResumed(0), 6500);
            }
          }}
          onPlay={() => {
            setPlaying(true);
            setEnded(false);
            if (!viewed.current) {
              viewed.current = true;
              recordView(story.slug);
            }
            wake();
          }}
          onPause={() => {
            setPlaying(false);
            setUi(true);
            const v = videoRef.current;
            if (v?.duration) save(v.currentTime, v.duration);
          }}
          onTimeUpdate={(event) => {
            const v = event.currentTarget;
            setCurrent(v.currentTime);
            setDuration(v.duration || story.duration);
            try {
              if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
            } catch {
              /* buffered ranges can be unavailable during a source switch */
            }
            if (Math.abs(v.currentTime - lastSaved.current) > 4) {
              lastSaved.current = v.currentTime;
              save(v.currentTime, v.duration || story.duration);
            }
            if (Math.abs(v.currentTime - lastEvent.current) > 1) {
              lastEvent.current = v.currentTime;
              window.dispatchEvent(new CustomEvent('persiana:player-time', { detail: { slug: story.slug, time: v.currentTime } }));
            }
          }}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => {
            setWaiting(false);
            setError(false);
          }}
          onCanPlay={() => setWaiting(false)}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            setCountdown(next && readStoryState().settings.autoNext ? 8 : null);
            const v = videoRef.current;
            if (v?.duration) save(v.duration, v.duration, true);
          }}
          onError={() => {
            setError(true);
            setWaiting(false);
          }}
        >
          <source src={story.src} type="video/mp4" />
        </video>

        <div className="st-stage-shade" aria-hidden="true" />

        {!playing && !error ? (
          <button type="button" className="st-bigplay" onClick={togglePlay} aria-label={ended ? t('replay') : t('play')}>
            <span>{ended ? <IconReplay width={34} height={34} /> : <IconPlay width={36} height={36} />}</span>
          </button>
        ) : null}

        {resumed > 0 ? (
          <div className="st-resume-chip" role="status">
            <span>{t('resumedAt', { time: formatPlaybackTime(resumed, locale) })}</span>
            <button type="button" aria-label={t('startOver')} onClick={() => { if (videoRef.current) videoRef.current.currentTime = 0; setResumed(0); }}>
              <IconClose width={14} height={14} />
            </button>
          </div>
        ) : null}

        {waiting && !error ? (
          <div className="st-buffering" role="status" aria-live="polite">
            <span className="st-spinner" aria-hidden="true" />
            <span>{t('buffering')}</span>
          </div>
        ) : null}

        {error ? (
          <div className="st-error" role="alert">
            <strong>{t('errorTitle')}</strong>
            <p>{t('errorBody')}</p>
            <button
              type="button"
              className="st-btn st-btn-gold"
              onClick={() => {
                setError(false);
                const v = videoRef.current;
                if (v) {
                  v.load();
                  void v.play().catch(() => setError(true));
                }
              }}
            >
              {t('retry')}
            </button>
          </div>
        ) : null}

        <div className="st-controls" aria-hidden={!ui}>
          <div
            className="st-timeline"
            role="slider"
            tabIndex={0}
            aria-label={t('timeline')}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(current)}
            aria-valuetext={t('timeOf', { current: formatPlaybackTime(current, locale), total: formatPlaybackTime(duration, locale) })}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              onTimelinePointer(event, true);
            }}
            onPointerMove={(event) => onTimelinePointer(event, event.buttons === 1)}
            onPointerLeave={() => setHover(null)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault();
                event.stopPropagation();
                seekBy(5);
              } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                event.stopPropagation();
                seekBy(-5);
              } else if (event.key === 'Home') {
                event.preventDefault();
                event.stopPropagation();
                seekBy(-duration);
              } else if (event.key === 'End') {
                event.preventDefault();
                event.stopPropagation();
                seekBy(duration);
              }
            }}
          >
            <span className="st-tl-track" aria-hidden="true">
              <span className="st-tl-buffer" style={{ transform: `scaleX(${duration ? Math.min(1, buffered / duration) : 0})` }} />
              <span className="st-tl-played" style={{ transform: `scaleX(${cursorRatio})` }} />
              <span className="st-tl-knob" style={{ insetInlineStart: `${cursorRatio * 100}%` }} />
            </span>
            {hover ? (
              <span className="st-tl-hover" style={{ left: `${hover.ratio * 100}%` }} aria-hidden="true">
                <span className="st-tl-thumb" style={spriteStyle} />
                <span className="st-tl-time">{formatPlaybackTime(hover.time, locale)}</span>
              </span>
            ) : null}
          </div>

          <div className="st-controls-row">
            <button type="button" className="st-round" onClick={togglePlay} aria-label={playing ? t('pause') : t('play')}>
              {playing ? <IconPause width={20} height={20} /> : <IconPlay width={20} height={20} />}
            </button>
            <button type="button" className="st-round st-desktop" onClick={() => seekBy(-10)} aria-label={t('seekBack')}>
              <IconBack10 width={20} height={20} />
            </button>
            <button type="button" className="st-round st-desktop" onClick={() => seekBy(10)} aria-label={t('seekForward')}>
              <IconForward10 width={20} height={20} />
            </button>

            <div className="st-volume">
              <button type="button" className="st-round" onClick={toggleMute} aria-label={muted ? t('unmute') : t('mute')}>
                {muted || volume === 0 ? <IconMute width={20} height={20} /> : <IconVolume width={20} height={20} />}
              </button>
              <input
                className="st-vol-range"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                aria-label={t('volume')}
                onChange={(event) => setVolumeSafe(Number(event.target.value))}
              />
            </div>

            <span className="st-time">
              <span>{formatPlaybackTime(current, locale)}</span>
              <span className="st-time-sep">/</span>
              <span>{formatPlaybackTime(duration, locale)}</span>
            </span>

            <span className="st-spacer" />

            <button type="button" className="st-round st-desktop" onClick={() => changeRate(rate === 1 ? 1.25 : 1)} aria-label={t('speed')}>
              <span className="st-rate">{rate === 1 ? '1×' : `${rate}×`}</span>
            </button>

            <div className="st-menu-wrap">
              <button
                type="button"
                className={`st-round${menu ? ' is-on' : ''}`}
                aria-label={t('settings')}
                aria-expanded={menu !== null}
                onClick={() => setMenu((value) => (value ? null : 'settings'))}
              >
                <IconSettings width={20} height={20} />
              </button>
              {menu === 'settings' ? (
                <div className="st-menu" role="menu" aria-label={t('settings')}>
                  <p className="st-menu-title">{t('playback')}</p>
                  <div className="st-menu-row">
                    <span>{t('speed')}</span>
                    <div className="st-chips">
                      {RATES.map((value) => (
                        <button key={value} type="button" className={`st-chip${rate === value ? ' is-on' : ''}`} onClick={() => changeRate(value)} role="menuitemradio" aria-checked={rate === value}>
                          {value}×
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="st-menu-row">
                    <span>{t('quality')}</span>
                    <div className="st-chips">
                      {qualities.length > 1 ? qualities.map((q) => (
                        <button key={q.src} type="button" className="st-chip" onClick={() => chooseQuality(q.src)} role="menuitem">
                          {q.label}
                        </button>
                      )) : <span className="st-menu-note">{qualities[0]?.label}</span>}
                    </div>
                  </div>
                  <label className="st-switch">
                    <input
                      type="checkbox"
                      checked={readStoryState().settings.autoNext}
                      onChange={(event) => setSettings({ autoNext: event.target.checked })}
                    />
                    <span>{t('autoNext')}</span>
                  </label>
                  <p className="st-menu-note">{t('qualityNote')}</p>
                </div>
              ) : null}
            </div>

            {canPip ? (
              <button type="button" className="st-round st-desktop" onClick={togglePip} aria-pressed={pip} aria-label={t('pip')}>
                <IconPip width={20} height={20} />
              </button>
            ) : null}
            <button type="button" className="st-round" onClick={toggleCinema} aria-pressed={cinema} aria-label={cinema ? t('exitCinema') : t('cinema')}>
              <IconCinema width={20} height={20} />
            </button>
            <button type="button" className="st-round" onClick={toggleFullscreen} aria-label={fullscreen ? t('exitFullscreen') : t('fullscreen')}>
              {fullscreen ? <IconExitFullscreen width={20} height={20} /> : <IconFullscreen width={20} height={20} />}
            </button>
          </div>
        </div>

        <div className="st-mobile-seek" aria-hidden="false">
          <button type="button" onClick={() => seekBy(-10)} aria-label={t('seekBack')}>
            <IconBack10 width={22} height={22} />
          </button>
          <button type="button" onClick={() => seekBy(10)} aria-label={t('seekForward')}>
            <IconForward10 width={22} height={22} />
          </button>
        </div>

        {ended && next ? (
          <div className="st-next" role="dialog" aria-label={t('upNext')}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="st-next-poster" src={next.poster} alt="" />
            <div className="st-next-body">
              <p className="st-next-kicker">{t('upNext')}</p>
              <p className="st-next-title">{next.title[locale]}</p>
              <p className="st-next-meta">{formatPlaybackTime(next.duration, locale)}</p>
              {countdown !== null ? (
                <p className="st-next-count" role="status">{t('nextIn', { seconds: countdown })}</p>
              ) : null}
              <div className="st-next-actions">
                <button type="button" className="st-btn st-btn-gold" onClick={() => router.push(`/stories/${next.slug}`)}>
                  <IconNext width={16} height={16} /> {t('playNext')}
                </button>
                <button type="button" className="st-btn" onClick={() => { setCountdown(null); setEnded(false); }}>
                  {t('cancelNext')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="st-player-caption">
        <div>
          <p className="st-player-title">{story.title[locale]}</p>
          <p className="st-player-sub">
            {story.location ? <span>{story.location[locale]}</span> : null}
            <span>{formatPlaybackTime(story.duration, locale)}</span>
            <span>{story.creator[locale]}</span>
          </p>
          {/* One-line intro, always shown beside the player, never on top of the video. */}
          <p className="st-player-oneline">{story.description[locale]}</p>
        </div>
        <p className="st-keyhint">
          <kbd>Space</kbd> {t('shortcutPlay')} · <kbd>←</kbd><kbd>→</kbd> {t('shortcutSeek')} · <kbd>M</kbd> {t('shortcutMute')} · <kbd>F</kbd> {t('shortcutFullscreen')} · <kbd>C</kbd> {t('shortcutCinema')}
        </p>
      </div>
    </div>
  );
}

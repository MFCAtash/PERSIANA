'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { useRouter } from '@/i18n/navigation';
import { formatPlaybackTime } from '@/lib/stories/format';
import { DEFAULT_SETTINGS, readStoryState, useStoryState, PLAYBACK_RATES, SEEK_STEPS } from '@/lib/stories/store';
import { useStoryVariants } from '@/lib/stories/variant';
import { posterVariant, storyPoster } from '@/lib/stories/posters';
import type { Story, StoryChapter } from '@/lib/stories/types';
import { Picture } from '../Picture';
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
import {
  AUTO_NEXT_SECONDS,
  DEFAULT_SEEK_STEP,
  FAST_SEEK_MULTIPLIER,
  HIDE_DELAY_MS,
  PLAYER_TIME_EVENT,
  RESUME_PROMPT_MS,
  SAVE_THROTTLE_SECONDS,
  SPRITE_FRAMES,
  SPRITE_H,
  SPRITE_W,
  TIMELINE_KEY_SECONDS,
  VOLUME_STEP,
} from './video-player/constants';
import { QUALITY_AUTO, type QualitySelection, type QualitySource } from './video-player/types';
import {
  clamp01,
  inferQualityHeight,
  isAutoSelection,
  isValidSavedPosition,
  pickAutoQuality,
  playbackRatio,
  readNetworkEnv,
  remainingSeconds,
  safeTime,
  seekRatioTarget,
  seekTarget,
  sortQualities,
  spriteBackgroundPosition,
  spriteIndexForRatio,
} from './video-player/utils';
import { usePrefersReducedMotion } from './video-player/usePrefersReducedMotion';
import { useScrollMiniPlayer } from './video-player/useScrollMiniPlayer';

type Menu = null | 'settings' | 'speed' | 'quality';
export type PlayerSkin = 'cinematic' | 'gold' | 'noir';

/** Pause every other playing instance when one starts (no double audio). */
const activePlayers = new Set<HTMLVideoElement>();

const TYPING_GUARD = 'button, a, input, select, textarea, [role="slider"], [role="menu"], [contenteditable="true"]';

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
  skin?: PlayerSkin;
  className?: string;
}) {
  const t = useTranslations('Stories');
  const router = useRouter();
  const { state, setProgress, recordView, setSettings } = useStoryState();
  const variants = useStoryVariants();
  const reducedMotion = usePrefersReducedMotion();

  const shellRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number | null>(null);
  const resumedTimer = useRef<number | null>(null);
  const lastSaved = useRef(0);
  const lastEvent = useRef(0);
  const viewed = useRef(false);
  const isSeekingRef = useRef(false);
  const menuRef = useRef<Menu>(null);
  const hoverRef = useRef<{ ratio: number; time: number } | null>(null);
  const playedRef = useRef<HTMLSpanElement | null>(null);
  const knobRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const sourceToken = useRef(0);
  const lastSrcRef = useRef<string | null>(null);
  const lastStoryRef = useRef<string | null>(null);
  const skipResumeRef = useRef(false);
  const pendingRestore = useRef<{ position: number; wasPlaying: boolean } | null>(null);
  const mounted = useRef(true);

  // --- persisted preferences (LocalStorage via the stories store) ---
  // Start from SSR-safe defaults so the first client render matches the server HTML;
  // the saved preferences are adopted in the effect below, after hydration.
  const [volume, setVolume] = useState(DEFAULT_SETTINGS.volume);
  const [muted, setMuted] = useState(DEFAULT_SETTINGS.muted);
  const [rate, setRate] = useState(DEFAULT_SETTINGS.rate);
  const [seekStep, setSeekStep] = useState(DEFAULT_SETTINGS.seekStep || DEFAULT_SEEK_STEP);
  const [autoQuality, setAutoQuality] = useState(DEFAULT_SETTINGS.autoQuality);
  const [infoHidden, setInfoHidden] = useState(DEFAULT_SETTINGS.infoHidden);

  // --- ephemeral playback state ---
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(story.duration);
  const [buffered, setBuffered] = useState(0);
  const [ui, setUi] = useState(true);
  const [hover, setHover] = useState<{ ratio: number; time: number } | null>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [resumed, setResumed] = useState(0);
  const [menu, setMenu] = useState<Menu>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [pip, setPip] = useState(false);
  const [canPip, setCanPip] = useState(false);
  const [ended, setEnded] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [mini, setMini] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState<QualitySelection>(QUALITY_AUTO);

  useEffect(() => { menuRef.current = menu; }, [menu]);
  useEffect(() => { hoverRef.current = hover; }, [hover]);
  useEffect(() => { isSeekingRef.current = isSeeking; }, [isSeeking]);

  // Adopt the browser's saved player preferences after hydration. The store's server
  // snapshot is empty, so this can never mismatch the server-rendered markup. The update
  // is deferred through requestAnimationFrame so the effect never cascades a render.
  const persistedSettings = state.settings;
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setVolume(persistedSettings.volume);
      setMuted(persistedSettings.muted);
      setRate(persistedSettings.rate);
      setSeekStep(persistedSettings.seekStep || DEFAULT_SEEK_STEP);
      setAutoQuality(persistedSettings.autoQuality);
      setInfoHidden(persistedSettings.infoHidden);
    });
    return () => window.cancelAnimationFrame(id);
  }, [persistedSettings]);

  const scrolledOut = useScrollMiniPlayer(shellRef);

  // ---------------- qualities ----------------
  const qualities = useMemo<QualitySource[]>(() => {
    const list: QualitySource[] = [{ key: story.src, label: t('mainQuality'), src: story.src, height: 0 }];
    for (const q of story.qualities ?? []) {
      if (!q.src) continue;
      if (q.src === story.src) {
        list[0] = { key: story.src, label: q.label || list[0]!.label, src: story.src, height: q.height || 0 };
        continue;
      }
      list.push({ key: q.src, label: q.label, src: q.src, height: q.height || inferQualityHeight(q.label) });
    }
    // de-dupe by src
    const seen = new Set<string>();
    return sortQualities(list.filter((q) => (seen.has(q.src) ? false : (seen.add(q.src), true))));
  }, [story.src, story.qualities, t]);

  const activeSrc = useMemo(() => {
    if (!autoQuality) {
      const found = qualities.find((q) => q.key === selectedQuality || q.src === selectedQuality);
      return found?.src ?? story.src;
    }
    const env = {
      ...readNetworkEnv(),
      viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1920,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      reducedMotion,
    };
    return pickAutoQuality(qualities, env)?.src ?? story.src;
  }, [autoQuality, selectedQuality, qualities, story.src, reducedMotion]);

  // ---------------- persistence ----------------
  const save = useCallback(
    (position: number, total: number, complete = false) => {
      if (total > 0 && position > 0.5 && Number.isFinite(position)) setProgress(story.slug, position, total, complete);
    },
    [setProgress, story.slug],
  );

  // ---------------- timeline painting (single source of truth) ----------------
  // The timeline is a left?right time axis. The fill and knob are painted imperatively
  // from the real media clock, so React state updates (~4×/s) can never make the bar
  // jump backwards or grow from the wrong edge.
  const paintProgress = useCallback((ratio: number) => {
    const r = clamp01(Number.isFinite(ratio) ? ratio : 0);
    if (playedRef.current) playedRef.current.style.transform = `scaleX(${r})`;
    if (knobRef.current) knobRef.current.style.insetInlineStart = `${r * 100}%`;
  }, []);

  // While playing, follow the media clock every frame (no React re-render per frame).
  useEffect(() => {
    if (!playing) return;
    const tick = () => {
      const v = videoRef.current;
      if (v) {
        const total = v.duration;
        if (Number.isFinite(total) && total > 0) paintProgress(playbackRatio(v.currentTime, total));
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [playing, paintProgress]);

  // Paint the committed position once whenever playback is not running (pause, seek,
  // replay, ended, source/story change). This is the only React-driven paint path.
  useEffect(() => {
    if (playing) return;
    const v = videoRef.current;
    const total = v && Number.isFinite(v.duration) && v.duration > 0 ? v.duration : duration;
    paintProgress(playbackRatio(current, total));
  }, [current, duration, playing, paintProgress]);

  // ---------------- auto-hide ----------------
  const wake = useCallback(() => {
    setUi(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      const v = videoRef.current;
      if (!v || v.paused || isSeekingRef.current || menuRef.current || hoverRef.current) return;
      setUi(false);
    }, HIDE_DELAY_MS);
  }, []);

  // ---------------- play / pause ----------------
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      setEnded(false);
      setCountdown(null);
      if (v.ended || v.currentTime >= (v.duration || 0) - 0.05) {
        try { v.currentTime = 0; } catch { /* ignore */ }
      }
      v.play().catch(() => { if (mounted.current) setError(true); });
    } else {
      v.pause();
    }
    wake();
  }, [wake]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      const total = v.duration || duration;
      try {
        v.currentTime = seekTarget(v.currentTime, delta, total);
        const next = v.currentTime;
        setCurrent(next);
        paintProgress(playbackRatio(next, total));
      } catch { /* seek can fail during source switch */ }
      wake();
    },
    [duration, paintProgress, wake],
  );

  const seekToRatio = useCallback(
    (ratio: number) => {
      const v = videoRef.current;
      if (!v) return;
      const total = v.duration || duration;
      const r = clamp01(ratio);
      // Paint before touching the media element so the indicator tracks the pointer
      // immediately, without waiting for `seeking`/`seeked` to round-trip.
      paintProgress(r);
      try {
        v.currentTime = seekRatioTarget(r, total);
        setCurrent(v.currentTime);
      } catch { /* ignore */ }
      wake();
    },
    [duration, paintProgress, wake],
  );

  // ---------------- volume ----------------
  const setVolumeSafe = useCallback(
    (value: number) => {
      const v = videoRef.current;
      const nextVolume = clamp01(value);
      const nextMuted = nextVolume === 0;
      setVolume(nextVolume);
      if (v) { v.volume = nextVolume; v.muted = nextMuted; }
      setMuted(nextMuted);
      setSettings({ volume: nextVolume, muted: nextMuted });
    },
    [setSettings],
  );

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && v.volume === 0) { v.volume = 0.8; setVolume(0.8); }
    setSettings({ muted: nextMuted, volume: v.volume });
  }, [setSettings]);

  // ---------------- speed ----------------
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

  // ---------------- quality ----------------
  const applySource = useCallback(
    (src: string, opts: { restore?: boolean; preservePlaying?: boolean } = {}) => {
      const v = videoRef.current;
      if (!v) return;
      const position = v.currentTime;
      const wasPlaying = !v.paused;
      const token = ++sourceToken.current;
      lastSrcRef.current = src;
      if (opts.restore !== false) pendingRestore.current = { position, wasPlaying: opts.preservePlaying ?? wasPlaying };
      skipResumeRef.current = true;
      v.src = src;
      v.load();
      const onMeta = () => {
        if (token !== sourceToken.current) return;
        v.playbackRate = rate;
        const restore = pendingRestore.current;
        pendingRestore.current = null;
        if (restore) {
          try { v.currentTime = safeTime(restore.position, v.duration || story.duration, 0.2); } catch { /* ignore */ }
          if (restore.wasPlaying) v.play().catch(() => undefined);
        }
        v.removeEventListener('loadedmetadata', onMeta);
      };
      v.addEventListener('loadedmetadata', onMeta);
    },
    [rate, story.duration],
  );

  const chooseQuality = useCallback(
    (sel: QualitySelection) => {
      setMenu(null);
      if (isAutoSelection(sel)) {
        setAutoQuality(true);
        setSettings({ autoQuality: true });
        return; // activeSrc effect will re-apply best
      }
      setAutoQuality(false);
      setSelectedQuality(sel);
      setSettings({ autoQuality: false });
    },
    [setSettings],
  );

  const toggleAutoQuality = useCallback(
    (value: boolean) => {
      setAutoQuality(value);
      setSettings({ autoQuality: value });
      if (value) setSelectedQuality(QUALITY_AUTO);
    },
    [setSettings],
  );

  // ---------------- viewing modes ----------------
  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.requestFullscreen();
    } catch {
      /* Fullscreen can be refused (e.g. no user gesture). Do NOT clear a playback error. */
    }
  }, []);

  const toggleCinema = useCallback(() => { setCinema((value) => !value); setMenu(null); }, []);

  const togglePip = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch { /* browser may refuse PiP without a fresh user gesture */ }
  }, []);

  const toggleMini = useCallback(() => { setMini((value) => !value); setMenu(null); }, []);

  // ---------------- seek timeline ----------------
  const onTimelinePointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width) return;
      // The timeline is a left?right time axis (`.st-timeline { direction: ltr }`),
      // so the ratio is always measured from the left edge — including on RTL pages.
      const ratio = clamp01((event.clientX - rect.left) / rect.width);
      if (commit) seekToRatio(ratio);
      const total = videoRef.current?.duration || duration;
      const hv = { ratio, time: ratio * (total || 0) };
      hoverRef.current = hv;
      setHover(hv);
    },
    [duration, seekToRatio],
  );

  // ---------------- keyboard ----------------
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target !== event.currentTarget && target.closest(TYPING_GUARD)) return;
    const v = videoRef.current;
    if (!v) return;
    const total = v.duration || duration;
    const key = event.key.toLowerCase();

    switch (key) {
      case ' ':
      case 'k':
        event.preventDefault(); togglePlay(); break;
      case 'arrowleft':
        event.preventDefault(); seekBy(-(event.shiftKey ? Math.max(seekStep, 10) : seekStep)); break;
      case 'arrowright':
        event.preventDefault(); seekBy(event.shiftKey ? Math.max(seekStep, 10) : seekStep); break;
      case 'arrowup':
        event.preventDefault(); setVolumeSafe(v.volume + VOLUME_STEP); wake(); break;
      case 'arrowdown':
        event.preventDefault(); setVolumeSafe(v.volume - VOLUME_STEP); wake(); break;
      case 'm': event.preventDefault(); toggleMute(); break;
      case 'f': event.preventDefault(); void toggleFullscreen(); break;
      case 'c': event.preventDefault(); toggleCinema(); break;
      case 'p': event.preventDefault(); void togglePip(); break;
      case 'escape':
        if (menu) setMenu(null);
        else if (cinema) setCinema(false);
        else if (document.fullscreenElement) void document.exitFullscreen();
        else if (mini) setMini(false);
        break;
      case '0':
        event.preventDefault(); seekToRatio(0); break;
      default: {
        if (/^[1-9]$/.test(key)) { event.preventDefault(); seekToRatio(Number(key) / 10); }
        else if (total && key === 'home') { event.preventDefault(); seekToRatio(0); }
        else if (total && key === 'end') { event.preventDefault(); seekToRatio(1); }
        break;
      }
    }
    wake();
  };

  // ---------------- source application + story reset ----------------
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const isNewStory = lastStoryRef.current !== story.slug;
    if (isNewStory) {
      // reset per-story state; never carry over the previous film's data
      lastStoryRef.current = story.slug;
      viewed.current = false;
      lastSaved.current = 0; lastEvent.current = 0;
      pendingRestore.current = null;
      skipResumeRef.current = false;
      lastSrcRef.current = null;
      setEnded(false); setCountdown(null); setError(false); setResumed(0); setIsSeeking(false); setWaiting(false);
      setCurrent(0); setBuffered(0); setDuration(story.duration);
      if (hideTimer.current) { window.clearTimeout(hideTimer.current); hideTimer.current = null; }
      if (resumedTimer.current) { window.clearTimeout(resumedTimer.current); resumedTimer.current = null; }
    }
    if (lastSrcRef.current === activeSrc && !isNewStory) return;
    // apply source without double-loading when React already set it
    if (!isNewStory) applySource(activeSrc, { restore: true, preservePlaying: true });
    else { lastSrcRef.current = activeSrc; v.src = activeSrc; v.load(); skipResumeRef.current = false; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSrc, story.slug]);

  // ---------------- persisted video props ----------------
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume; v.muted = muted; v.playbackRate = rate;
  }, [muted, rate, volume]);

  // ---------------- fullscreen + PiP listeners ----------------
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

  // ---------------- cinema ----------------
  useEffect(() => {
    document.body.classList.toggle('st-cinema-open', cinema);
    return () => document.body.classList.remove('st-cinema-open');
  }, [cinema]);

  useEffect(() => {
    if (!cinema) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setCinema(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cinema]);

  // ---------------- close menus on outside pointer ----------------
  useEffect(() => {
    if (!menu) return;
    const onDown = (event: PointerEvent) => { if (!shellRef.current?.contains(event.target as Node)) setMenu(null); };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [menu]);

  // ---------------- persist on hide / unmount + cleanup ----------------
  useEffect(() => {
    const flush = () => { const v = videoRef.current; if (v && v.duration) save(v.currentTime, v.duration, v.ended); };
    const onHidden = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHidden);
    return () => { document.removeEventListener('visibilitychange', onHidden); flush(); };
  }, [save]);

  useEffect(() => {
    mounted.current = true;
    const v = videoRef.current;
    return () => {
      mounted.current = false;
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      if (resumedTimer.current) window.clearTimeout(resumedTimer.current);
      if (v) { activePlayers.delete(v); }
    };
  }, []);

  // ---------------- auto next ----------------
  const autoNext = state.settings.autoNext;
  useEffect(() => {
    if (countdown === null || !next) return;
    if (countdown <= 0) { router.push(`/stories/${next.slug}`); return; }
    const id = window.setTimeout(() => setCountdown((value) => (value === null ? null : value - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, next, router]);

  // ---------------- derived ----------------
  const spriteIndex = spriteIndexForRatio(hover?.ratio ?? 0, SPRITE_FRAMES);
  const spriteStyle: CSSProperties = { backgroundImage: `url(${story.sprite})`, backgroundPosition: spriteBackgroundPosition(spriteIndex, SPRITE_W), backgroundSize: `${SPRITE_FRAMES * SPRITE_W}px ${SPRITE_H}px` };
  const remaining = remainingSeconds(current, duration);
  const chapters = useMemo<StoryChapter[]>(() => story.chapters ?? [], [story.chapters]);
  const currentChapter = useMemo(() => chapterFor(chapters, current, duration), [chapters, current, duration]);
  const miniActive = (mini || (scrolledOut && playing)) && !fullscreen && !cinema && !pip;

  // `buffered` holds the furthest buffered end (seconds); avoid reading the ref during render.
  const bufferedScale = duration > 0 ? clamp01(buffered / duration) : 0;

  return (
    <div
      ref={shellRef}
      tabIndex={0}
      dir="ltr"
      className={`st-player${cinema ? ' is-cinema' : ''}${fullscreen ? ' is-fullscreen' : ''}${ui ? ' ui-on' : ' ui-off'}${playing ? ' is-playing' : ' is-paused'}${miniActive ? ' is-mini' : ''}${reducedMotion ? ' is-reduced-motion' : ''}${className ? ` ${className}` : ''}`}
      data-skin={skin}
      data-layout={variants.layout}
      data-orientation={story.orientation ?? 'landscape'}
      data-mini={miniActive ? 'true' : 'false'}
      data-info={infoHidden ? 'hidden' : 'shown'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-seeking={isSeeking ? 'true' : 'false'}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerLeave={() => { if (playing) setUi(false); hoverRef.current = null; setHover(null); }}
      aria-label={story.title[locale]}
    >
      <div className="st-player-stage">
        <div className="st-ambient" style={{ backgroundImage: `url(${posterVariant(story.poster, 240, 'webp')})` }} aria-hidden="true" />
        <video
          ref={videoRef}
          className="st-video"
          poster={posterVariant(story.poster, 960, 'jpg')}
          preload="metadata"
          playsInline
          onClick={togglePlay}
          onLoadedMetadata={(event) => {
            const v = event.currentTarget;
            const total = Number.isFinite(v.duration) ? v.duration : story.duration;
            const savedSettings = readStoryState().settings;
            setDuration(total);
            setVolume(savedSettings.volume); setMuted(savedSettings.muted); setRate(savedSettings.rate);
            v.volume = savedSettings.volume; v.muted = savedSettings.muted; v.playbackRate = savedSettings.rate;
            setCanPip(Boolean(document.pictureInPictureEnabled));
            setIsLoading(false);
            // resume (only for a fresh story source, not a quality switch)
            if (!skipResumeRef.current) {
              const requested = Number(new URLSearchParams(window.location.search).get('t'));
              const saved = Number.isFinite(requested) && requested > 0
                ? { position: Math.min(requested, Math.max(0, total - 2)), completed: false }
                : readStoryState().progress[story.slug];
              if (saved && isValidSavedPosition(saved.position, total, saved.completed)) {
                try { v.currentTime = saved.position; } catch { /* ignore */ }
                setResumed(saved.position);
                if (resumedTimer.current) window.clearTimeout(resumedTimer.current);
                resumedTimer.current = window.setTimeout(() => { if (mounted.current) setResumed(0); }, RESUME_PROMPT_MS);
              }
            }
            skipResumeRef.current = false;
            // Commit the resolved start position (0, resume point or restored quality position)
            // so the timeline reflects the real media clock from the first frame.
            setCurrent(v.currentTime);
            paintProgress(playbackRatio(v.currentTime, total));
          }}
          onLoadedData={() => setIsLoading(false)}
          onDurationChange={(event) => { const d = event.currentTarget.duration; if (Number.isFinite(d)) setDuration(d); }}
          onCanPlay={() => { setWaiting(false); setIsLoading(false); }}
          onPlay={(event) => {
            const v = event.currentTarget;
            activePlayers.forEach((other) => { if (other !== v) other.pause(); });
            activePlayers.add(v);
            setPlaying(true); setEnded(false); setWaiting(false);
            if (!viewed.current) { viewed.current = true; recordView(story.slug); }
            wake();
          }}
          onPause={(event) => {
            const v = event.currentTarget;
            activePlayers.delete(v);
            setPlaying(false); setUi(true); setWaiting(false);
            setCurrent(v.currentTime);
            if (Number.isFinite(v.duration) && v.duration > 0) paintProgress(playbackRatio(v.currentTime, v.duration));
            if (v.duration) save(v.currentTime, v.duration);
          }}
          onSeeking={() => setIsSeeking(true)}
          onSeeked={(event) => {
            setIsSeeking(false);
            const v = event.currentTarget;
            setCurrent(v.currentTime);
            if (Number.isFinite(v.duration) && v.duration > 0) paintProgress(playbackRatio(v.currentTime, v.duration));
            if (v.duration) save(v.currentTime, v.duration);
          }}
          onTimeUpdate={(event) => {
            const v = event.currentTarget;
            // While the media element is seeking, its `currentTime` can still report the
            // pre-seek position; ignore it so the indicator never jumps backwards.
            if (!v.seeking) setCurrent(v.currentTime);
            if (Number.isFinite(v.duration)) setDuration(v.duration || story.duration);
            try { if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1)); } catch { /* buffered ranges may be unavailable */ }
            if (Math.abs(v.currentTime - lastSaved.current) > SAVE_THROTTLE_SECONDS) { lastSaved.current = v.currentTime; save(v.currentTime, v.duration || story.duration); }
            if (Math.abs(v.currentTime - lastEvent.current) > 1) { lastEvent.current = v.currentTime; window.dispatchEvent(new CustomEvent(PLAYER_TIME_EVENT, { detail: { slug: story.slug, time: v.currentTime } })); }
          }}
          onProgress={(event) => { const v = event.currentTarget; try { if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1)); } catch { /* ignore */ } }}
          onVolumeChange={(event) => { const v = event.currentTarget; setVolume(v.volume); setMuted(v.muted); }}
          onRateChange={(event) => { const r = event.currentTarget.playbackRate; if (Number.isFinite(r)) setRate(r); }}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => { setWaiting(false); setError(false); }}
          onEnded={(event) => {
            const v = event.currentTarget;
            activePlayers.delete(v);
            setPlaying(false); setEnded(true); setWaiting(false);
            setCurrent(Number.isFinite(v.duration) ? v.duration : duration);
            paintProgress(1);
            setCountdown(next && autoNext ? AUTO_NEXT_SECONDS : null);
            if (v.duration) save(v.duration, v.duration, true);
          }}
          onError={(event) => {
            // source errors: surface a retryable error; try a lower rendition once if auto/manual quality allows
            setError(true); setWaiting(false); setIsLoading(false);
            const v = event.currentTarget;
            const failedSrc = normaliseCurrentSrc(v);
            // best-effort fallback to the always-present main source
            if (failedSrc && normaliseStr(failedSrc) !== normaliseStr(story.src) && v.currentSrc && normaliseStr(v.currentSrc) !== normaliseStr(story.src)) {
              setError(false); // try the always-present main source before surfacing an error
              applySource(story.src, { restore: true, preservePlaying: true });
            }
          }}
          onEmptied={() => { /* source switching: drop stale buffered ranges */ setBuffered(0); }}
        />

        <div className="st-stage-shade" aria-hidden="true" />

        {/* Information overlay — never covers the core picture; hideable. */}
        {!infoHidden ? (
          <div className="st-player-info" data-hidden={infoHidden ? 'true' : 'false'}>
            <div className="st-player-info-body">
              <p className="st-player-info-title">{story.title[locale]}</p>
              {story.description ? <p className="st-player-info-desc">{story.description[locale]}</p> : null}
              <p className="st-player-info-meta">
                <span>{formatPlaybackTime(duration || story.duration, locale)}</span>
                {story.location ? <span>· {story.location[locale]}</span> : null}
                {story.creator ? <span>· {story.creator[locale]}</span> : null}
              </p>
              {currentChapter ? <p className="st-player-info-chapter"><span>{t('chapter')}:</span> {currentChapter.title[locale]}</p> : null}
            </div>
            <button type="button" className="st-round st-round-line" aria-label={t('hideInfo')} onClick={() => { setInfoHidden(true); setSettings({ infoHidden: true }); }}>
              <IconClose width={14} height={14} />
            </button>
          </div>
        ) : null}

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

        {(waiting || isLoading) && !error ? (
          <div className="st-buffering" role="status" aria-live="polite">
            <span className="st-spinner" aria-hidden="true" />
            <span>{isLoading && !waiting ? t('buffering') : t('buffering')}</span>
          </div>
        ) : null}

        {error ? (
          <div className="st-error" role="alert">
            <strong>{t('errorTitle')}</strong>
            <p>{t('errorBody')}</p>
            <button
              type="button"
              className="st-btn st-btn-gold"
              onClick={() => { setError(false); const v = videoRef.current; if (v) { v.load(); v.play().catch(() => { if (mounted.current) setError(true); }); } }}
            >
              {t('retry')}
            </button>
          </div>
        ) : null}

        {/* ---- Control Bar: Smart Timeline + Primary + Secondary ---- */}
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
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setIsSeeking(true); onTimelinePointer(event, true); }}
            onPointerMove={(event) => onTimelinePointer(event, event.buttons === 1)}
            onPointerUp={() => setIsSeeking(false)}
            onPointerCancel={() => setIsSeeking(false)}
            onPointerLeave={() => { hoverRef.current = null; setHover(null); }}
            onKeyDown={(event) => {
              const v = videoRef.current;
              const total = v?.duration || duration;
              if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); seekBy(event.shiftKey ? TIMELINE_KEY_SECONDS * FAST_SEEK_MULTIPLIER : TIMELINE_KEY_SECONDS); }
              else if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); seekBy(-(event.shiftKey ? TIMELINE_KEY_SECONDS * FAST_SEEK_MULTIPLIER : TIMELINE_KEY_SECONDS)); }
              else if (event.key === 'Home') { event.preventDefault(); event.stopPropagation(); seekToRatio(0); }
              else if (event.key === 'End') { event.preventDefault(); event.stopPropagation(); seekToRatio(total ? 1 : 0); }
            }}
          >
            <span className="st-tl-track" aria-hidden="true">
              <span className="st-tl-buffer" style={{ transform: `scaleX(${bufferedScale})` }} />
              <span ref={playedRef} className="st-tl-played" />
              <span ref={knobRef} className="st-tl-knob" />
              {chapters.map((ch, i) => (
                <span key={`${ch.start}-${i}`} className="st-tl-chapter" style={{ insetInlineStart: `${duration > 0 ? clamp01(ch.start / duration) * 100 : 0}%` }} aria-hidden="true" />
              ))}
            </span>
            {hover ? (
              <span className="st-tl-hover" style={{ left: `${hover.ratio * 100}%` }} aria-hidden="true">
                <span className="st-tl-thumb" style={spriteStyle} />
                <span className="st-tl-time">{formatPlaybackTime(hover.time, locale)}</span>
                {currentChapterFor(chapters, hover.time, duration) ? <span className="st-tl-time">{currentChapterFor(chapters, hover.time, duration)!.title[locale]}</span> : null}
              </span>
            ) : null}
          </div>

          <div className="st-controls-row">
            <div className="st-controls-primary">
              <button type="button" className="st-round" onClick={togglePlay} aria-label={playing ? t('pause') : ended ? t('replay') : t('play')}>
                {playing ? <IconPause width={20} height={20} /> : ended ? <IconReplay width={20} height={20} /> : <IconPlay width={20} height={20} />}
              </button>
              <button type="button" className="st-round st-desktop" onClick={() => seekBy(-seekStep)} aria-label={t('seekBack')}>
                <IconBack10 width={20} height={20} />
              </button>
              <button type="button" className="st-round st-desktop" onClick={() => seekBy(seekStep)} aria-label={t('seekForward')}>
                <IconForward10 width={20} height={20} />
              </button>

              <div className="st-volume">
                <button type="button" className="st-round" onClick={toggleMute} aria-label={muted ? t('unmute') : t('mute')}>
                  {muted || volume === 0 ? <IconMute width={20} height={20} /> : <IconVolume width={20} height={20} />}
                </button>
                <input className="st-vol-range" type="range" min={0} max={1} step={0.02} value={muted ? 0 : volume} aria-label={t('volume')} onChange={(event) => setVolumeSafe(Number(event.target.value))} />
              </div>

              <span className="st-time">
                <span>{formatPlaybackTime(current, locale)}</span>
                <span className="st-time-sep">/</span>
                <span>{formatPlaybackTime(duration, locale)}</span>
                <span className="st-time-remaining">−{formatPlaybackTime(remaining, locale)}</span>
              </span>
            </div>

            <span className="st-spacer" />

            <div className="st-controls-secondary">
              <button type="button" className="st-round st-desktop" onClick={() => changeRate(rate === 1 ? 1.25 : 1)} aria-label={`${t('speed')} ${rate === 1 ? '1×' : rate + '×'}`}>
                <span className="st-rate">{rate === 1 ? '1×' : `${rate}×`}</span>
              </button>

              <div className="st-menu-wrap">
                <button type="button" className={`st-round${menu ? ' is-on' : ''}`} aria-label={t('settings')} aria-expanded={menu !== null} onClick={() => setMenu((value) => (value ? null : 'settings'))}>
                  <IconSettings width={20} height={20} />
                </button>
                {menu === 'settings' ? (
                  <div className="st-menu" role="menu" aria-label={t('settings')}>
                    <p className="st-menu-title">{t('playback')}</p>

                    <div className="st-menu-row">
                      <span>{t('speed')}</span>
                      <div className="st-chips">
                        {PLAYBACK_RATES.map((value) => (
                          <button key={value} type="button" className={`st-chip${rate === value ? ' is-on' : ''}`} onClick={() => changeRate(value)} role="menuitemradio" aria-checked={rate === value}>{value}×</button>
                        ))}
                      </div>
                    </div>

                    <div className="st-menu-row">
                      <span>{t('quality')}</span>
                      <div className="st-chips">
                        <button type="button" className={`st-chip${autoQuality ? ' is-on' : ''}`} onClick={() => toggleAutoQuality(true)} role="menuitemradio" aria-checked={autoQuality}>{t('autoQuality')}</button>
                        {!autoQuality ? qualities.map((q) => (
                          <button key={q.key} type="button" className={`st-chip${selectedQuality === q.key ? ' is-on' : ''}`} onClick={() => chooseQuality(q.key)} role="menuitemradio" aria-checked={selectedQuality === q.key}>{q.label}</button>
                        )) : (
                          <span className="st-menu-note">{qualities[0]?.label}</span>
                        )}
                      </div>
                    </div>

                    <div className="st-menu-row">
                      <span>{t('seekStep')}</span>
                      <div className="st-chips">
                        {SEEK_STEPS.map((value) => (
                          <button key={value} type="button" className={`st-chip${seekStep === value ? ' is-on' : ''}`} onClick={() => { setSeekStep(value); setSettings({ seekStep: value }); }} role="menuitemradio" aria-checked={seekStep === value}>{value}s</button>
                        ))}
                      </div>
                    </div>

                    <label className="st-switch">
                      <input type="checkbox" checked={autoNext} onChange={(event) => setSettings({ autoNext: event.target.checked })} />
                      <span>{t('autoNext')}</span>
                    </label>
                    <p className="st-menu-note">{t('qualityNote')}</p>
                  </div>
                ) : null}
              </div>

              {infoHidden ? (
                <button type="button" className="st-round" aria-label={t('showInfo')} onClick={() => { setInfoHidden(false); setSettings({ infoHidden: false }); }}><span className="st-rate">i</span></button>
              ) : null}

              {canPip ? (
                <button type="button" className="st-round st-desktop" onClick={togglePip} aria-pressed={pip} aria-label={t('pip')}><IconPip width={20} height={20} /></button>
              ) : null}
              <button type="button" className="st-round" onClick={toggleMini} aria-pressed={miniActive} aria-label={miniActive ? t('exitMiniPlayer') : t('miniPlayer')}><span className="st-rate">▣</span></button>
              <button type="button" className="st-round" onClick={toggleCinema} aria-pressed={cinema} aria-label={cinema ? t('exitCinema') : t('cinema')}><IconCinema width={20} height={20} /></button>
              <button type="button" className="st-round" onClick={toggleFullscreen} aria-label={fullscreen ? t('exitFullscreen') : t('fullscreen')}>{fullscreen ? <IconExitFullscreen width={20} height={20} /> : <IconFullscreen width={20} height={20} />}</button>
            </div>
          </div>
        </div>

        <div className="st-mobile-seek" aria-hidden="false">
          <button type="button" onClick={() => seekBy(-seekStep)} aria-label={t('seekBack')}><IconBack10 width={22} height={22} /></button>
          <button type="button" onClick={() => seekBy(seekStep)} aria-label={t('seekForward')}><IconForward10 width={22} height={22} /></button>
        </div>

        {ended && next ? (
          <div className="st-next" role="dialog" aria-label={t('upNext')}>
            <Picture
              className="st-next-poster"
              sources={storyPoster(next.poster).sources}
              src={next.poster}
              alt=""
              width={storyPoster(next.poster).width}
              height={storyPoster(next.poster).height}
              sizes="(min-width: 768px) 320px, 45vw"
            />
            <div className="st-next-body">
              <p className="st-next-kicker">{t('upNext')}</p>
              <p className="st-next-title">{next.title[locale]}</p>
              <p className="st-next-meta">{formatPlaybackTime(next.duration, locale)}</p>
              {countdown !== null ? <p className="st-next-count" role="status">{t('nextIn', { seconds: countdown })}</p> : null}
              <div className="st-next-actions">
                <button type="button" className="st-btn st-btn-gold" onClick={() => router.push(`/stories/${next.slug}`)}><IconNext width={16} height={16} /> {t('playNext')}</button>
                <button type="button" className="st-btn" onClick={() => { setCountdown(null); setEnded(false); }}>{t('cancelNext')}</button>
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
          <p className="st-player-oneline">{story.description[locale]}</p>
        </div>
        <p className="st-keyhint">
          <kbd>Space</kbd> {t('shortcutPlay')} · <kbd>←</kbd><kbd>→</kbd> {t('shortcutSeek')} · <kbd>⇧</kbd>+{t('shortcutSeekFast')} · <kbd>M</kbd> {t('shortcutMute')} · <kbd>F</kbd> {t('shortcutFullscreen')} · <kbd>P</kbd> {t('shortcutPip')} · <kbd>C</kbd> {t('shortcutCinema')} · <kbd>0-9</kbd> {t('shortcutJumpPercent')} · <kbd>0</kbd> {t('shortcutStart')}
        </p>
      </div>
    </div>
  );
}

// ---------- helpers (not exported; pure) ----------

function normaliseStr(src: string): string {
  if (typeof window === 'undefined') return src;
  if (src.startsWith(window.location.origin)) return src.slice(window.location.origin.length);
  return src;
}

function normaliseCurrentSrc(v: HTMLVideoElement): string {
  return v.currentSrc || v.src || '';
}

function chapterFor(chapters: StoryChapter[], time: number, duration: number): StoryChapter | null {
  return currentChapterFor(chapters, time, duration);
}

function currentChapterFor(chapters: StoryChapter[], time: number, duration: number): StoryChapter | null {
  if (chapters.length === 0) return null;
  const sorted = [...chapters].sort((a, b) => a.start - b.start);
  let found: StoryChapter | null = null;
  for (let i = 0; i < sorted.length; i++) {
    const ch = sorted[i]!;
    const end = ch.end ?? sorted[i + 1]?.start ?? (Number.isFinite(duration) ? duration : Number.MAX_SAFE_INTEGER);
    if (time >= ch.start && time < end) return ch;
    if (time >= ch.start) found = ch;
  }
  return found;
}

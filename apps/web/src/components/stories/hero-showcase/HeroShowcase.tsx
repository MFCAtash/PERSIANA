'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import type { ShowcaseImage } from '@/lib/stories/showcase';
import { IconNext, IconPause, IconPlay, IconPrev } from '../icons';
import { useShowcaseEngine } from './useShowcaseEngine';
import { useEffectsTier, useShowcasePause, useShowcasePreloader, type TierPreference } from './useShowcaseEffects';

export type ShowcaseTransition = 'crossfade' | 'kenburns' | 'mask' | 'blur';
export type ShowcaseCaption = 'overlay' | 'below' | 'none';

export interface HeroShowcaseProps {
  images: readonly ShowcaseImage[];
  locale: Locale;
  /** Display duration for one frame, in ms. */
  intervalMs?: number;
  fadeMs?: number;
  transition?: ShowcaseTransition;
  caption?: ShowcaseCaption;
  thumbnails?: boolean;
  tier?: TierPreference;
  autoPlay?: boolean;
  className?: string;
  /** Unique accessible name for this showcase's region. Defaults to the shared label. */
  regionLabel?: string;
}

const SIZES = '(max-width: 767px) 100vw, (max-width: 1199px) 92vw, 1200px';

/** Deterministic particles: no Math.random, so server and client agree. */
const PARTICLES = Array.from({ length: 24 }, (_, index) => ({
  x: (index * 37 + 11) % 100,
  y: (index * 61 + 7) % 100,
  delay: ((index * 13) % 20) / 10,
  duration: 10 + (index % 7) * 2,
  size: 1 + (index % 3),
}));

const pad = (value: number) => String(value).padStart(2, '0');

function SourceSet({
  image,
  sizes,
  locale,
  active,
  imgRef,
  onLoad,
  onError,
}: {
  image: ShowcaseImage;
  sizes: string;
  locale: Locale;
  active: boolean;
  imgRef?: (node: HTMLImageElement | null) => void;
  onLoad: () => void;
  onError: () => void;
}) {
  return (
    <picture>
      <source type="image/avif" srcSet={image.avifSet} sizes={sizes} />
      <source type="image/webp" srcSet={image.webpSet} sizes={sizes} />
      <img
        ref={imgRef}
        src={image.src}
        srcSet={image.jpegSet}
        sizes={sizes}
        width={image.width}
        height={image.height}
        alt={image.alt[locale]}
        loading={active ? 'eager' : 'lazy'}
        fetchPriority={active ? 'high' : 'auto'}
        decoding="async"
        draggable={false}
        onLoad={onLoad}
        onError={onError}
        style={image.objectPosition ? { objectPosition: image.objectPosition } : undefined}
      />
    </picture>
  );
}

export function HeroShowcase({
  images,
  locale,
  intervalMs = 3000,
  fadeMs = 1000,
  transition = 'kenburns',
  caption = 'overlay',
  thumbnails = true,
  tier = 'auto',
  autoPlay = true,
  className,
  regionLabel,
}: HeroShowcaseProps) {
  const t = useTranslations('Stories');
  const { tier: resolvedTier, reducedMotion } = useEffectsTier(tier);
  const [startedByUser, setStartedByUser] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const rtl = locale === 'fa';

  const usable = useMemo(() => images.filter((image) => !failed.includes(image.id)), [images, failed]);
  const count = usable.length;
  const autoplay = autoPlay && (!reducedMotion || startedByUser);

  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const engine = useShowcaseEngine({ count, durationMs: intervalMs, autoplay, ref: stageRef });
  useShowcasePause(stageRef, engine.pause, engine.resume);
  useShowcasePreloader(usable, engine.index, SIZES);

  // Deep link: a link like #frame=<id> opens the showcase on that exact frame.
  useEffect(() => {
    const match = /(?:^|[#&])frame=([^&]+)/.exec(window.location.hash);
    if (!match) return;
    const target = images.findIndex((image) => image.id === decodeURIComponent(match[1] ?? ''));
    if (target < 0) return;
    // Defer one frame so the URL read updates state through a callback, not synchronously.
    const id = window.requestAnimationFrame(() => {
      engine.go(target);
      if (reducedMotion) setStartedByUser(true);
    });
    return () => window.cancelAnimationFrame(id);
    // Read the hash once on mount; the engine helpers are stable for this read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const index = count > 0 ? Math.min(engine.index, count - 1) : 0;
  const previous = engine.previous === null ? null : Math.min(engine.previous, Math.max(count - 1, 0));
  const nextIndex = count > 0 ? (index + 1) % count : 0;

  const visible = useMemo(() => {
    const indices = new Set<number>();
    if (count > 0) {
      indices.add(index);
      if (previous !== null) indices.add(previous);
      if (count > 1) indices.add(nextIndex);
    }
    return [...indices];
  }, [count, index, previous, nextIndex]);

  // Keep the active thumbnail inside the strip without ever scrolling the page.
  // Rect deltas behave the same in LTR and RTL, unlike raw scrollLeft maths.
  useEffect(() => {
    const container = thumbsRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLElement>('.st-hs-thumb.is-active');
    if (!active) return;
    const box = container.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.left < box.left) container.scrollLeft -= box.left - item.left + 6;
    else if (item.right > box.right) container.scrollLeft += item.right - box.right + 6;
  }, [index, thumbnails]);

  const current = usable[index];
  const chapterLabel = current
    ? {
        stone: t('hsChapterStone'),
        tile: t('hsChapterTile'),
        water: t('hsChapterWater'),
        night: t('hsChapterNight'),
        forest: t('hsChapterForest'),
      }[current.chapter]
    : null;
  const manualPaused = engine.reasons.includes('manual');
  const visualPaused = manualPaused || (reducedMotion && !startedByUser);
  const playing = engine.isPlaying;

  // A cached image may finish before React attaches onLoad; check once on mount.
  const markReady = engine.markReady;
  const settleLoaded = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth > 0) markReady();
    },
    [markReady],
  );

  const go = (target: number) => {
    engine.go(target);
    if (reducedMotion) setStartedByUser(true);
  };

  const step = (direction: 1 | -1) => {
    if (count < 2) return;
    go((index + direction + count) % count);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(rtl ? -1 : 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(rtl ? 1 : -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      go(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      go(count - 1);
    }
  };

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const point = event.touches[0];
    if (point) touchStart.current = { x: point.clientX, y: point.clientY };
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const point = event.changedTouches[0];
    if (!point) return;
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    step(dx < 0 ? 1 : -1);
  };

  const onImageError = (image: ShowcaseImage) => {
    setFailed((currentFailed) => (currentFailed.includes(image.id) ? currentFailed : [...currentFailed, image.id]));
    engine.markReady();
    if (image.id === current?.id) {
      window.setTimeout(() => {
        if (count > 1) step(1);
      }, 120);
    }
  };

  const toggleManual = () => {
    if (visualPaused) {
      setStartedByUser(true);
      engine.play();
    } else {
      engine.pauseManual();
    }
  };

  const captionNode = current ? (
    <div
      key={current.id}
      className={`st-hs-caption${caption === 'below' ? ' st-hs-caption-below' : ''}`}
      aria-live={playing ? 'off' : 'polite'}
    >
      <p className="st-hs-kicker">
        <span className="st-hs-chapter">{chapterLabel}</span>
        <span className="st-hs-kicker-label">{t('hsFeaturedFrame')}</span>
      </p>
      <p className="st-hs-caption-title">{current.title[locale]}</p>
      <p className="st-hs-caption-desc">{current.description[locale]}</p>
    </div>
  ) : null;

  return (
    <div
      ref={stageRef}
      className={['st-hs', className].filter(Boolean).join(' ')}
      style={{ '--st-hs-fade': `${fadeMs}ms`, '--st-hs-hold': `${intervalMs}ms` } as CSSProperties}
      dir={rtl ? 'rtl' : 'ltr'}
      lang={locale}
      role="region"
      aria-roledescription={t('hsCarousel')}
      aria-label={regionLabel ?? t('hsRegion')}
      tabIndex={0}
      data-tier={resolvedTier}
      data-transition={transition}
      data-caption={caption}
      data-chapter={current?.chapter ?? 'stone'}
      data-thumbs={thumbnails ? 'on' : 'off'}
      data-ready={engine.ready ? 'true' : 'false'}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {count === 0 ? (
        <div className="st-hs-empty" role="status">
          <span className="st-hs-empty-mark" aria-hidden="true" />
          <p>{t('hsEmpty')}</p>
        </div>
      ) : (
        <>
          <div className="st-hs-frame">
            <div className="st-hs-stage">
              {visible.map((slideIndex) => {
                const image = usable[slideIndex];
                if (!image) return null;
                const active = slideIndex === index;
                const leaving = !active && slideIndex === previous;
                return (
                  <div
                    key={image.id}
                    className={`st-hs-slide${active ? ' is-active' : ''}${leaving ? ' is-leaving' : ''}`}
                    data-kb={slideIndex % 2}
                    role="group"
                    aria-roledescription={t('hsSlideRole')}
                    aria-label={t('hsSlide', {
                      current: localizeDigits(slideIndex + 1, locale),
                      total: localizeDigits(count, locale),
                    })}
                    aria-hidden={!active}
                  >
                    <SourceSet
                      image={image}
                      sizes={SIZES}
                      locale={locale}
                      active={active}
                      imgRef={settleLoaded}
                      onLoad={engine.markReady}
                      onError={() => onImageError(image)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="st-hs-overlays" aria-hidden="true">
              <span className="st-hs-gradient" />
              <span className="st-hs-vignette" />
              <span className="st-hs-glow" />
              <span className="st-hs-rays">
                <i />
                <i />
              </span>
              <span className="st-hs-particles">
                {PARTICLES.map((particle, particleIndex) => (
                  <i
                    key={particleIndex}
                    style={
                      {
                        '--p-x': `${particle.x}%`,
                        '--p-y': `${particle.y}%`,
                        '--p-delay': `${particle.delay}s`,
                        '--p-duration': `${particle.duration}s`,
                        '--p-size': `${particle.size}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </span>
              <span className="st-hs-grain" />
              <span className="st-hs-border" />
              <span className="st-hs-leak" />
              <span className="st-hs-letterbox" />
            </div>

            <div className="st-hs-top">
              <span key={index} className="st-hs-counter" dir="ltr" aria-hidden="true">
                {localizeDigits(pad(index + 1), locale)} / {localizeDigits(pad(count), locale)}
              </span>

              {count > 1 ? (
                <span className="st-hs-dots" role="group" aria-label={t('hsIndicators')}>
                  {usable.map((image, dotIndex) => (
                    <button
                      key={image.id}
                      type="button"
                      className={`st-hs-dot${dotIndex === index ? ' is-active' : ''}`}
                      aria-label={t('hsGoTo', { title: image.title[locale] })}
                      aria-current={dotIndex === index ? 'true' : undefined}
                      onClick={() => go(dotIndex)}
                    />
                  ))}
                </span>
              ) : null}

              <button
                type="button"
                className="st-hs-icon-btn st-hs-toggle"
                onClick={toggleManual}
                aria-label={visualPaused ? t('hsPlay') : t('hsPause')}
                aria-pressed={visualPaused}
              >
                {visualPaused ? <IconPlay width={18} height={18} /> : <IconPause width={18} height={18} />}
              </button>
            </div>

            {count > 1 ? (
              <>
                <button type="button" className="st-hs-nav st-hs-prev" onClick={() => step(-1)} aria-label={t('hsPrev')}>
                  <IconPrev width={24} height={24} />
                </button>
                <button type="button" className="st-hs-nav st-hs-next" onClick={() => step(1)} aria-label={t('hsNext')}>
                  <IconNext width={24} height={24} />
                </button>
              </>
            ) : null}

            {caption === 'overlay' ? captionNode : null}

            {thumbnails && count > 1 ? (
              <div ref={thumbsRef} className="st-hs-thumbs" role="group" aria-label={t('hsThumbs')}>
                {usable.map((image, thumbIndex) => (
                  <button
                    key={image.id}
                    type="button"
                    className={`st-hs-thumb${thumbIndex === index ? ' is-active' : ''}`}
                    onClick={() => go(thumbIndex)}
                    aria-label={t('hsGoTo', { title: image.title[locale] })}
                    aria-current={thumbIndex === index ? 'true' : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.thumb} alt="" width={80} height={54} loading="lazy" />
                  </button>
                ))}
              </div>
            ) : null}

            <div className="st-hs-progress" aria-hidden="true">
              <span className="st-hs-progress-fill" />
            </div>
          </div>

          {caption === 'below' ? captionNode : null}

          <p className="st-hs-sr" aria-live="polite">
            {visualPaused ? t('hsPaused') : ''}
          </p>
          {!playing && !visualPaused ? <span className="st-hs-sr">{t('hsHoverPaused')}</span> : null}
        </>
      )}
    </div>
  );
}

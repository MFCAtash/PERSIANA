'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type TouchEvent } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import type { ShowcaseImage } from '@/lib/stories/showcase';
import type { ShowcaseCaption, ShowcaseTransition } from './stories/hero-showcase/HeroShowcase';
import { useEffectsTier, useShowcasePause, useShowcasePreloader, type TierPreference } from './stories/hero-showcase/useShowcaseEffects';
import type { PauseReason } from './stories/hero-showcase/useShowcaseEngine';
import { slideshowConfig, slideDurationMs, nextSlideIndex, type SlideshowPlaybackMode } from '@/lib/stories/slideshow';
import { IconNext, IconPause, IconPlay, IconPrev } from './stories/icons';

const SIZES = '(max-width: 767px) 100vw, (max-width: 1499px) 92vw, 1600px';
type Chapter = ShowcaseImage['chapter'];
const TRANSITIONS: ShowcaseTransition[] = ['kenburns', 'crossfade', 'mask', 'blur'];
const INTERVALS = [3000, 4000, 5000, 7000, 9000];

const pad = (n: number) => String(n).padStart(2, '0');

function SourceSet({ image, sizes, locale, active, onLoad, onError }: {
  image: ShowcaseImage; sizes: string; locale: Locale; active: boolean; onLoad: () => void; onError: () => void;
}) {
  return (
    <picture>
      <source type="image/avif" srcSet={image.avifSet} sizes={sizes} />
      <source type="image/webp" srcSet={image.webpSet} sizes={sizes} />
      <img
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

export interface HomeShowcaseProps {
  images: readonly ShowcaseImage[];
  locale: Locale;
  className?: string;
  /** Distinct size + design preset. */
  variant?: HomeShowcaseVariant;
}

export type HomeShowcaseVariant = 'xl-cinema' | 'editorial' | 'sidebar-focus' | 'gallery';

export const HOME_SHOWCASE_VARIANTS: { id: HomeShowcaseVariant; labelFa: string; labelEn: string; note: string }[] = [
  { id: 'xl-cinema', labelFa: 'XL سینمایی + ریل', labelEn: 'XL Cinema + Rail', note: '۴۰٪ بزرگ‌تر، 21/9، سایدبار عریض، هالهٔ طلایی/لاجوردی + انعکاس کف' },
  { id: 'editorial', labelFa: 'ادیتوریال اسپلیت', labelEn: 'Editorial Split', note: 'تقسیمِ تمیز، 3/2، سایدبار باریک‌تر، زیرنویس پایین، لوکس مینیمال' },
  { id: 'sidebar-focus', labelFa: 'تمرکز سایدبار', labelEn: 'Sidebar Focus', note: 'سایدبار عریض/بزرگ، ویور متناسب، امکانات پررنگ' },
  { id: 'gallery', labelFa: 'گالری شبکه‌ای', labelEn: 'Gallery Grid', note: 'ویور بزرگ + نوار/گرید تصاویر، تعامل گالری' },
];

export function HomeShowcase({ images, locale, className, variant = 'xl-cinema' }: HomeShowcaseProps) {
  const t = useTranslations('Stories');
  const tr = (key: string, fallback: string) => (t.has(key) ? t(key) : fallback);

  // advanced controls
  const [intervalMs, setIntervalMs] = useState(slideshowConfig.autoplayDuration);
  const [transition, setTransition] = useState<ShowcaseTransition>('kenburns');
  const [caption, setCaption] = useState<ShowcaseCaption>('overlay');
  const [tier, setTier] = useState<TierPreference>('high');
  const [playbackMode, setPlaybackMode] = useState<SlideshowPlaybackMode>('sequential');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [kenBurns, setKenBurns] = useState(true);
  const [thumbnails, setThumbnails] = useState(true);
  const [sidebar, setSidebar] = useState(true);
  const [autoplay, setAutoplay] = useState(true);
  const [manualPaused, setManualPaused] = useState(false);
  const [compare, setCompare] = useState(false);
  const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('xl');
  const [activeVariant, setActiveVariant] = useState<HomeShowcaseVariant>(variant);

  const { tier: resolvedTier, reducedMotion } = useEffectsTier(tier);
  const [failed, setFailed] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [reasons, setReasons] = useState<PauseReason[]>([]);
  const [shared, setShared] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [starred, setStarred] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try { const raw = window.localStorage.getItem('hw-starred'); return raw ? (JSON.parse(raw) as string[]) : []; } catch { return []; }
  });

  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLUListElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const rtl = locale === 'fa';

  const usable = useMemo(() => images.filter((i) => !failed.includes(i.id)), [images, failed]);
  const count = usable.length;
  const cur = count ? Math.min(index, count - 1) : 0;
  const current = usable[cur];
  const nextIndex = count ? (cur + direction + count) % count : 0;
  const durationMs = useMemo(() => slideDurationMs(intervalMs, slideshowConfig), [intervalMs]);

  const pause = useCallback((reason: PauseReason) => setReasons((r) => (r.includes(reason) ? r : [...r, reason])), []);
  const resume = useCallback((reason: PauseReason) => setReasons((r) => r.filter((x) => x !== reason)), []);
  useShowcasePause(stageRef, pause, resume);
  useShowcasePreloader(usable, cur);

  // Deep link: a share link like #frame=<id> opens on that exact frame.
  useEffect(() => {
    const match = /(?:^|[#&])frame=([^&]+)/.exec(window.location.hash);
    if (!match) return;
    const target = images.findIndex((image) => image.id === decodeURIComponent(match[1] ?? ''));
    if (target < 0) return;
    // Defer one frame: reading the URL is an external system, so the update lands in a
    // callback rather than synchronously inside the effect (no cascading render).
    const id = window.requestAnimationFrame(() => setIndex(target));
    return () => window.cancelAnimationFrame(id);
    // Read the hash once on mount; `images` is a stable list for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const running = ready && reasons.length === 0 && autoplay && !manualPaused && !reducedMotion && count > 1;
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef(0);

  // single-clock requestAnimationFrame engine; drives slide index AND progress.
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const step = (timestamp: number) => {
      if (!lastFrameRef.current) lastFrameRef.current = timestamp;
      const delta = Math.min(Math.max(timestamp - lastFrameRef.current, 0), 250);
      lastFrameRef.current = timestamp;
      elapsedRef.current += delta;
      const progress = Math.min(elapsedRef.current / Math.max(durationMs, 1), 1);
      const node = stageRef.current;
      if (node) node.style.setProperty('--hw-progress', progress.toFixed(4));
      if (progress >= 1) {
        elapsedRef.current = 0;
        if (node) node.style.setProperty('--hw-progress', '0');
        setPrevious(cur);
        setIndex(nextSlideIndex(cur, count, playbackMode, true, Math.random));
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); lastFrameRef.current = 0; };
  }, [running, durationMs, count, cur, playbackMode]);

  useEffect(() => {
    elapsedRef.current = 0;
    stageRef.current?.style.setProperty('--hw-progress', '0');
  }, [cur, durationMs]);

  const go = useCallback((target: number) => {
    if (count < 1) return;
    const t = ((target % count) + count) % count;
    const apply = () => { setPrevious(cur); setIndex(t); };
    // view-transition API for a cinematic cross-fade; falls back gracefully
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (typeof doc.startViewTransition === 'function') doc.startViewTransition(apply);
    else apply();
  }, [count, cur]);

  const step = (dir: 1 | -1) => go(cur + dir * direction);
  const toggleManual = () => setManualPaused((m) => !m);
  // roving-tabindex keyboard on the sidebar listbox
  const onSideKey = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') { event.preventDefault(); go(cur + 1); }
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') { event.preventDefault(); go(cur - 1); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(count - 1); }
  };
  const onImageError = (id: string) => { setFailed((f) => (f.includes(id) ? f : [...f, id])); setReady(true); };

  // keep active thumb/sidebar item visible without scrolling the page
  useEffect(() => {
    const scrollInto = (container: HTMLElement | null, sel: string) => {
      if (!container) return;
      const active = container.querySelector<HTMLElement>(sel);
      if (!active) return;
      const box = container.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (item.top < box.top) container.scrollTop -= box.top - item.top + 6;
      else if (item.bottom > box.bottom) container.scrollTop += item.bottom - box.bottom + 6;
      if (item.left < box.left) container.scrollLeft -= box.left - item.left + 6;
      else if (item.right > box.right) container.scrollLeft += item.right - box.left + 6;
    };
    scrollInto(thumbsRef.current, '.hw-thumb.is-active');
    scrollInto(sideRef.current, '.hw-side-item.is-active');
  }, [cur, thumbnails, sidebar]);

  // ResizeObserver: expose available space for fluid sizing (no new dep)
  useEffect(() => {
    const node = stageRef.current; if (!node || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width, height } = e.contentRect;
        node.style.setProperty('--hw-available-width', `${Math.round(width)}px`);
        node.style.setProperty('--hw-available-height', `${Math.round(height)}px`);
      }
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  // fullscreen
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleFullscreen = async () => {
    const node = stageRef.current;
    if (!node) return;
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
    else await node.requestFullscreen?.().catch(() => undefined);
  };

  // toggleStar updates state + persists; initial value read once in useState.
  const toggleStar = (id: string) => {
    setStarred((s) => {
      const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
      try { localStorage.setItem('hw-starred', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const share = async () => {
    const base = typeof window !== 'undefined' ? (window.location.href.split('#')[0] ?? '') : '';
    const url = current ? `${base}#frame=${encodeURIComponent(current.id)}` : base;
    const data = { title: current?.title[locale] ?? 'PERSIANA', url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard?.writeText(url); }
      setShared(true); window.setTimeout(() => setShared(false), 1400);
    } catch { /* user cancelled */ }
  };

  // keyboard + swipe + pointer drag
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const horiz = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
    const vert = event.key === 'ArrowDown' || event.key === 'ArrowUp';
    if (horiz) { event.preventDefault(); const fwd = event.key === 'ArrowRight'; step(rtl ? (fwd ? -1 : 1) : fwd ? 1 : -1); }
    else if (vert) { event.preventDefault(); step(event.key === 'ArrowDown' ? 1 : -1); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(count - 1); }
    else if (event.key === ' ' || event.key === 'Spacebar') { event.preventDefault(); toggleManual(); }
    else if (event.key === 'Escape' && isFullscreen) { event.preventDefault(); void document.exitFullscreen(); }
  };
  const onTouchStart = (e: TouchEvent) => { const p = e.touches[0]; if (p) touchStart.current = { x: p.clientX, y: p.clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    const s = touchStart.current; touchStart.current = null; const p = e.changedTouches[0]; if (!s || !p) return;
    const dx = p.clientX - s.x; const dy = p.clientY - s.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    step(dx < 0 ? 1 : -1);
  };
  const pointerDownX = useRef<number | null>(null);
  const onInteractive = (e: PointerEvent) => Boolean((e.target as HTMLElement | null)?.closest('button, a, [role="button"], input, select, textarea'));
  const onPointerDown = (e: PointerEvent) => { if (onInteractive(e)) { pointerDownX.current = null; return; } pointerDownX.current = e.clientX; };
  const onPointerUp = (e: PointerEvent) => { if (pointerDownX.current === null) return; if (onInteractive(e)) { pointerDownX.current = null; return; } const dx = e.clientX - pointerDownX.current; pointerDownX.current = null; if (Math.abs(dx) >= 52) step(dx < 0 ? 1 : -1); };

  const chapterLabel = (chapter: Chapter) => t(`hsChapter${chapter.charAt(0).toUpperCase()}${chapter.slice(1)}`);
  const visiblePaused = manualPaused || (reducedMotion && !running);
  // derive the underlying heritage work slug from the media path; skip synthetic /media/showcase frames
  const workSlug = current && current.src.startsWith('/media/') && current.src.split('/')[2] !== 'showcase' ? current.src.split('/')[2] : null;
  const visibleSet = useMemo(() => {
    const set = new Set<number>(); if (count) { set.add(cur); if (previous !== null) set.add(previous); set.add(nextIndex); } return [...set];
  }, [count, cur, previous, nextIndex]);

  const captionNode = current ? (
    <div className={`hw-caption${caption === 'below' ? ' hw-caption-below' : ''}`} aria-live={running ? 'off' : 'polite'} key={current.id}>
      <p className="hw-kicker">
        <span className="hw-chapter">{chapterLabel(current.chapter)}</span>
        <span className="hw-kicker-label">{t('hsFeaturedFrame')}</span>
      </p>
      <p className="hw-caption-title">{current.title[locale]}</p>
      <p className="hw-caption-desc">{current.description[locale]}</p>
      <p className="hw-caption-meta">
        {current.category} · <span dir="ltr">{current.width}×{current.height}</span>
      </p>
      {/* links to underlying artwork + story */}
      <p className="hw-caption-links">
        {workSlug ? <a className="hw-link" href={`/${locale}/works/${workSlug}`}>{tr('hwOpenWork', t('moreInfo'))}</a> : null}
        <a className="hw-link" href={`/${locale}/stories`}>{t('homeOverline')}</a>
      </p>
    </div>
  ) : null;

  return (
    <div
      ref={stageRef}
      className={['hw', className, `hw-variant-${activeVariant}`, `hw-size-${size}`, `hw-tier-${resolvedTier}`, `hw-chapter-${current?.chapter ?? 'stone'}`, `hw-transition-${transition}`].filter(Boolean).join(' ')}
      style={{ '--hw-fade': `${slideshowConfig.transitionDuration}ms`, '--hw-hold': `${durationMs}ms`, '--hw-progress': 0 } as CSSProperties}
      dir={rtl ? 'rtl' : 'ltr'}
      lang={locale}
      role="region"
      aria-roledescription={t('hsCarousel')}
      aria-label={t('hsRegion')}
      tabIndex={0}
      data-tier={resolvedTier}
      data-transition={transition}
      data-caption={caption}
      data-chapter={current?.chapter ?? 'stone'}
      data-thumbs={thumbnails ? 'on' : 'off'}
      data-sidebar={sidebar ? 'on' : 'off'}
      data-ready={ready ? 'true' : 'false'}
      data-playing={running ? 'true' : 'false'}
      data-reduced={reducedMotion ? 'true' : 'false'}
      data-kenburns={kenBurns ? 'on' : 'off'}
      data-mode={playbackMode}
      data-variant={activeVariant}
      data-size={size}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {count === 0 ? (
        <div className="hw-empty" role="status"><span className="hw-empty-mark" aria-hidden="true" /><p>{t('hsEmpty')}</p></div>
      ) : (
        <div className="hw-layout">
          {/* REAL VERTICAL SIDEBAR */}
          {sidebar ? (
            <aside className="hw-side" aria-label={t('hsThumbs')}>
              <div className="hw-side-head">
                <span className="hw-side-title">{tr('hsGalleryTitle', t('hsThumbs'))}</span>
                <span className="hw-side-count" dir="ltr">{localizeDigits(pad(cur + 1), locale)} / {localizeDigits(pad(count), locale)}</span>
              </div>
              <ul ref={sideRef} className="hw-side-list" role="list" aria-label={t('hsThumbs')} onKeyDown={onSideKey}>
                {usable.map((image, i) => (
                  <li key={image.id} role="listitem">
                    <button type="button" id={`hw-side-item-${image.id}`} className={`hw-side-item${i === cur ? ' is-active' : ''}`} onClick={() => go(i)} aria-current={i === cur ? 'true' : undefined} tabIndex={i === cur ? 0 : -1}>
                      <span className="hw-side-img">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.thumb} alt="" width={120} height={80} loading="lazy" decoding="async" />
                      </span>
                      <span className="hw-side-text"><strong>{image.title[locale]}</strong><small>{chapterLabel(image.chapter)}</small></span>
                      <span className="hw-side-bar" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}

          <div className="hw-main">
            {/* VIEWER */}
            <div className="hw-frame" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
              <div className="hw-stage">
                {visibleSet.map((slideIndex) => {
                  const image = usable[slideIndex]; if (!image) return null;
                  const active = slideIndex === cur; const leaving = !active && slideIndex === previous;
                  return (
                    <div key={image.id} className={`hw-slide${active ? ' is-active' : ''}${leaving ? ' is-leaving' : ''}`} data-kb={slideIndex % 2} role="group" aria-roledescription={t('hsSlideRole')} aria-label={t('hsSlide', { current: localizeDigits(slideIndex + 1, locale), total: localizeDigits(count, locale) })} aria-hidden={!active}>
                      <SourceSet image={image} sizes={SIZES} locale={locale} active={active} onLoad={() => setReady(true)} onError={() => onImageError(image.id)} />
                      {/* Decorative, aria-hidden compare thumbnail on a fixed-ratio stage; <Picture> would add a layout box for no benefit. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {compare ? <span className="hw-compare" aria-hidden="true"><img src={image.thumb} alt="" /></span> : null}
                      <span className="hw-reflect" aria-hidden="true" />
                    </div>
                  );
                })}
              </div>

              <div className="hw-overlays" aria-hidden="true">
                <span className="hw-gradient" /><span className="hw-vignette" /><span className="hw-glow" /><span className="hw-rim" /><span className="hw-glint" />
                <span className="hw-rays"><i /><i /></span><span className="hw-grain" /><span className="hw-border" /><span className="hw-letterbox" />
              </div>

              <div className="hw-top">
                <span key={cur} className="hw-counter" dir="ltr" aria-hidden="true">{localizeDigits(pad(cur + 1), locale)} / {localizeDigits(pad(count), locale)}</span>
                <span className="hw-chip" dir="ltr" aria-hidden="true">{tr('hsHold','3s')}</span>
                {count > 1 ? (
                  <span className="hw-dots" role="group" aria-label={t('hsIndicators')}>
                    {usable.map((image, dotIndex) => (
                      <button key={image.id} type="button" className={`hw-dot${dotIndex === cur ? ' is-active' : ''}`} aria-label={t('hsGoTo', { title: image.title[locale] })} aria-current={dotIndex === cur ? 'true' : undefined} onClick={() => go(dotIndex)} />
                    ))}
                  </span>
                ) : null}
                <button type="button" className="hw-icon-btn hw-toggle" onClick={toggleManual} aria-label={visiblePaused ? t('hsPlay') : t('hsPause')} aria-pressed={visiblePaused}>{visiblePaused ? <IconPlay width={18} height={18} /> : <IconPause width={18} height={18} />}</button>
              </div>

              {count > 1 ? (
                <>
                  <button type="button" className="hw-nav hw-prev" onClick={() => go(cur - 1)} aria-label={t('hsPrev')}><IconPrev width={24} height={24} /></button>
                  <button type="button" className="hw-nav hw-next" onClick={() => go(cur + 1)} aria-label={t('hsNext')}><IconNext width={24} height={24} /></button>
                </>
              ) : null}

              {/* star + share + fullscreen + compare */}
              <div className="hw-extra">
                <button type="button" className="hw-icon-btn" onClick={() => current && toggleStar(current.id)} aria-pressed={current ? starred.includes(current.id) : false} aria-label={tr('hsFavorite','favorite')}>{current && starred.includes(current.id) ? '★' : '☆'}</button>
                <button type="button" className="hw-icon-btn" onClick={share} aria-label={tr('hsShare','share')}>{shared ? '✓' : '↗'}</button>
                <button type="button" className="hw-icon-btn" onClick={() => setCompare((c) => !c)} aria-pressed={compare} aria-label={tr('hsCompare','compare')}>⧉</button>
                <button type="button" className="hw-icon-btn" onClick={() => void toggleFullscreen()} aria-pressed={isFullscreen} aria-label={tr('hsFullscreen','fullscreen')}>⛶</button>
              </div>

              {caption === 'overlay' ? captionNode : null}
              <div className="hw-progress" aria-hidden="true"><span className="hw-progress-fill" /></div>
            </div>
            {caption === 'below' ? captionNode : null}

            {/* BOTTOM STRIP (in addition to sidebar) */}
            {thumbnails && count > 1 ? (
              <div ref={thumbsRef} className="hw-thumbs" role="group" aria-label={t('hsThumbs')}>
                {usable.map((image, thumbIndex) => (
                  <button key={image.id} type="button" className={`hw-thumb${thumbIndex === cur ? ' is-active' : ''}`} onClick={() => go(thumbIndex)} aria-label={t('hsGoTo', { title: image.title[locale] })} aria-current={thumbIndex === cur ? 'true' : undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.thumb} alt="" width={80} height={54} loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            ) : null}

            {/* ADVANCED CONTROLS */}
            <div className="hw-controls" role="group" aria-label={tr('hsControls','controls')}>
              <button type="button" className="hw-btn" onClick={() => setControlsOpen((o) => !o)} aria-expanded={controlsOpen} aria-label={tr('hsControls','controls')}>⚙</button>
              <label className="hw-chk"><input type="checkbox" checked={autoplay} onChange={(e) => setAutoplay(e.target.checked)} /> {tr('hsAutoplay','autoplay')}</label>
              <label className="hw-chk"><input type="checkbox" checked={kenBurns} onChange={(e) => setKenBurns(e.target.checked)} /> Ken Burns</label>
              <label className="hw-chk"><input type="checkbox" checked={sidebar} onChange={(e) => setSidebar(e.target.checked)} /> {tr('hsSidebar','sidebar')}</label>
              <label className="hw-chk"><input type="checkbox" checked={thumbnails} onChange={(e) => setThumbnails(e.target.checked)} /> {tr('hsThumbsOn','thumbs')}</label>
              <label className="hw-chk">size
                <select className="hw-size-select" value={size} onChange={(e) => setSize(e.target.value as 'sm' | 'md' | 'lg' | 'xl')}>
                  <option value="sm">SM</option><option value="md">MD</option><option value="lg">LG</option><option value="xl">XL (+40%)</option>
                </select>
              </label>
              <label className="hw-chk">model
                <select className="hw-variant-select" value={activeVariant} onChange={(e) => setActiveVariant(e.target.value as HomeShowcaseVariant)}>
                  {HOME_SHOWCASE_VARIANTS.map((v) => <option key={v.id} value={v.id}>{v.labelEn}</option>)}
                </select>
              </label>
              {controlsOpen ? (
                <div className="hw-panel">
                  <label>{tr('hsIntervalLabel','interval')}
                    <select value={intervalMs} onChange={(e) => setIntervalMs(Number(e.target.value))}>{INTERVALS.map((v) => <option key={v} value={v}>{v / 1000}s</option>)}</select>
                  </label>
                  <label>{tr('hsTransitionLabel','transition')}
                    <select value={transition} onChange={(e) => setTransition(e.target.value as ShowcaseTransition)}>{TRANSITIONS.map((v) => <option key={v} value={v}>{v}</option>)}</select>
                  </label>
                  <label>{tr('hsCaptionLabel','caption')}
                    <select value={caption} onChange={(e) => setCaption(e.target.value as ShowcaseCaption)}>{(['overlay', 'below', 'none'] as ShowcaseCaption[]).map((v) => <option key={v} value={v}>{v}</option>)}</select>
                  </label>
                  <label>{tr('hsTierLabel','tier')}
                    <select value={tier} onChange={(e) => setTier(e.target.value as TierPreference)}>{(['auto', 'high', 'medium', 'low'] as TierPreference[]).map((v) => <option key={v} value={v}>{v}</option>)}</select>
                  </label>
                  <label>{tr('hsPlaybackMode','mode')}
                    <select value={playbackMode} onChange={(e) => setPlaybackMode(e.target.value as SlideshowPlaybackMode)}><option value="sequential">sequential</option><option value="shuffle">shuffle</option></select>
                  </label>
                  <label>{tr('hsDirection','direction')}
                    <select value={direction} onChange={(e) => setDirection(Number(e.target.value) as 1 | -1)}><option value={1}>forward</option><option value={-1}>reverse</option></select>
                  </label>
                </div>
              ) : null}
            </div>

            <p className="hw-sr" aria-live="polite">{visiblePaused ? t('hsPaused') : ''}</p>
            {!running && !visiblePaused ? <span className="hw-sr">{t('hsHoverPaused')}</span> : null}
          </div>
        </div>
      )}
    </div>
  );
}

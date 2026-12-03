'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { episodesOf, getSeriesBySlug, SERIES_BY_ID } from '@/lib/stories/data';
import { formatPlaybackTime } from '@/lib/stories/format';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { IconInfo, IconPlay, IconSparkle } from './icons';

export function FeaturedHero({ story, locale, headingId = 'st-hero-title' }: { story: Story; locale: Locale; headingId?: string }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const [preview, setPreview] = useState(false);
  const timer = useRef<number | null>(null);
  const series = story.seriesId ? SERIES_BY_ID.get(story.seriesId) : undefined;
  const seriesSlug = series ? getSeriesBySlug(series.slug)?.slug : undefined;
  const episodes = episodesOf(story.seriesId);
  const saved = state.progress[story.slug];
  const ratio = progressRatio(saved);

  const enter = () => {
    timer.current = window.setTimeout(() => setPreview(true), 500);
  };
  const leave = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setPreview(false);
  };

  return (
    <section className="st-hero" aria-labelledby={headingId} onPointerEnter={enter} onPointerLeave={leave}>
      <div className="st-hero-frame">
        <div className="st-hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.poster} alt="" width={1280} height={720} fetchPriority="high" decoding="async" />
          {preview ? <video className="st-hero-preview" src={story.src} muted loop autoPlay playsInline preload="none" aria-hidden="true" /> : null}
        </div>
        <div className="st-hero-shade" aria-hidden="true" />
        <div className="st-hero-ornament" aria-hidden="true" />

        <div className="st-hero-inner">
          <div className="st-hero-copy">
            <p className="st-hero-kicker">
              <IconSparkle width={14} height={14} />
              {t('featuredStory')}
              {series ? <span className="st-dot">·</span> : null}
              {series ? <Link className="st-hero-series" href={`/stories/series/${series.slug}`}>{series.title[locale]}</Link> : null}
            </p>
            <h2 className="st-hero-title" id={headingId}>{story.title[locale]}</h2>
            <p className="st-hero-lead">{story.description[locale]}</p>
            <div className="st-hero-meta">
              <span className="st-chip-solid">{formatPlaybackTime(story.duration, locale)}</span>
              {story.location ? <span>{story.location[locale]}</span> : null}
              {series ? <span>{t('episodeCount', { count: localizeDigits(episodes.length, locale) })}</span> : null}
              <span>{story.creator[locale]}</span>
            </div>
            <div className="st-hero-actions">
              <Link className="st-btn st-btn-gold st-btn-lg" href={`/stories/${story.slug}`}>
                <IconPlay width={18} height={18} />
                {ratio > 0.02 ? t('continueWatching') : t('watchNow')}
              </Link>
              <Link className="st-btn st-btn-ghost st-btn-lg" href={`/stories/${story.slug}`}>
                <IconInfo width={18} height={18} />
                {t('moreInfo')}
              </Link>
            </div>
            {ratio > 0.02 ? (
              <div className="st-hero-progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${ratio})` }} />
              </div>
            ) : null}
          </div>

          <aside className="st-hero-side" aria-label={t('featured')}>
            {series && seriesSlug ? (
              <>
                <p className="st-hero-side-title">{series.title[locale]}</p>
                <ol className="st-hero-episodes">
                  {episodes.slice(0, 4).map((episode) => {
                    const active = episode.slug === story.slug;
                    const done = state.progress[episode.slug]?.completed;
                    return (
                      <li key={episode.slug}>
                        <Link href={`/stories/${episode.slug}`} className={active ? 'is-active' : undefined}>
                          <span className="st-hero-ep-num">{done ? '✓' : localizeDigits(episode.episodeNumber ?? 1, locale)}</span>
                          <span className="st-hero-ep-title">{episode.title[locale]}</span>
                          <span className="st-hero-ep-time">{formatPlaybackTime(episode.duration, locale)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
                <Link className="st-hero-side-link" href={`/stories/series/${series.slug}`}>
                  {t('viewSeries')} →
                </Link>
              </>
            ) : (
              <>
                <p className="st-hero-side-title">{t('aboutThisFilm')}</p>
                <p className="st-hero-side-copy">{story.description[locale]}</p>
              </>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}

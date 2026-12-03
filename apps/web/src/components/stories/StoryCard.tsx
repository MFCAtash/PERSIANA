'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { formatPlaybackTime, formatStoryDate } from '@/lib/stories/format';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import { episodesOf, SERIES_BY_ID } from '@/lib/stories/data';
import type { Story } from '@/lib/stories/types';
import { IconHeart, IconPlay } from './icons';

export function StoryCard({
  story,
  locale,
  variant = 'default',
  preview = false,
  showDescription = false,
}: {
  story: Story;
  locale: Locale;
  variant?: 'default' | 'wide' | 'poster' | 'glass';
  preview?: boolean;
  showDescription?: boolean;
}) {
  const t = useTranslations('Stories');
  const { state, favorites, toggleFavorite } = useStoryState();
  const [hover, setHover] = useState(false);
  const timer = useRef<number | null>(null);
  const series = story.seriesId ? SERIES_BY_ID.get(story.seriesId) : undefined;
  const episodes = episodesOf(story.seriesId);
  const saved = state.progress[story.slug];
  const ratio = progressRatio(saved);
  const isFavorite = favorites.has(story.slug);

  const enter = () => {
    if (!preview) return;
    timer.current = window.setTimeout(() => setHover(true), 380);
  };
  const leave = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setHover(false);
  };

  return (
    <article className={`st-card st-card-${variant}`} onPointerEnter={enter} onPointerLeave={leave}>
      <Link className="st-card-link" href={`/stories/${story.slug}`} aria-label={story.title[locale]}>
        <span className="st-card-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.poster} alt="" width={1280} height={720} loading="lazy" decoding="async" />
          {hover ? (
            <video className="st-card-preview" src={story.src} muted loop autoPlay playsInline preload="none" aria-hidden="true" />
          ) : null}
          <span className="st-card-shade" aria-hidden="true" />
          <span className="st-card-play" aria-hidden="true">
            <IconPlay width={22} height={22} />
          </span>
          {story.featured ? <span className="st-card-flag">{t('featured')}</span> : null}
          <span className="st-card-duration">{formatPlaybackTime(story.duration, locale)}</span>
          {ratio > 0.02 ? (
            <span className="st-card-progress" aria-hidden="true">
              <span style={{ transform: `scaleX(${ratio})` }} />
            </span>
          ) : null}
        </span>
        <span className="st-card-body">
          {series ? (
            <span className="st-card-kicker">
              {t('episodeOf', { number: localizeDigits(story.episodeNumber ?? 1, locale), total: localizeDigits(episodes.length, locale) })} · {series.title[locale]}
            </span>
          ) : (
            <span className="st-card-kicker">{story.location ? story.location[locale] : t('standalone')}</span>
          )}
          <span className="st-card-title">{story.title[locale]}</span>
          {showDescription ? <span className="st-card-desc">{story.description[locale]}</span> : null}
          <span className="st-card-meta">
            <span>{formatStoryDate(story.publishedAt, locale)}</span>
            {saved && !saved.completed && ratio > 0.02 ? <span className="st-card-resume">{t('continueFrom', { time: formatPlaybackTime(saved.position, locale) })}</span> : null}
            {saved?.completed ? <span className="st-card-done">{t('watched')}</span> : null}
          </span>
        </span>
      </Link>
      <button
        type="button"
        className={`st-fav${isFavorite ? ' is-on' : ''}`}
        aria-pressed={isFavorite}
        aria-label={t('favoriteLabel', { title: story.title[locale] })}
        onClick={(event) => {
          event.preventDefault();
          toggleFavorite(story.slug);
        }}
      >
        <IconHeart width={18} height={18} />
      </button>
    </article>
  );
}

export function SeriesCard({ seriesId, locale }: { seriesId: string; locale: Locale }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const series = SERIES_BY_ID.get(seriesId);
  const episodes = episodesOf(seriesId);
  if (!series || episodes.length === 0) return null;
  const watched = episodes.filter((e) => state.progress[e.slug]?.completed).length;
  const current = episodes.find((e) => {
    const p = state.progress[e.slug];
    return p && !p.completed && p.position > 3;
  });
  return (
    <article className="st-series-card">
      <Link className="st-series-link" href={`/stories/series/${series.slug}`}>
        <span className="st-series-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={series.poster} alt="" width={1280} height={720} loading="lazy" decoding="async" />
          <span className="st-series-shade" aria-hidden="true" />
          <span className="st-series-count">{t('episodeCount', { count: localizeDigits(episodes.length, locale) })}</span>
          <span className="st-series-pips" aria-hidden="true">
            {episodes.map((e) => (
              <span key={e.slug} className={state.progress[e.slug]?.completed ? 'is-done' : state.progress[e.slug]?.position ? 'is-part' : ''} />
            ))}
          </span>
        </span>
        <span className="st-series-body">
          <span className="st-card-kicker">{t('documentarySeries')}</span>
          <span className="st-card-title">{series.title[locale]}</span>
          <span className="st-card-desc">{series.description[locale]}</span>
          <span className="st-card-meta">
            <span>{t('watchedOf', { watched: localizeDigits(watched, locale), total: localizeDigits(episodes.length, locale) })}</span>
            {current ? <span className="st-card-resume">{t('continueFrom', { time: formatPlaybackTime(state.progress[current.slug]?.position ?? 0, locale) })}</span> : null}
          </span>
        </span>
      </Link>
    </article>
  );
}

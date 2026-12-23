'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { formatPlaybackTime, formatStoryDate } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import { episodesOf, SERIES_BY_ID } from '@/lib/stories/data';
import type { Story } from '@/lib/stories/types';
import { Picture } from '../Picture';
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
  variant?: 'default' | 'wide' | 'poster' | 'glass' | 'tile';
  preview?: boolean;
  showDescription?: boolean;
}) {
  const tile = variant === 'tile';
  const t = useTranslations('Stories');
  const { state, favorites, toggleFavorite } = useStoryState();
  const [hover, setHover] = useState(false);
  const timer = useRef<number | null>(null);
  const series = story.seriesId ? SERIES_BY_ID.get(story.seriesId) : undefined;
  const episodes = episodesOf(story.seriesId);
  const saved = state.progress[story.slug];
  const ratio = progressRatio(saved);
  const isFavorite = favorites.has(story.slug);
  const poster = storyPoster(story.poster);
  const sizes = tile
    ? '(min-width: 1200px) 200px, (min-width: 768px) 22vw, 44vw'
    : variant === 'wide'
      ? '(min-width: 1024px) 900px, 100vw'
      : '(min-width: 1200px) 320px, (min-width: 900px) 32vw, (min-width: 600px) 46vw, 100vw';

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
      <Link className="st-card-link" href={`/stories/${story.slug}`}>
        <span className="st-card-media">
          <Picture sources={poster.sources} src={poster.src} alt="" width={poster.width} height={poster.height} sizes={sizes} />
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
          {!tile && series ? (
            <span className="st-card-kicker">
              {t('episodeOf', { number: localizeDigits(story.episodeNumber ?? 1, locale), total: localizeDigits(episodes.length, locale) })} · {series.title[locale]}
            </span>
          ) : null}
          {!tile && !series ? (
            <span className="st-card-kicker">{story.location ? story.location[locale] : t('standalone')}</span>
          ) : null}
          <span className="st-card-title">{story.title[locale]}</span>
          {!tile && showDescription ? <span className="st-card-desc">{story.description[locale]}</span> : null}
          {tile ? (
            (saved && !saved.completed && ratio > 0.02) || saved?.completed ? (
              <span className="st-card-meta">
                {saved && !saved.completed && ratio > 0.02 ? <span className="st-card-resume">{t('continueFrom', { time: formatPlaybackTime(saved.position, locale) })}</span> : null}
                {saved?.completed ? <span className="st-card-done">{t('watched')}</span> : null}
              </span>
            ) : null
          ) : (
            <span className="st-card-meta">
              <span>{formatStoryDate(story.publishedAt, locale)}</span>
              {saved && !saved.completed && ratio > 0.02 ? <span className="st-card-resume">{t('continueFrom', { time: formatPlaybackTime(saved.position, locale) })}</span> : null}
              {saved?.completed ? <span className="st-card-done">{t('watched')}</span> : null}
            </span>
          )}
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
  const poster = storyPoster(series.poster);
  return (
    <article className="st-series-card">
      <Link className="st-series-link" href={`/stories/series/${series.slug}`}>
        <span className="st-series-media">
          <Picture
            sources={poster.sources}
            src={poster.src}
            alt=""
            width={poster.width}
            height={poster.height}
            sizes="(min-width: 1200px) 380px, (min-width: 700px) 46vw, 100vw"
          />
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

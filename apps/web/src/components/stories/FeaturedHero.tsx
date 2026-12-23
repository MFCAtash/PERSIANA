'use client';

import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { episodesOf, getSeriesBySlug, SERIES_BY_ID } from '@/lib/stories/data';
import { formatPlaybackTime } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';
import { HERO_SHOWCASE_DEFAULTS, HERO_SHOWCASE_IMAGES } from '@/lib/stories/showcase';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { Picture } from '../Picture';
import { HeroShowcase } from './hero-showcase/HeroShowcase';
import { IconInfo, IconPlay, IconSparkle } from './icons';

export function FeaturedHero({
  story,
  locale,
  headingId = 'st-hero-title',
  labelOverride,
  appearance = 'showcase',
}: {
  story: Story;
  locale: Locale;
  headingId?: string;
  /** Unique variant name; disambiguates landmarks when several previews share a page (e.g. design lab). */
  labelOverride?: string;
  /**
   * `showcase` is the full HeroShowcase presentation used by the design lab.
   * `cinema` is the compact «ویترین سینمایی» banner for the top of /stories:
   * the featured film's own poster, overlay copy and a gold play button.
   */
  appearance?: 'showcase' | 'cinema';
}) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const series = story.seriesId ? SERIES_BY_ID.get(story.seriesId) : undefined;
  const seriesSlug = series ? getSeriesBySlug(series.slug)?.slug : undefined;
  const episodes = episodesOf(story.seriesId);
  const saved = state.progress[story.slug];
  const ratio = progressRatio(saved);

  const storyTitle = story.title[locale];
  const sectionName = labelOverride ? `${storyTitle} — ${labelOverride}` : undefined;
  const primaryLabel = ratio > 0.02 ? t('continueWatching') : t('watchNow');

  if (appearance === 'cinema') {
    const poster = storyPoster(story.poster);
    return (
      <section
        className="st-cinema"
        {...(sectionName ? { 'aria-label': sectionName } : { 'aria-labelledby': headingId })}
      >
        <div className="st-cinema-frame">
          <Picture
            sources={poster.sources}
            src={poster.src}
            alt={storyTitle}
            width={poster.width}
            height={poster.height}
            sizes="(min-width: 1280px) 1200px, 94vw"
            priority
          />
          <span className="st-cinema-shade" aria-hidden="true" />
          <div className="st-cinema-copy">
            <p className="st-cinema-tags">
              <span className="st-cinema-tag">
                <IconSparkle width={13} height={13} />
                {t('featuredStory')}
              </span>
              {series ? (
                <Link className="st-cinema-series" href={`/stories/series/${series.slug}`}>
                  {series.title[locale]}
                </Link>
              ) : null}
              <span className="st-cinema-meta">
                <span>{formatPlaybackTime(story.duration, locale)}</span>
                {story.location ? <span>{story.location[locale]}</span> : null}
              </span>
            </p>
            <h2 className="st-cinema-title" id={headingId}>{storyTitle}</h2>
            <p className="st-cinema-lead">{story.description[locale]}</p>
            <div className="st-cinema-actions">
              <Link className="st-cinema-play" href={`/stories/${story.slug}`}>
                <span className="st-cinema-play-icon" aria-hidden="true">
                  <IconPlay width={15} height={15} />
                </span>
                {primaryLabel}
              </Link>
              <Link className="st-cinema-more" href={`/stories/${story.slug}`}>
                <IconInfo width={16} height={16} />
                {t('moreInfo')}
              </Link>
              {series ? (
                <span className="st-cinema-extra">
                  {t('episodeCount', { count: localizeDigits(episodes.length, locale) })}
                </span>
              ) : null}
              <span className="st-cinema-extra">{story.creator[locale]}</span>
            </div>
            {ratio > 0.02 ? (
              <div
                className="st-cinema-progress"
                role="progressbar"
                aria-label={t('continueWatching')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(ratio * 100)}
              >
                <span style={{ transform: `scaleX(${ratio})` }} />
              </div>
            ) : null}
          </div>
          <Link
            className="st-cinema-disc"
            href={`/stories/${story.slug}`}
            aria-label={`${primaryLabel} — ${storyTitle}`}
          >
            <IconPlay width={22} height={22} />
          </Link>
        </div>
        {series && episodes.length > 0 ? (
          <ol className="st-cinema-episodes" aria-label={series.title[locale]}>
            {episodes.slice(0, 4).map((episode) => {
              const active = episode.slug === story.slug;
              const done = state.progress[episode.slug]?.completed;
              return (
                <li key={episode.slug}>
                  <Link
                    href={`/stories/${episode.slug}`}
                    className={active ? 'is-active' : undefined}
                    aria-current={active ? 'true' : undefined}
                  >
                    <span className="st-cinema-ep-num">
                      {done ? '✓' : localizeDigits(episode.episodeNumber ?? 1, locale)}
                    </span>
                    <span className="st-cinema-ep-title">{episode.title[locale]}</span>
                    <span className="st-cinema-ep-time">{formatPlaybackTime(episode.duration, locale)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : null}
      </section>
    );
  }

  return (
    <section
      className="st-hero"
      {...(sectionName ? { 'aria-label': sectionName } : { 'aria-labelledby': headingId })}
    >
      {/* The old auto-playing films are replaced by a curated image showcase.
          No film plays above the page and no editorial text sits on a video. */}
      <div className="st-hero-frame">
        <HeroShowcase
          images={HERO_SHOWCASE_IMAGES}
          locale={locale}
          intervalMs={HERO_SHOWCASE_DEFAULTS.intervalMs}
          fadeMs={HERO_SHOWCASE_DEFAULTS.fadeMs}
          transition={HERO_SHOWCASE_DEFAULTS.transition}
          caption={HERO_SHOWCASE_DEFAULTS.caption}
          thumbnails={HERO_SHOWCASE_DEFAULTS.thumbnails}
          tier={HERO_SHOWCASE_DEFAULTS.tier}
          regionLabel={labelOverride ? `${t('hsRegion')} — ${labelOverride}` : undefined}
        />
      </div>

      <div className="st-hero-inner">
        <div className="st-hero-copy">
          <p className="st-hero-kicker">
            <IconSparkle width={14} height={14} />
            {t('featuredStory')}
            {series ? <span className="st-dot">·</span> : null}
            {series ? <Link className="st-hero-series" href={`/stories/series/${series.slug}`}>{series.title[locale]}</Link> : null}
          </p>
          <h2 className="st-hero-title" id={headingId}>{storyTitle}</h2>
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

        {/* Compact episode strip — below the video, never over it. */}
        <aside className="st-hero-side" aria-label={labelOverride ? `${t('featured')} — ${labelOverride}` : t('featured')}>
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
    </section>
  );
}

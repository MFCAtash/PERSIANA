'use client';

import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { formatPlaybackTime } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { Picture } from '../Picture';

export function EpisodeList({ episodes, current, locale, seriesSlug }: { episodes: Story[]; current: string; locale: Locale; seriesSlug: string }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const index = episodes.findIndex((e) => e.slug === current);
  const previous = index > 0 ? episodes[index - 1] : undefined;
  const next = index >= 0 && index < episodes.length - 1 ? episodes[index + 1] : undefined;

  return (
    <section className="st-episodes" aria-labelledby="st-episodes-title">
      <div className="st-block-head st-block-head-tight">
        <div>
          <p className="st-kicker">{t('documentarySeries')}</p>
          <h2 className="st-block-title" id="st-episodes-title">{t('seriesEpisodes')}</h2>
        </div>
        <Link className="st-link-arrow" href={`/stories/series/${seriesSlug}`}>{t('viewSeries')}</Link>
      </div>
      <ol className="st-episode-list">
        {episodes.map((episode) => {
          const progress = state.progress[episode.slug];
          const ratio = progressRatio(progress);
          const active = episode.slug === current;
          const poster = storyPoster(episode.poster);
          return (
            <li key={episode.slug} className={active ? 'is-active' : undefined}>
              <Link href={`/stories/${episode.slug}`} aria-current={active ? 'true' : undefined}>
                <span className="st-ep-thumb">
                  <Picture
                    sources={poster.sources}
                    src={poster.src}
                    alt=""
                    width={poster.width}
                    height={poster.height}
                    sizes="(min-width: 900px) 340px, 100vw"
                  />
                  {ratio > 0.02 ? <span className="st-ep-bar" style={{ transform: `scaleX(${ratio})` }} /> : null}
                </span>
                <span className="st-ep-body">
                  <span className="st-ep-kicker">
                    {t('episodeNumber', { number: localizeDigits(episode.episodeNumber ?? 1, locale) })}
                    {progress?.completed ? <span className="st-ep-done">{t('watched')}</span> : null}
                    {active ? <span className="st-ep-now">{t('nowPlaying')}</span> : null}
                  </span>
                  <span className="st-ep-title">{episode.title[locale]}</span>
                  <span className="st-ep-meta">{formatPlaybackTime(episode.duration, locale)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="st-ep-nav">
        {previous ? (
          <Link className="st-btn st-btn-line" href={`/stories/${previous.slug}`}>
            ← {t('previousEpisode')}
          </Link>
        ) : <span />}
        {next ? (
          <Link className="st-btn st-btn-line" href={`/stories/${next.slug}`}>
            {t('nextEpisode')} →
          </Link>
        ) : null}
      </div>
    </section>
  );
}

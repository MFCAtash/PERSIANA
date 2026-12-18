'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { STORIES } from '@/lib/stories/data';
import { formatStoryDate } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { Picture } from '../Picture';
import { StoryCard } from './StoryCard';
import { IconBookmark, IconHistory } from './icons';

export function WatchlistGrid({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const { state, clearFavorites } = useStoryState();
  const stories = state.favorites
    .map((slug) => STORIES.find((story) => story.slug === slug))
    .filter((story): story is Story => Boolean(story));

  return (
    <div className="st-library">
      <p className="st-results-line" aria-live="polite">{t('savedCount', { count: localizeDigits(stories.length, locale) })}</p>
      {stories.length === 0 ? (
        <div className="st-empty st-empty-large">
          <IconBookmark width={34} height={34} />
          <p className="st-empty-title">{t('watchlistEmpty')}</p>
          <p>{t('watchlistEmptyBody')}</p>
          <Link className="st-btn st-btn-gold" href="/stories">{t('browseStories')}</Link>
        </div>
      ) : (
        <>
          <div className="st-grid">
            {stories.map((story) => <StoryCard key={story.slug} story={story} locale={locale} showDescription />)}
          </div>
          <div className="st-library-foot">
            <button type="button" className="st-btn st-btn-line" onClick={clearFavorites}>{t('clearWatchlist')}</button>
            <p className="st-note">{t('privacyNote')}</p>
          </div>
        </>
      )}
    </div>
  );
}

export function HistoryList({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const { state, clearProgress, clearFavorites } = useStoryState();
  const entries = useMemo(
    () => Object.entries(state.progress)
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .map(([slug, progress]) => ({ story: STORIES.find((s) => s.slug === slug), progress }))
      .filter((entry): entry is { story: Story; progress: (typeof state.progress)[string] } => Boolean(entry.story)),
    [state],
  );

  return (
    <div className="st-library">
      <p className="st-results-line" aria-live="polite">{t('historyCount', { count: localizeDigits(entries.length, locale) })}</p>
      {entries.length === 0 ? (
        <div className="st-empty st-empty-large">
          <IconHistory width={34} height={34} />
          <p className="st-empty-title">{t('historyEmpty')}</p>
          <p>{t('historyEmptyBody')}</p>
          <Link className="st-btn st-btn-gold" href="/stories">{t('browseStories')}</Link>
        </div>
      ) : (
        <>
          <ul className="st-history-list" role="list">
            {entries.map(({ story, progress }) => {
              const ratio = progressRatio(progress);
              const poster = storyPoster(story.poster);
              return (
                <li key={story.slug} className="st-history-row">
                  <Link className="st-history-media" href={`/stories/${story.slug}`}>
                    <Picture
                      sources={poster.sources}
                      src={poster.src}
                      alt=""
                      width={poster.width}
                      height={poster.height}
                      sizes="(min-width: 720px) 180px, 100vw"
                    />
                    <span className="st-history-progress" aria-hidden="true"><span style={{ transform: `scaleX(${ratio})` }} /></span>
                  </Link>
                  <div className="st-history-body">
                    <p className="st-card-kicker">{progress.completed ? t('completed') : t('inProgress')}</p>
                    <Link className="st-history-title" href={`/stories/${story.slug}`}>{story.title[locale]}</Link>
                    <p className="st-history-meta">
                      {t('historyMeta', { date: formatStoryDate(new Date(progress.updatedAt).toISOString(), locale), percent: localizeDigits(Math.round(ratio * 100), locale) })}
                    </p>
                  </div>
                  <button type="button" className="st-btn st-btn-line" onClick={() => clearProgress(story.slug)}>{t('removeFromHistory')}</button>
                </li>
              );
            })}
          </ul>
          <div className="st-library-foot">
            <button type="button" className="st-btn st-btn-line" onClick={() => clearProgress()}>{t('clearHistory')}</button>
            <button type="button" className="st-btn st-btn-line" onClick={clearFavorites}>{t('clearWatchlist')}</button>
            <p className="st-note">{t('privacyNote')}</p>
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { getFeaturedStory, getLatest, getSeriesWithEpisodes, STORIES } from '@/lib/stories/data';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { IconArrow, IconGrid, IconHistory, IconList, IconSearch, IconSparkle } from './icons';
import { SeriesCard, StoryCard } from './StoryCard';

type Sort = 'newest' | 'featured' | 'popular' | 'duration';

/**
 * «ویترین سینمایی» — one horizontal, scroll-snapping row of compact poster
 * tiles. Title + lead on the inline-start, an optional "all" link and arrow
 * buttons on the inline-end; the row itself is the horizontal scroller.
 */
function ShowcaseRow({
  title,
  kicker,
  lead,
  action,
  note,
  children,
}: {
  title: string;
  kicker?: ReactNode;
  lead?: string;
  action?: { label: string; href: string };
  note?: string;
  children: ReactNode;
}) {
  const t = useTranslations('Stories');
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const reduce =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: dir * (rtl ? -1 : 1) * Math.max(260, el.clientWidth * 0.72),
      behavior: reduce ? 'auto' : 'smooth',
    });
  };
  return (
    <section className="st-showcase-row">
      <div className="st-showcase-rowhead">
        <div className="st-showcase-heading">
          {kicker ? <p className="st-kicker">{kicker}</p> : null}
          <h2 className="st-showcase-title">{title}</h2>
          {lead ? <p className="st-showcase-lead">{lead}</p> : null}
        </div>
        <div className="st-showcase-tools">
          {note ? <span className="st-shelf-note">{note}</span> : null}
          {action ? (
            <Link className="st-link-arrow" href={action.href}>
              {action.label} <IconArrow width={15} height={15} />
            </Link>
          ) : null}
          <div className="st-shelf-arrows">
            <button
              type="button"
              className="st-round st-round-line st-showcase-arrow st-showcase-arrow--prev"
              onClick={() => scroll(-1)}
              aria-label={t('rowPrev')}
            >
              <IconArrow width={16} height={16} />
            </button>
            <button
              type="button"
              className="st-round st-round-line st-showcase-arrow st-showcase-arrow--next"
              onClick={() => scroll(1)}
              aria-label={t('rowNext')}
            >
              <IconArrow width={16} height={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="st-showcase-track" ref={ref}>{children}</div>
    </section>
  );
}

export function StoriesBrowser({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const series = useMemo(() => getSeriesWithEpisodes(), []);
  const heroStory = useMemo(() => getFeaturedStory(), []);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [sort, setSort] = useState<Sort>('newest');
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [visible, setVisible] = useState(8);

  const progressEntries = Object.entries(state.progress)
    .filter(([, p]) => p.position > 4 && progressRatio(p) < 0.96 && !p.completed)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  const continueStories = progressEntries
    .map(([slug]) => STORIES.find((s) => s.slug === slug))
    .filter((s): s is Story => Boolean(s))
    .slice(0, 8);

  const popular = Object.entries(state.views)
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .map(([slug]) => STORIES.find((s) => s.slug === slug))
    .filter((s): s is Story => Boolean(s))
    .slice(0, 8);

  // The hero already showcases its film, so the rows below skip it.
  const latest = useMemo(
    () => getLatest().filter((story) => story.slug !== heroStory.slug),
    [heroStory.slug],
  );
  const featuredRow = useMemo(() => {
    const rest = STORIES.filter((story) => story.slug !== heroStory.slug);
    return [...rest]
      .sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.order - b.order,
      )
      .slice(0, 8);
  }, [heroStory.slug]);

  const isFiltering = deferredQuery.trim().length > 0 || sort !== 'newest' || filter !== 'all';
  const results = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    const haystack = (story: Story) => {
      const seriesTitle = story.seriesId ? series.find((entry) => entry.series.id === story.seriesId)?.series.title[locale] ?? '' : '';
      return [story.title.fa, story.title.en, story.description.fa, story.description.en, seriesTitle, ...story.tags].join(' ').toLowerCase();
    };
    const list = STORIES.filter((story) => {
      if (filter !== 'all' && story.seriesId !== filter) return false;
      if (terms.length === 0) return true;
      const text = haystack(story);
      return terms.every((term) => text.includes(term));
    });
    const sorted = [...list];
    if (sort === 'newest') sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    else if (sort === 'featured') sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.order - b.order);
    else if (sort === 'duration') sorted.sort((a, b) => a.duration - b.duration);
    else sorted.sort((a, b) => (state.views[b.slug]?.count ?? 0) - (state.views[a.slug]?.count ?? 0) || a.order - b.order);
    return sorted;
  }, [deferredQuery, filter, locale, series, sort, state.views]);

  const shown = results.slice(0, visible);
  const sectionNote = Object.keys(state.views).length ? t('localMetrics') : undefined;

  return (
    <div className="st-browser st-showcase">
      {continueStories.length > 0 ? (
        <ShowcaseRow
          title={t('continueWatching')}
          lead={t('continueLead')}
          action={{ label: t('history'), href: '/stories/history' }}
        >
          {continueStories.map((story) => (
            <StoryCard key={story.slug} story={story} locale={locale} variant="tile" preview />
          ))}
        </ShowcaseRow>
      ) : null}

      <ShowcaseRow
        title={t('latest')}
        lead={t('latestLead')}
        action={{ label: t('browseAll'), href: '#st-catalog' }}
      >
        {latest.slice(0, 8).map((story) => (
          <StoryCard key={story.slug} story={story} locale={locale} variant="tile" preview />
        ))}
      </ShowcaseRow>

      <ShowcaseRow
        title={t('featuredStories')}
        kicker={<><IconSparkle width={13} height={13} />{t('curated')}</>}
        action={{ label: t('browseAll'), href: '#st-catalog' }}
      >
        {featuredRow.map((story) => (
          <StoryCard key={story.slug} story={story} locale={locale} variant="tile" preview />
        ))}
      </ShowcaseRow>

      {popular.length > 0 ? (
        <ShowcaseRow title={t('popular')} lead={t('popularLead')} note={sectionNote}>
          {popular.map((story) => {
            const views = state.views[story.slug]?.count ?? 0;
            return (
              <div key={story.slug} className="st-showcase-item">
                <span
                  className="st-showcase-views"
                  aria-label={t('viewsOnDevice', { count: localizeDigits(views, locale) })}
                >
                  {localizeDigits(views, locale)}
                </span>
                <StoryCard story={story} locale={locale} variant="tile" preview />
              </div>
            );
          })}
        </ShowcaseRow>
      ) : null}

      <section className="st-showcase-series" id="st-series" aria-labelledby="st-series-title">
        <div className="st-showcase-rowhead">
          <div className="st-showcase-heading">
            <p className="st-kicker"><IconHistory width={14} height={14} />{t('collectionsKicker')}</p>
            <h2 className="st-showcase-title" id="st-series-title">{t('seriesTitle')}</h2>
            <p className="st-showcase-lead">{t('seriesLead')}</p>
          </div>
        </div>
        <div className="st-showcase-series-grid">
          {series.map((entry) => (
            <SeriesCard key={entry.series.id} seriesId={entry.series.id} locale={locale} />
          ))}
        </div>
      </section>

      <section className="st-catalog" id="st-catalog" aria-labelledby="st-catalog-title">
        <div className="st-catalog-head">
          <div>
            <p className="st-kicker">{t('catalogKicker')}</p>
            <h2 className="st-block-title" id="st-catalog-title">{t('allStories')}</h2>
            <p className="st-block-lead">{t('catalogLead')}</p>
          </div>
          <div className="st-view-toggle" role="group" aria-label={t('viewMode')}>
            <button type="button" className={view === 'grid' ? 'is-on' : undefined} aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label={t('gridView')}>
              <IconGrid width={18} height={18} />
            </button>
            <button type="button" className={view === 'list' ? 'is-on' : undefined} aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label={t('listView')}>
              <IconList width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="st-filters">
          <label className="st-search">
            <IconSearch width={18} height={18} />
            <span className="sr-only">{t('searchLabel')}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisible(8);
              }}
              placeholder={t('searchPlaceholder')}
              autoComplete="off"
            />
          </label>
          <label className="st-select">
            <span>{t('filterLabel')}</span>
            <select
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setVisible(8);
              }}
            >
              <option value="all">{t('filterAll')}</option>
              {series.map((entry) => (
                <option key={entry.series.id} value={entry.series.id}>{entry.series.title[locale]}</option>
              ))}
            </select>
          </label>
          <label className="st-select">
            <span>{t('sortLabel')}</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
              <option value="newest">{t('sortNewest')}</option>
              <option value="featured">{t('sortFeatured')}</option>
              <option value="popular">{t('sortPopular')}</option>
              <option value="duration">{t('sortDuration')}</option>
            </select>
          </label>
          {isFiltering ? (
            <button
              type="button"
              className="st-btn st-btn-line"
              onClick={() => {
                setQuery('');
                setSort('newest');
                setFilter('all');
                setVisible(8);
              }}
            >
              {t('clearFilters')}
            </button>
          ) : null}
        </div>

        {isFiltering ? (
          <p className="st-results-line" aria-live="polite">
            {t('resultsCount', { count: localizeDigits(results.length, locale) })}
          </p>
        ) : null}

        {results.length === 0 ? (
          <div className="st-empty">
            <p className="st-empty-title">{t('emptyTitle')}</p>
            <p>{t('emptyBody')}</p>
            <button type="button" className="st-btn st-btn-line" onClick={() => { setQuery(''); setFilter('all'); setSort('newest'); }}>
              {t('clearFilters')}
            </button>
          </div>
        ) : (
          <>
            <div className={`st-grid${view === 'list' ? ' is-list' : ''}`}>
              {shown.map((story) => <StoryCard key={story.slug} story={story} locale={locale} showDescription />)}
            </div>
            {results.length > shown.length ? (
              <div className="st-load-more">
                <button type="button" className="st-btn st-btn-ghost" onClick={() => setVisible((value) => value + 8)}>
                  {t('loadMore')} <span aria-hidden="true">({localizeDigits(results.length - shown.length, locale)})</span>
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>

      <p className="st-note">{t('platformNote')}</p>
    </div>
  );
}

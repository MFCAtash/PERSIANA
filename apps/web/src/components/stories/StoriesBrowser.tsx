'use client';

import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { getSeriesWithEpisodes, STORIES } from '@/lib/stories/data';
import { progressRatio, useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { IconArrow, IconGrid, IconHistory, IconList, IconSearch, IconSparkle } from './icons';
import { SeriesCard, StoryCard } from './StoryCard';

type Sort = 'newest' | 'featured' | 'popular' | 'duration';

function Shelf({
  title,
  lead,
  action,
  children,
  note,
}: {
  title: string;
  lead?: string;
  action?: { label: string; href: string };
  children: ReactNode;
  note?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.7), behavior: 'smooth' });
  };
  return (
    <section className="st-shelf">
      <div className="st-shelf-head">
        <div>
          <h2 className="st-shelf-title">{title}</h2>
          {lead ? <p className="st-shelf-lead">{lead}</p> : null}
        </div>
        <div className="st-shelf-tools">
          {note ? <span className="st-shelf-note">{note}</span> : null}
          {action ? (
            <Link className="st-link-arrow" href={action.href}>
              {action.label} <IconArrow width={16} height={16} />
            </Link>
          ) : null}
          <div className="st-shelf-arrows">
            <button type="button" className="st-round st-round-line" onClick={() => scroll(-1)} aria-label="←">
              <IconArrow width={16} height={16} style={{ transform: 'rotate(180deg)' }} />
            </button>
            <button type="button" className="st-round st-round-line" onClick={() => scroll(1)} aria-label="→">
              <IconArrow width={16} height={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="st-shelf-track" ref={ref}>{children}</div>
    </section>
  );
}

export function StoriesBrowser({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const series = useMemo(() => getSeriesWithEpisodes(), []);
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

  const recommended = useMemo(() => {
    const history = Object.entries(state.progress)
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .slice(0, 6)
      .map(([slug]) => STORIES.find((s) => s.slug === slug))
      .filter((s): s is Story => Boolean(s));
    const seen = new Set(history.map((s) => s.slug));
    if (history.length === 0) {
      return STORIES.filter((s) => s.featured && s.order > 1).sort((a, b) => a.order - b.order).slice(0, 6);
    }
    const tags = new Map<string, number>();
    const heritage = new Set<string>();
    for (const story of history) {
      for (const tag of story.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1);
      if (story.heritageSlug) heritage.add(story.heritageSlug);
    }
    return STORIES.filter((s) => !seen.has(s.slug))
      .map((s) => ({
        s,
        score:
          s.tags.reduce((sum, tag) => sum + (tags.get(tag) ?? 0), 0) * 10 +
          (s.heritageSlug && heritage.has(s.heritageSlug) ? 25 : 0) +
          (s.seriesId && history.some((h) => h.seriesId === s.seriesId) ? 40 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.s.order - b.s.order)
      .slice(0, 6)
      .map((x) => x.s);
  }, [state.progress]);

  const latest = useMemo(() => [...STORIES].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), []);
  const featured = useMemo(() => STORIES.filter((s) => s.featured).sort((a, b) => a.order - b.order), []);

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
    <div className="st-browser">
      {continueStories.length > 0 ? (
        <Shelf title={t('continueWatching')} lead={t('continueLead')} action={{ label: t('history'), href: '/stories/history' }}>
          {continueStories.map((story) => <StoryCard key={story.slug} story={story} locale={locale} preview />)}
        </Shelf>
      ) : null}

      <Shelf title={t('latest')} lead={t('latestLead')} action={{ label: t('browseAll'), href: '#st-catalog' }}>
        {latest.slice(0, 8).map((story) => <StoryCard key={story.slug} story={story} locale={locale} preview />)}
      </Shelf>

      <section className="st-featured-block">
        <div className="st-block-head">
          <div>
            <p className="st-kicker"><IconSparkle width={14} height={14} />{t('curated')}</p>
            <h2 className="st-block-title">{t('featuredStories')}</h2>
            <p className="st-block-lead">{t('featuredLead')}</p>
          </div>
          <Link className="st-link-arrow" href="#st-catalog">{t('browseAll')} <IconArrow width={16} height={16} /></Link>
        </div>
        <div className="st-featured-grid">
          {featured.filter((s) => s.order !== 1).slice(0, 3).map((story, index) => (
            <StoryCard key={story.slug} story={story} locale={locale} variant={index === 0 ? 'wide' : 'default'} preview showDescription />
          ))}
        </div>
      </section>

      {popular.length > 0 ? (
        <Shelf title={t('popular')} lead={t('popularLead')} note={sectionNote}>
          {popular.map((story) => {
            const views = state.views[story.slug]?.count ?? 0;
            return (
              <div key={story.slug} className="st-pop-item">
                <span className="st-pop-count" aria-label={t('viewsOnDevice', { count: localizeDigits(views, locale) })}>{localizeDigits(views, locale)}</span>
                <StoryCard story={story} locale={locale} />
              </div>
            );
          })}
        </Shelf>
      ) : null}

      <Shelf title={t('recommended')} lead={t('recommendedLead')} note={Object.keys(state.progress).length ? t('basedOnHistory') : t('editorPick')}>
        {recommended.map((story) => <StoryCard key={story.slug} story={story} locale={locale} />)}
      </Shelf>

      <Shelf title={t('seriesTitle')} lead={t('seriesLead')} action={{ label: t('allSeries'), href: '/stories#st-series' }}>
        {series.map((entry) => <SeriesCard key={entry.series.id} seriesId={entry.series.id} locale={locale} />)}
      </Shelf>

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

      <section className="st-series-section" id="st-series" aria-labelledby="st-series-title">
        <div className="st-block-head">
          <div>
            <p className="st-kicker"><IconHistory width={14} height={14} />{t('collectionsKicker')}</p>
            <h2 className="st-block-title" id="st-series-title">{t('collectionsTitle')}</h2>
            <p className="st-block-lead">{t('collectionsLead')}</p>
          </div>
        </div>
        <div className="st-series-grid">
          {series.map((entry) => (
            <SeriesCard key={entry.series.id} seriesId={entry.series.id} locale={locale} />
          ))}
        </div>
      </section>

      <p className="st-note">{t('platformNote')}</p>
    </div>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Container } from '@persiana/ui/components/primitives';
import { EpisodeList } from '@/components/stories/EpisodeList';
import { LocalViews, StoryActions } from '@/components/stories/StoryActions';
import { StoryCard } from '@/components/stories/StoryCard';
import { VideoPlayer } from '@/components/stories/VideoPlayer';
import { IconArrow, IconClock, IconSparkle } from '@/components/stories/icons';
import { Picture } from '@/components/Picture';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getWorks, heroImage, imageAlt, workName } from '@/lib/content';
import { getManifestEntry } from '@/lib/media-manifest';
import { pictureData } from '@/lib/media';
import { pageMetadata } from '@/lib/seo';
import {
  episodesOf,
  getLatest,
  getSeriesBySlug,
  getStory,
  nextInSeries,
  relatedStories,
  SERIES_BY_ID,
  STORIES,
} from '@/lib/stories/data';
import { formatPlaybackTime, formatStoryDate } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => STORIES.map((story) => ({ locale, slug: story.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const story = getStory(slug);
  if (!story) return {};
  return pageMetadata({
    locale,
    path: `/stories/${story.slug}/`,
    title: story.title[locale],
    description: story.description[locale],
    indexable: false,
    type: 'article',
  });
}

export default async function StoryDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const story = getStory(slug);
  if (!story) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });

  const series = story.seriesId ? SERIES_BY_ID.get(story.seriesId) : undefined;
  const seriesPage = series ? getSeriesBySlug(series.slug) : undefined;
  const episodes = episodesOf(story.seriesId);
  const next = nextInSeries(story) ?? getLatest().find((entry) => entry.slug !== story.slug);
  const related = relatedStories(story, 6);

  const work = story.heritageSlug ? getWorks().find((entry) => entry.slug === story.heritageSlug) : undefined;
  const image = work ? heroImage(work) : undefined;
  const picture = work && image ? pictureData(getManifestEntry(work.slug, image.file_name), `/media/${work.slug}`) : undefined;
  const seriesPoster = series ? storyPoster(series.poster) : undefined;
  const date = formatStoryDate(story.publishedAt, locale);

  return (
    <div className="st-watch">
      <Container>
        <nav className="st-breadcrumb" aria-label={t('breadcrumbLabel')}>
          <Link href="/stories">{t('title')}</Link>
          <span aria-hidden="true">/</span>
          {series ? (
            <>
              <Link href={`/stories/series/${series.slug}`}>{series.title[locale]}</Link>
              <span aria-hidden="true">/</span>
            </>
          ) : null}
          <span aria-current="page">{story.title[locale]}</span>
        </nav>

        <div className="st-watch-player">
          <VideoPlayer story={story} locale={locale} next={next} />
        </div>

        <div className="st-watch-grid">
          <div className="st-watch-main">
            <header className="st-watch-head">
              <p className="st-kicker">
                <IconSparkle width={14} height={14} />
                {series ? series.title[locale] : t('standaloneFilm')}
                {series ? <span className="st-dot">·</span> : null}
                {series ? t('episodeNumber', { number: localizeDigits(story.episodeNumber ?? 1, locale) }) : null}
              </p>
              <h1 className="st-watch-title">{story.title[locale]}</h1>
              <p className="st-watch-lead">{story.description[locale]}</p>
              <div className="st-watch-meta">
                <span>{date}</span>
                <span>{formatPlaybackTime(story.duration, locale)}</span>
                {story.location ? <span>{story.location[locale]}</span> : null}
                <span>{t('producedBy', { name: story.creator[locale] })}</span>
                <LocalViews slug={story.slug} locale={locale} />
              </div>
              <StoryActions story={story} />
            </header>

            {work && picture ? (
              <section className="st-heritage-card" aria-labelledby="st-heritage-title">
                <Link className="st-heritage-media" href={`/works/${work.slug}`} aria-label={workName(work, locale)}>
                  <Picture
                    sources={{ avif: picture.avif, webp: picture.webp, jpeg: picture.jpeg, blur: picture.blur }}
                    src={picture.fallback}
                    alt={image ? imageAlt(image, work, locale) : ''}
                    width={picture.width}
                    height={picture.height}
                    sizes="(min-width: 1024px) 360px, 100vw"
                  />
                </Link>
                <div className="st-heritage-body">
                  <p className="st-kicker">{t('relatedHeritage')}</p>
                  <h2 className="st-heritage-title" id="st-heritage-title">{workName(work, locale)}</h2>
                  <p>{locale === 'fa' ? work.meta.card_summary_fa ?? `${work.meta.province ?? ''} · ${t('worldHeritage')}` : `${work.meta.category === 'natural' ? 'Natural' : 'Cultural'} heritage${work.meta.province ? ` · ${work.meta.province}` : ''}`}</p>
                  <Link className="st-link-arrow" href={`/works/${work.slug}`}>
                    {t('openHeritage')} <IconArrow width={16} height={16} />
                  </Link>
                </div>
              </section>
            ) : null}

            {series && episodes.length > 1 ? (
              <EpisodeList episodes={episodes} current={story.slug} locale={locale} seriesSlug={series.slug} />
            ) : null}

            <section className="st-related-block" aria-labelledby="st-related-title">
              <div className="st-block-head st-block-head-tight">
                <div>
                  <p className="st-kicker">{t('continueExploring')}</p>
                  <h2 className="st-block-title" id="st-related-title">{t('relatedStories')}</h2>
                </div>
              </div>
              <div className="st-grid st-grid-3">
                {related.slice(0, 3).map((entry) => (
                  <StoryCard key={entry.slug} story={entry} locale={locale} />
                ))}
              </div>
            </section>
          </div>

          <aside className="st-watch-aside">
            {series && seriesPage ? (
              <section className="st-aside-series" aria-labelledby="st-aside-series-title">
                <Link href={`/stories/series/${series.slug}`} className="st-aside-series-media" aria-label={series.title[locale]}>
                  <Picture
                    sources={seriesPoster?.sources}
                    src={series.poster}
                    alt=""
                    width={seriesPoster?.width ?? 1280}
                    height={seriesPoster?.height ?? 720}
                    sizes="(min-width: 1024px) 320px, 100vw"
                  />
                </Link>
                <p className="st-kicker">{t('documentarySeries')}</p>
                <h2 className="st-aside-title" id="st-aside-series-title">{series.title[locale]}</h2>
                <p className="st-aside-copy">{series.description[locale]}</p>
                <p className="st-aside-meta">{t('episodeCount', { count: localizeDigits(episodes.length, locale) })}</p>
                <Link className="st-btn st-btn-line" href={`/stories/series/${series.slug}`}>{t('viewSeries')}</Link>
              </section>
            ) : null}

            <section className="st-aside-related" aria-label={t('recommended')}>
              <h2 className="st-aside-heading" id="st-aside-related-title">{t('relatedStories')}</h2>
              <ul className="st-mini-list" role="list">
                {related.slice(3, 6).map((entry) => (
                  <li key={entry.slug}>
                    <Link href={`/stories/${entry.slug}`}>
                      <span className="st-mini-thumb">
                        <Picture
                          sources={storyPoster(entry.poster).sources}
                          src={entry.poster}
                          alt=""
                          width={storyPoster(entry.poster).width}
                          height={storyPoster(entry.poster).height}
                          sizes="92px"
                        />
                      </span>
                      <span className="st-mini-body">
                        <span className="st-mini-title">{entry.title[locale]}</span>
                        <span className="st-mini-meta"><IconClock width={13} height={13} /> {formatPlaybackTime(entry.duration, locale)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {related.length === 0 ? <p className="st-note">{t('noRelated')}</p> : null}
            </section>
          </aside>
        </div>
      </Container>
    </div>
  );
}

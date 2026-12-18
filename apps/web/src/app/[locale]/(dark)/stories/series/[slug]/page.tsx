import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Container } from '@persiana/ui/components/primitives';
import { SeriesCard, StoryCard } from '@/components/stories/StoryCard';
import { IconArrow, IconSparkle } from '@/components/stories/icons';
import { Picture } from '@/components/Picture';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { formatPlaybackTime } from '@/lib/stories/format';
import { storyPoster } from '@/lib/stories/posters';
import { episodesOf, getSeriesBySlug, getSeriesWithEpisodes } from '@/lib/stories/data';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getSeriesWithEpisodes().map((entry) => ({ locale, slug: entry.series.slug })),
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const series = getSeriesBySlug(slug);
  if (!series) return {};
  return pageMetadata({
    locale,
    path: `/stories/series/${series.slug}/`,
    title: series.title[locale],
    description: series.description[locale],
    indexable: false,
  });
}

export default async function SeriesPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const series = getSeriesBySlug(slug);
  if (!series) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });
  const episodes = episodesOf(series.id);
  const first = episodes[0];
  if (!first) notFound();
  const total = episodes.reduce((sum, episode) => sum + episode.duration, 0);
  const others = getSeriesWithEpisodes().filter((entry) => entry.series.id !== series.id).slice(0, 4);
  const heroPoster = storyPoster(series.poster);

  return (
    <div className="st-series-page">
      <Container>
        <nav className="st-breadcrumb" aria-label={t('breadcrumbLabel')}>
          <Link href="/stories">{t('title')}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{series.title[locale]}</span>
        </nav>

        <header className="st-series-hero">
          <div className="st-series-hero-media">
            <Picture
              sources={heroPoster.sources}
              src={heroPoster.src}
              alt=""
              width={heroPoster.width}
              height={heroPoster.height}
              sizes="(min-width: 1280px) 1200px, (min-width: 1024px) 960px, 100vw"
              priority
            />
            <span className="st-series-hero-shade" aria-hidden="true" />
          </div>
          <div className="st-series-hero-body">
            <p className="st-kicker"><IconSparkle width={14} height={14} />{t('documentarySeries')}</p>
            <h1 className="st-series-title">{series.title[locale]}</h1>
            <p className="st-watch-lead">{series.description[locale]}</p>
            <div className="st-watch-meta">
              <span>{t('episodeCount', { count: localizeDigits(episodes.length, locale) })}</span>
              <span>{t('totalDuration', { time: formatPlaybackTime(total, locale) })}</span>
            </div>
            <div className="st-hero-actions">
              <Link className="st-btn st-btn-gold" href={`/stories/${first.slug}`}>
                {t('startSeries')} <IconArrow width={16} height={16} />
              </Link>
              <Link className="st-btn st-btn-line" href="/stories">{t('backToStories')}</Link>
            </div>
          </div>
        </header>

        <section className="st-series-episodes" aria-labelledby="st-series-episodes-title">
          <div className="st-block-head">
            <div>
              <p className="st-kicker">{t('episodesTitle')}</p>
              <h2 className="st-block-title" id="st-series-episodes-title">{t('episodesLead')}</h2>
            </div>
          </div>
          <div className="st-grid st-grid-3">
            {episodes.map((episode) => (
              <StoryCard key={episode.slug} story={episode} locale={locale} showDescription />
            ))}
          </div>
        </section>

        {others.length > 0 ? (
          <section className="st-series-more" aria-labelledby="st-series-more-title">
            <div className="st-block-head">
              <div>
                <p className="st-kicker">{t('collectionsKicker')}</p>
                <h2 className="st-block-title" id="st-series-more-title">{t('otherSeries')}</h2>
              </div>
            </div>
            <div className="st-series-grid">
              {others.map((entry) => <SeriesCard key={entry.series.id} seriesId={entry.series.id} locale={locale} />)}
            </div>
          </section>
        ) : null}
      </Container>
    </div>
  );
}

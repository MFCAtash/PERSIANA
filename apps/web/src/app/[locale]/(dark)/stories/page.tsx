import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { buttonClass, Container, Overline } from '@persiana/ui/components/primitives';
import { FeaturedHero } from '@/components/stories/FeaturedHero';
import { StoriesBrowser } from '@/components/stories/StoriesBrowser';
import { VariantBoot } from '@/components/stories/VariantBoot';
import { IconArrow, IconBookmark, IconHistory, IconSparkle } from '@/components/stories/icons';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getFeaturedStory, getSeriesWithEpisodes, STORIES } from '@/lib/stories/data';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Stories' });
  return pageMetadata({ locale, path: '/stories/', title: t('title'), description: t('lead') });
}

export default async function StoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Stories' });
  const featured = getFeaturedStory();
  const series = getSeriesWithEpisodes();
  const totalSeconds = STORIES.reduce((sum, story) => sum + story.duration, 0);

  return (
    <>
      <VariantBoot />
      <section className="st-masthead st-masthead--compact">
        <div className="st-masthead-glow" aria-hidden="true" />
        <Container>
          <div className="st-masthead-grid">
            <div className="st-masthead-copy">
              <Overline>{t('overline')}</Overline>
              <h1 className="st-page-title">
                {t('title')}
                <span className="st-page-subtitle">{t('subtitle')}</span>
              </h1>
              <p className="lead">{t('lead')}</p>
              <div className="st-masthead-actions">
                <Link className={buttonClass({ variant: 'primary' })} href="#st-catalog">
                  <IconSparkle width={16} height={16} /> {t('browseAll')}
                </Link>
                <Link className={buttonClass({ variant: 'ghost' })} href="/stories/watchlist">
                  <IconBookmark width={16} height={16} /> {t('watchlist')}
                </Link>
                <Link className={buttonClass({ variant: 'ghost' })} href="/stories/history">
                  <IconHistory width={16} height={16} /> {t('history')}
                </Link>
              </div>
            </div>
            <aside className="st-masthead-side" aria-label={t('library')}>
              <dl className="st-stats">
                <div><dt>{t('statFilms')}</dt><dd>{localizeDigits(STORIES.length, locale)}</dd></div>
                <div><dt>{t('statSeries')}</dt><dd>{localizeDigits(series.length, locale)}</dd></div>
                <div><dt>{t('statMinutes')}</dt><dd>{localizeDigits(Math.round(totalSeconds / 60), locale)}</dd></div>
              </dl>
              <Link className="st-lab-link" href="/stories/showcase">
                <span>
                  <strong>{t('designLab')}</strong>
                  <span>{t('designLabLead')}</span>
                </span>
                <IconArrow width={18} height={18} />
              </Link>
              <p className="st-masthead-note">{t('archiveNote')}</p>
            </aside>
          </div>
        </Container>
      </section>

      <div className="st-hero-wrap st-hero-wrap--cinema">
        <Container>
          <FeaturedHero story={featured} locale={locale} appearance="cinema" />
        </Container>
      </div>

      <section className="st-main">
        <Container>
          <StoriesBrowser locale={locale} />
        </Container>
      </section>
    </>
  );
}

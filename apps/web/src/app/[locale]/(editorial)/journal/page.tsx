import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { StaticPage } from '@/components/StaticPage';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { listArticles } from '@/lib/journal';
import { formatDate, readingMinutes } from '@/lib/reading';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Journal' });
  return pageMetadata({ locale, path: '/journal/', title: t('title'), description: t('lead') });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Journal' });
  // only published + verified + sourced articles are listed (journal-model.ts); none yet => "coming soon" from the messages
  const articles = listArticles(locale);
  return (
    <StaticPage locale={locale} path="/journal/" ns="Journal" showSections={articles.length === 0}>
      {articles.length > 0 ? (
        <>
          <p className="journal-note cap">{t('listNote')}</p>
          <ul className="journal-list" role="list" aria-label={t('listAria')}>
            {articles.map((a) => (
              <li key={a.fm.slug}>
                <article className="journal-card">
                  {a.fm.published_at ? <p className="overline">{t('publishedOn', { date: formatDate(a.fm.published_at, locale) })}</p> : null}
                  <h2 className="t-h3"><Link href={`/journal/${a.fm.slug}`}>{a.fm.title}</Link></h2>
                  {a.fm.summary ? <p>{a.fm.summary}</p> : null}
                  <p className="cap">
                    <span>{t('readingTime', { minutes: localizeDigits(String(readingMinutes(a.source, locale)), locale) })}</span>
                  </p>
                  <div className="journal-card-foot">
                    <Link className="btn btn-secondary btn-sm" href={`/journal/${a.fm.slug}`}>{t('readArticle')}</Link>
                    <Badge>{t('verified')}</Badge>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </StaticPage>
  );
}

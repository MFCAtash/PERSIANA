import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { StaticPage } from '@/components/StaticPage';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { listArticles } from '@/lib/journal';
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
        <ul className="journal-list" role="list" aria-label={t('listAria')}>
          {articles.map((a) => (
            <li key={a.fm.slug}>
              <article className="journal-card">
                {a.fm.published_at ? <p className="overline">{t('publishedOn', { date: localizeDigits(a.fm.published_at, locale) })}</p> : null}
                <h2 className="t-h3"><Link href={`/journal/${a.fm.slug}`}>{a.fm.title}</Link></h2>
                {a.fm.summary ? <p>{a.fm.summary}</p> : null}
                <Link className="btn btn-secondary btn-sm" href={`/journal/${a.fm.slug}`}>{t('readArticle')}</Link>
              </article>
            </li>
          ))}
        </ul>
      ) : null}
    </StaticPage>
  );
}

// Template for apps/web/src/app/[locale]/(editorial)/journal/[slug]/page.tsx
// Installed by `npm run journal:enable` once the first article is published + verified + sourced (docs/phase-7/JOURNAL.md).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { ReadingComfort } from '@persiana/ui/components/ReadingComfort';
import { Breadcrumb, Container, Divider } from '@persiana/ui';
import { ArticleTools } from '@/components/ArticleTools';
import { JournalVisual } from '@/components/JournalVisual';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Reveal } from '@/components/Reveal';
import { ScrollSpyToc } from '@/components/ScrollSpyToc';
import { SourcesList } from '@/components/SourcesList';
import { WorkCard } from '@/components/WorkCard';
import { routing } from '@/i18n/routing';
import { getWorks, renderBody } from '@/lib/content';
import type { Body } from '@/lib/content';
import { getArticle, listArticles } from '@/lib/journal';
import { breadcrumbLd, safeJson } from '@/lib/jsonld';
import { formatDate, readingMinutes } from '@/lib/reading';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { extractToc, splitLeadHeading } from '@/lib/toc';

type Params = { locale: string; slug: string };

export function generateStaticParams(): Params[] {
  return routing.locales.flatMap((locale) => listArticles(locale).map((a) => ({ locale, slug: a.fm.slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const article = getArticle(locale, slug);
  if (!article) return {};
  // an article is only reachable when listed (published + verified + sourced), so it is indexable
  return pageMetadata({
    locale,
    path: `/journal/${slug}/`,
    title: article.fm.title,
    description: article.fm.summary,
    indexable: true,
    type: 'article',
    image: `/og/journal/${slug}-${locale}.png`,
    imageAlt: article.fm.title,
  });
}

export default async function JournalArticlePage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const article = getArticle(locale, slug);
  if (!article) notFound();

  const [t, w, s] = await Promise.all([
    getTranslations({ locale, namespace: 'Journal' }),
    getTranslations({ locale, namespace: 'Work' }),
    getTranslations({ locale, namespace: 'Sources' }),
  ]);
  const { title: lead, rest } = splitLeadHeading(article.source);
  const content = await renderBody(
    { locale, file: article.file, format: 'mdx', source: rest } as Body,
    { sectionNumbers: true, citeLabel: (n) => s('cite', { n }) },
  );
  const toc = extractToc(rest);
  const related = getWorks().filter((work) => article.fm.related_works.includes(work.slug));
  const minutes = readingMinutes(article.source, locale);
  const published = article.fm.published_at ? formatDate(article.fm.published_at, locale) : null;
  const url = `${SITE_URL}/${locale}/journal/${slug}/`;
  const ogImage = `/og/journal/${slug}-${locale}.png`;
  const sourcesNumber = localizeDigits(String(toc.length + 1).padStart(2, '0'), locale);
  const ld = [
    breadcrumbLd([{ name: w('home'), url: `${SITE_URL}/${locale}/` }, { name: t('title'), url: `${SITE_URL}/${locale}/journal/` }, { name: article.fm.title }]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.fm.title,
      ...(article.fm.summary ? { description: article.fm.summary } : {}),
      inLanguage: locale,
      url,
      mainEntityOfPage: url,
      ...(article.fm.published_at ? { datePublished: article.fm.published_at } : {}),
      image: `${SITE_URL}${ogImage}`,
      author: { '@type': 'Organization', name: 'PERSIANA' },
      publisher: { '@type': 'Organization', name: 'PERSIANA' },
    },
  ];

  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(o) }} />)}
      <Container style={{ paddingBlockStart: 'var(--space-6)' }}>
        <Breadcrumb label={w('breadcrumb')} items={[{ label: w('home'), href: `/${locale}/` }, { label: t('title'), href: `/${locale}/journal/` }, { label: article.fm.title }]} />
        <header className="journal-head">
          <p className="overline">{t('overline')}{published ? ` · ${t('publishedOn', { date: published })}` : ''}</p>
          <h1 className="t-display">{article.fm.title}</h1>
          {article.fm.summary ? <p className="lead journal-deck">{article.fm.summary}</p> : null}
          <p className="journal-byline cap"><Badge>{t('verified')}</Badge><span>{t('articleBy')}</span></p>
          <ReadingProgress
            minutes={minutes}
            locale={locale}
            minuteLabel={t('readingTime', { minutes: localizeDigits(String(minutes), locale) })}
            progressTemplate={t.raw('progress') as string}
          />
        </header>
        <ArticleTools copyLabel={w('copyLink')} copiedLabel={w('copied')} failedLabel={w('copyFailed')} printLabel={w('print')} shareLabel={t('share')} />
        <div style={{ marginBlockStart: 'var(--space-3)' }}><ReadingComfort locale={locale} labels={{ group: w('readingComfort') }} /></div>
        <JournalVisual works={related} locale={locale} />
      </Container>
      <Container className="sec">
        <div className="detail detail-2">
          <ScrollSpyToc items={toc.map((h) => ({ id: h.id, label: h.label }))} label={w('toc')} mobileLabel={w('tocMobile')} />
          <article className="article prose-body" lang={locale}>
            {lead ? <p className="lead" style={{ color: 'var(--color-text-primary)' }}>{lead}</p> : null}
            <Divider theme="editorial" />
            {content}
            <SourcesList locale={locale} sources={article.fm.sources} sectionNumber={sourcesNumber} />
            <p className="cap" style={{ marginBlockStart: 'var(--space-3)' }}>{t('sourcesNote')}</p>
          </article>
        </div>
        {related.length > 0 ? (
          <section aria-labelledby="rel-h" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="rel-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('relatedWorks')}</h2>
            <Reveal className="cards">{related.map((work) => <WorkCard key={work.slug} work={work} locale={locale} />)}</Reveal>
          </section>
        ) : null}
      </Container>
    </>
  );
}

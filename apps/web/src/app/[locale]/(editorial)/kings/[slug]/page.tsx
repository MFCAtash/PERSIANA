import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Badge, Breadcrumb, Container, FactsBox, Note, Overline, buttonClass } from '@persiana/ui/components/primitives';
import { ReadingComfort } from '@persiana/ui/components/ReadingComfort';
import { Timeline } from '@persiana/ui/components/Timeline';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { FaAmiriPreload } from '@/components/FaAmiriPreload';
import { ArticleTools } from '@/components/ArticleTools';
import { ReadingProgress } from '@/components/ReadingProgress';
import { ScrollSpyToc } from '@/components/ScrollSpyToc';
import { FavoriteButton } from '@/components/favorites';
import { RoyalGallery } from '@/components/royal/RoyalGallery';
import { RoyalEmblem } from '@/components/royal/RoyalEmblem';
import { RoyalMedia } from '@/components/royal/RoyalMedia';
import { KingCard } from '@/components/royal/KingCard';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { renderBody } from '@/lib/content';
import { breadcrumbLd, safeJson } from '@/lib/jsonld';
import {
  coverOf,
  empireForKing,
  empireName,
  galleryOf,
  getKing,
  getKingSlugs,
  getKings,
  kingDynasty,
  kingFacts,
  kingName,
  kingReign,
  kingSummary,
  kingTitle,
  kingsOfEmpire,
  monogramOf,
  royalToc,
  type RoyalEvent,
} from '@/lib/royal';
import { pageMetadata } from '@/lib/seo';

type Params = { locale: string; slug: string };

export function generateStaticParams(): Params[] {
  return routing.locales.flatMap((locale) => getKingSlugs().map((slug) => ({ locale, slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const king = getKing(slug);
  if (!isLocale(locale) || !king) return {};
  const indexable = king.meta.status === 'published' && king.bodies[locale] !== null;
  return pageMetadata({
    locale,
    path: `/kings/${slug}/`,
    title: kingName(king, locale),
    description: kingSummary(king, locale),
    indexable,
    type: 'article',
    image: `/og/royal/kings/${slug}-${locale}.png`,
    imageAlt: `${kingName(king, locale)} — ${kingReign(king, locale)}`,
  });
}

function timelineItems(events: RoyalEvent[] | undefined, slug: string) {
  return (events ?? []).map((e, i) => ({
    id: `${slug}-tl-${i}`,
    label: e.year,
    title: e.title,
    ...(e.body ? { body: e.body } : {}),
  }));
}

export default async function KingPage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const king = getKing(slug);
  if (!king) notFound();

  const [t, c] = await Promise.all([
    getTranslations({ locale, namespace: 'Kings' }),
    getTranslations({ locale, namespace: 'Common' }),
  ]);

  const name = kingName(king, locale);
  const cover = coverOf(king.meta);
  const gallery = galleryOf(king.meta);
  const empire = empireForKing(king);
  const all = getKings();
  const index = all.findIndex((k) => k.slug === king.slug);
  const prev = index > 0 ? all[index - 1] : undefined;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : undefined;
  const peers = empire
    ? kingsOfEmpire(empire.slug).filter((k) => k.slug !== king.slug).slice(0, 3)
    : [];
  const timeline = timelineItems(king.meta.timeline, king.slug);
  // One body per locale; a locale that has not been written shows the pending-translation note (same rule as works).
  const body = king.bodies[locale];
  const content = body ? await renderBody(body, { sectionNumbers: true }) : null;
  // Contents column: the body's headings (same ids as the rendered sections) plus the
  // timeline heading the Persian article appends; mirrors the works page reading layout.
  const toc = royalToc(body, locale === 'fa' && timeline.length > 0 ? t('timelineHeading') : null);

  const pageUrl = `/${locale}/kings/${slug}/`;
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name,
      description: kingSummary(king, locale),
      url: pageUrl,
      ...(king.meta.title_fa ? { jobTitle: kingTitle(king, locale) } : {}),
    },
    breadcrumbLd([
      { name: t('allKings'), url: `/${locale}/kings/` },
      { name },
    ]),
  ];

  return (
    <div className="royal-detail-page">
      {locale === 'fa' ? <FaAmiriPreload /> : null}
      {ld.map((o, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(o) }} />
      ))}
      <ReadingProgress />

      <Container style={{ paddingBlockStart: 'var(--space-6)' }}>
        <Breadcrumb
          label={t('breadcrumb')}
          items={[
            { label: t('allKings'), href: `/${locale}/kings/` },
            { label: name },
          ]}
        />
        <div className="royal-hero">
          <div className="royal-hero-figure">
            <RoyalMedia
              image={cover}
              name={name}
              monogram={monogramOf(king.meta, name)}
              className="royal-hero-media"
              sizes="(min-width: 1024px) 380px, 82vw"
              priority
            />
            <RoyalEmblem className="royal-hero-emblem" monogram={monogramOf(king.meta, name)} />
            {cover?.credit_fa ? <p className="cap">{cover.credit_fa}</p> : null}
          </div>
          <div className="royal-hero-copy">
            <Overline>
              {[locale === 'fa' ? king.meta.era_fa : king.meta.era_en, kingDynasty(king, locale)]
                .filter(Boolean)
                .join(' · ')}
            </Overline>
            {king.meta.status !== 'published' ? (
              <p>
                <Badge tone="warning">{t('draft')}</Badge>
              </p>
            ) : null}
            <h1 className="t-display royal-hero-title">{name}</h1>
            <p className="royal-hero-reign">
              <span>{t('reign')}</span>
              <b>{kingReign(king, locale)}</b>
            </p>
            {kingTitle(king, locale) ? <p className="lead">{kingTitle(king, locale)}</p> : null}
            <p className="royal-hero-summary">{kingSummary(king, locale)}</p>
            <div className="royal-hero-actions">
              <FavoriteButton kind="king" slug={king.slug} name={name} />
              {empire ? (
                <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href={`/empires/${empire.slug}`}>
                  {t('relatedEmpire')}: {empireName(empire, locale)}
                </Link>
              ) : null}
              <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href={`/compare?kind=kings&a=${king.slug}`}>
                {t('compare')}
              </Link>
              <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/kings">
                {t('allKings')}
              </Link>
            </div>
          </div>
        </div>
        <ArticleTools copyLabel={c('copyLink')} copiedLabel={c('copied')} failedLabel={c('copyFailed')} printLabel={c('print')} />
        <div style={{ marginBlockStart: 'var(--space-3)' }}>
          <ReadingComfort locale={locale} labels={{ group: c('readingComfort') }} />
        </div>
        <FaravaharDivider />
      </Container>

      <Container className="sec">
        <div className={toc.length > 0 ? 'detail' : 'detail detail-no-toc'}>
          <ScrollSpyToc items={toc} label={c('toc')} mobileLabel={c('tocMobile')} />
          <article className="article prose-body" lang={content ? locale : undefined}>
            {content ? content : <Note>{locale === 'en' && king.bodies.fa ? c('enPending') : t('bodyPending')}</Note>}

            {locale === 'fa' && timeline.length > 0 ? (
              <section aria-labelledby="royal-tl-h" className="royal-section">
                <h2 id="royal-tl-h" className="t-h3">{t('timelineHeading')}</h2>
                <Timeline label={t('timelineHeading')} headingLevel={3} items={timeline} />
              </section>
            ) : null}
          </article>

          <FactsBox
            title={t('factsTitle')}
            facts={kingFacts(king, locale).map((f) => ({ label: f.key, value: f.value }))}
            footer={
              empire ? (
                <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href={`/empires/${empire.slug}`}>
                  {t('empireLink')}
                </Link>
              ) : undefined
            }
          />
        </div>
      </Container>

      <Container className="sec royal-sections">
        <RoyalGallery
          images={gallery}
          title={gallery.length > 0 ? `${t('galleryTitle')} · ${localizeDigits(gallery.length, locale)}` : t('galleryTitle')}
          emptyNote={t('galleryNote')}
        />

        {peers.length > 0 ? (
          <section aria-labelledby="royal-peers-h" className="royal-section">
            <h2 id="royal-peers-h" className="t-h3">{t('relatedKings')}</h2>
            <div className="royal-grid">
              {peers.map((k) => (
                <KingCard key={k.slug} king={k} locale={locale} draftLabel={t('draft')} />
              ))}
            </div>
          </section>
        ) : null}

        <nav className="royal-pager" aria-label={t('allKings')}>
          {prev ? (
            <Link className="royal-pager-link" href={`/kings/${prev.slug}`} rel="prev">
              <span className="royal-pager-label">{t('prev')}</span>
              <span className="royal-pager-title">{kingName(prev, locale)}</span>
              <span className="royal-pager-meta">{kingReign(prev, locale)}</span>
            </Link>
          ) : (
            <span className="royal-pager-spacer" aria-hidden="true" />
          )}
          {next ? (
            <Link className="royal-pager-link royal-pager-link--end" href={`/kings/${next.slug}`} rel="next">
              <span className="royal-pager-label">{t('next')}</span>
              <span className="royal-pager-title">{kingName(next, locale)}</span>
              <span className="royal-pager-meta">{kingReign(next, locale)}</span>
            </Link>
          ) : null}
        </nav>
      </Container>
    </div>
  );
}

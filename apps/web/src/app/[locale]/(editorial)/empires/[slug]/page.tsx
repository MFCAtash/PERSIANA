import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Badge, Breadcrumb, Container, FactsBox, Note, Overline, Timeline, buttonClass } from '@persiana/ui';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { FavoriteButton } from '@/components/favorites';
import { RoyalGallery } from '@/components/royal/RoyalGallery';
import { RoyalMedia } from '@/components/royal/RoyalMedia';
import { KingCard } from '@/components/royal/KingCard';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { renderBody } from '@/lib/content';
import { breadcrumbLd, safeJson } from '@/lib/jsonld';
import {
  coverOf,
  empireFacts,
  empireName,
  empireSpan,
  empireType,
  galleryOf,
  getEmpire,
  getEmpireSlugs,
  getEmpires,
  kingsOfEmpire,
  monogramOf,
  type RoyalEvent,
} from '@/lib/royal';
import { pageMetadata } from '@/lib/seo';

type Params = { locale: string; slug: string };

export function generateStaticParams(): Params[] {
  return routing.locales.flatMap((locale) => getEmpireSlugs().map((slug) => ({ locale, slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const empire = getEmpire(slug);
  if (!isLocale(locale) || !empire) return {};
  const indexable = empire.meta.status === 'published' && Boolean(empire.body) && locale === 'fa';
  return pageMetadata({
    locale,
    path: `/empires/${slug}/`,
    title: empireName(empire, locale),
    description: locale === 'fa' ? empire.meta.summary_fa : empire.meta.summary_en ?? empire.meta.summary_fa,
    indexable,
    type: 'article',
    image: `/og/royal/empires/${slug}-${locale}.png`,
    imageAlt: `${empireName(empire, locale)} — ${empireSpan(empire, locale)}`,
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

export default async function EmpirePage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const empire = getEmpire(slug);
  if (!empire) notFound();

  const [t, c] = await Promise.all([
    getTranslations({ locale, namespace: 'Empires' }),
    getTranslations({ locale, namespace: 'Common' }),
  ]);

  const name = empireName(empire, locale);
  const cover = coverOf(empire.meta);
  const gallery = galleryOf(empire.meta);
  const kings = kingsOfEmpire(empire.slug);
  const all = getEmpires();
  const index = all.findIndex((e) => e.slug === empire.slug);
  const prev = index > 0 ? all[index - 1] : undefined;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : undefined;
  const timeline = timelineItems(empire.meta.timeline, empire.slug);
  // Bodies exist only in Persian for now; the English pages show the pending-translation note (same rule as works).
  const content = locale === 'fa' && empire.body ? await renderBody({ ...empire.body, locale }, { sectionNumbers: true }) : null;

  const pageUrl = `/${locale}/empires/${slug}/`;
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name,
      description: locale === 'fa' ? empire.meta.summary_fa : empire.meta.summary_en ?? empire.meta.summary_fa,
      url: pageUrl,
    },
    breadcrumbLd([
      { name: t('allEmpires'), url: `/${locale}/empires/` },
      { name },
    ]),
  ];

  return (
    <div className="royal-detail-page">
      {ld.map((o, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(o) }} />
      ))}

      <Container style={{ paddingBlockStart: 'var(--space-6)' }}>
        <Breadcrumb
          label={t('breadcrumb')}
          items={[
            { label: t('allEmpires'), href: `/${locale}/empires/` },
            { label: name },
          ]}
        />
        <div className="royal-hero royal-hero--empire">
          <div className="royal-hero-figure">
            <RoyalMedia
              image={cover}
              name={name}
              monogram={monogramOf(empire.meta, name)}
              className="royal-hero-media royal-hero-media--wide"
              sizes="(min-width: 1024px) 460px, 88vw"
              priority
            />
            {cover?.credit_fa ? <p className="cap">{cover.credit_fa}</p> : null}
          </div>
          <div className="royal-hero-copy">
            <Overline>
              {[empireType(empire, locale), locale === 'fa' ? empire.meta.era_fa : empire.meta.era_en]
                .filter(Boolean)
                .join(' · ')}
            </Overline>
            {empire.meta.status !== 'published' ? (
              <p>
                <Badge tone="warning">{t('draft')}</Badge>
              </p>
            ) : null}
            <h1 className="t-display royal-hero-title">{name}</h1>
            <p className="royal-hero-reign">
              <span>{t('span')}</span>
              <b>{empireSpan(empire, locale)}</b>
            </p>
            <p className="royal-hero-summary">{locale === 'fa' ? empire.meta.summary_fa : empire.meta.summary_en ?? empire.meta.summary_fa}</p>
            <div className="royal-hero-actions">
              <FavoriteButton kind="empire" slug={empire.slug} name={name} />
              {kings.length > 0 ? (
                <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="#royal-kings">
                  {t('kingsTitle')}
                </Link>
              ) : null}
              <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href={`/compare?kind=empires&a=${empire.slug}`}>
                {t('compare')}
              </Link>
              <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} href="/empires">
                {t('allEmpires')}
              </Link>
            </div>
          </div>
        </div>
        <FaravaharDivider />
      </Container>

      <Container className="sec">
        <div className="detail">
          <article className="article prose-body" lang={content ? locale : undefined}>
            {content ? content : <Note>{locale === 'en' && empire.body ? c('enPending') : t('bodyPending')}</Note>}

            {locale === 'fa' && timeline.length > 0 ? (
              <section aria-labelledby="royal-tl-h" className="royal-section">
                <h2 id="royal-tl-h" className="t-h3">{t('timelineHeading')}</h2>
                <Timeline label={t('timelineHeading')} headingLevel={3} items={timeline} />
              </section>
            ) : null}
          </article>

          <FactsBox
            title={t('factsTitle')}
            facts={empireFacts(empire, locale).map((f) => ({ label: f.key, value: f.value }))}
            footer={
              <Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/kings">
                {t('kingsTitle')}
              </Link>
            }
          />
        </div>
      </Container>

      <Container className="sec royal-sections">
        {kings.length > 0 ? (
          <section aria-labelledby="royal-kings" className="royal-section">
            <h2 id="royal-kings" className="t-h3">{t('kingsTitle')}</h2>
            <p className="cap">{t('kingsNote')}</p>
            <div className="royal-grid">
              {kings.map((k) => (
                <KingCard key={k.slug} king={k} locale={locale} draftLabel={t('draft')} />
              ))}
            </div>
          </section>
        ) : null}

        <RoyalGallery images={gallery} title={t('galleryTitle')} emptyNote={t('galleryNote')} />

        <nav className="royal-pager" aria-label={t('allEmpires')}>
          {prev ? (
            <Link className="royal-pager-link" href={`/empires/${prev.slug}`} rel="prev">
              <span className="royal-pager-label">{t('prev')}</span>
              <span className="royal-pager-title">{empireName(prev, locale)}</span>
              <span className="royal-pager-meta">{empireSpan(prev, locale)}</span>
            </Link>
          ) : (
            <span className="royal-pager-spacer" aria-hidden="true" />
          )}
          {next ? (
            <Link className="royal-pager-link royal-pager-link--end" href={`/empires/${next.slug}`} rel="next">
              <span className="royal-pager-label">{t('next')}</span>
              <span className="royal-pager-title">{empireName(next, locale)}</span>
              <span className="royal-pager-meta">{empireSpan(next, locale)}</span>
            </Link>
          ) : null}
        </nav>
      </Container>
    </div>
  );
}

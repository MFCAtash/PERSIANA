import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits, type Locale } from '@persiana/shared-utils';
import { AudioFacade } from '@persiana/ui/components/AudioFacade';
import { Badge, Breadcrumb, buttonClass, Container, Divider, FactsBox, Note } from '@persiana/ui/components/primitives';
import { CompareSlider } from '@persiana/ui/components/CompareSlider';
import { Maqam, maqamForWork } from '@persiana/ui/components/Maqam';
import { PoeticEpigraph } from '@persiana/ui/components/Tazhib';
import { ReadingComfort } from '@persiana/ui/components/ReadingComfort';
import { Timeline } from '@persiana/ui/components/Timeline';
import { VideoFacade } from '@persiana/ui/components/VideoFacade';
import { ArticleTools } from '@/components/ArticleTools';
import { FaAmiriPreload } from '@/components/FaAmiriPreload';
import { ReadingProgress } from '@/components/ReadingProgress';
import { ScrollSpyToc } from '@/components/ScrollSpyToc';
import { LazyHeritageMap } from '@/components/LazyHeritageMap';
import { mapsResponsive } from '@/lib/responsive';
import { ResponsiveImage } from '@/components/ResponsiveImage';
import { FavoriteButton } from '@/components/favorites';
import { SourcesList } from '@/components/SourcesList';
import { Reveal } from '@/components/Reveal';
import { GalleryGrid } from '@/components/GalleryGrid';
import { WorkCard } from '@/components/WorkCard';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getWork, getWorks, getWorkSlugs, heroImage, imageAlt, imageCredit, renderBody, usableImages, workName, type Work } from '@/lib/content';
import { breadcrumbLd, placeLd, safeJson } from '@/lib/jsonld';
import { lightboxItem, lightboxLabels } from '@/lib/gallery';
import { listingItem } from '@/lib/listing-items';
import { relatedTo } from '@/lib/related';
import { workTimeline } from '@/lib/timeline';
import { usableVideos, videoCredit, videoSources, videoTitle } from '@/lib/video';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { narrationFor, narrationPresentation } from '@/lib/narration';
import { epigraphFor } from '@/lib/poetry';
import { restorationPair } from '@/lib/restoration';
import { extractToc, splitLeadHeading } from '@/lib/toc';
import type { FactLine } from '@/lib/work-facts';

type Params = { locale: string; slug: string };

export function generateStaticParams(): Params[] {
  return routing.locales.flatMap((locale) => getWorkSlugs().map((slug) => ({ locale, slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const work = getWork(slug);
  if (!isLocale(locale) || !work) return {};
  // indexable only when published AND a body exists in this language (a missing translation stays noindex, roadmap 5.13)
  const indexable = work.meta.status === 'published' && work.bodies[locale] !== null;
  return pageMetadata({
    locale,
    path: `/works/${slug}/`,
    title: workName(work, locale),
    description: locale === 'fa' ? work.meta.card_summary_fa : undefined,
    indexable,
    type: 'article',
    image: `/og/works/${slug}-${locale}.png`,
    imageAlt: workName(work, locale),
  });
}

function facts(work: Work, locale: Locale, t: Awaited<ReturnType<typeof getTranslations>>, categoryLabel: string): FactLine[] {
  const confidence: FactLine = { label: t('confidence'), value: work.meta.confidence, ...(work.meta.confidence === 'unverified' ? { warning: true } : {}) };
  if (locale === 'fa' && work.meta.identity_table_fa.length > 0) {
    // verbatim rows from the received text; the confidence row is ours
    return [...work.meta.identity_table_fa.map((r) => ({ label: r.key, value: r.value })), confidence];
  }
  const criteria = work.bodies.fa?.frontmatter.criteria?.join(', ');
  return [
    { label: t('type'), value: categoryLabel },
    ...(work.meta.unesco_year ? [{ label: t('inscribed'), value: localizeDigits(work.meta.unesco_year, locale) }] : []),
    ...(criteria ? [{ label: t('criteria'), value: criteria }] : []),
    confidence,
  ];
}

export default async function WorkPage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const work = getWork(slug);
  if (!work) notFound();

  const [t, c, lb, s] = await Promise.all([getTranslations({ locale, namespace: 'Work' }), getTranslations({ locale, namespace: 'Common' }), getTranslations({ locale, namespace: 'Lightbox' }), getTranslations({ locale, namespace: 'Sources' })]);
  const staticFacts = facts(work, locale, t, c(work.meta.category));
  // The live facts island exists only in the API-enabled build; the default static export keeps
  // the server-rendered FactsBox and downloads none of the data-source/client code. Its `Work`
  // labels travel as props so the namespace is not added to the client message payload.
  const LiveFacts = process.env.NEXT_PUBLIC_USE_API === 'true'
    ? (await import('@/components/WorkFactsLive')).WorkFactsLive
    : null;
  const liveLabels = {
    keyFacts: t('keyFacts'), unescoId: t('unescoId'), province: t('province'), period: t('period'),
    type: t('type'), inscribed: t('inscribed'), criteria: t('criteria'), confidence: t('confidence'),
    liveRecord: t('liveRecord'), offline: t('offline'), onMap: t('onMap'),
  };
  const categoryLabels = { cultural: c('cultural'), natural: c('natural'), intangible: c('intangible'), tentative: c('tentative') };
  const body = work.bodies[locale];
  const { title: lead, rest } = body ? splitLeadHeading(body.source) : { title: null, rest: '' };
  const content = body ? await renderBody({ ...body, source: rest }, { sectionNumbers: true, citeLabel: (n) => t('citeLabel', { n }) }) : null;
  const contentToc = body ? extractToc(rest) : [];
  const hasSources = Boolean(body?.frontmatter.sources?.length);
  const toc = [
    ...contentToc,
    { id: 'epigraph-h', label: t('poeticMargin') },
    ...(hasSources ? [{ id: 'sources-h', label: s('title') }] : []),
  ];
  const hero = heroImage(work);
  const secondary = usableImages(work).find((i) => i.role === 'hero-secondary');
  const name = workName(work, locale);
  const gallery = usableImages(work).filter((i) => i !== hero && i !== secondary).slice(0, 6);
  const timeline = workTimeline(work.meta, locale);
  const videos = usableVideos(work.media.videos);
  const epigraph = epigraphFor(work, locale);
  const compare = restorationPair(work, locale);
  const narration = narrationFor(work);
  const audio = narration ? narrationPresentation(narration, work.slug, name, locale) : null;
  const all = getWorks();
  const relatedSlugs = relatedTo(work.slug, all.map((w) => listingItem(w, locale))).map((i) => i.slug);
  const related = relatedSlugs.map((s) => all.find((w) => w.slug === s)).filter((w): w is NonNullable<typeof w> => Boolean(w));
  const pins = getWorks().flatMap((w) => (w.coordinates ? [{ slug: w.slug, name: workName(w, locale), lng: w.coordinates[0], lat: w.coordinates[1] }] : []));
  // Every work page carries its own art family on the hero and gallery; unknown
  // slugs fall back to the editorial page default (ivory-gold).
  const workMaqam = maqamForWork(work.slug, 'editorial');

  const pageUrl = `${SITE_URL}/${locale}/works/${slug}/`;
  const ld = [
    placeLd({ name, url: pageUrl, locale, description: locale === 'fa' ? work.meta.card_summary_fa : undefined, coordinates: work.coordinates, coordinatesVerified: work.coordinatesVerified }),
    breadcrumbLd([{ name: t('home'), url: `${SITE_URL}/${locale}/` }, { name: t('works'), url: `${SITE_URL}/${locale}/works/` }, { name }]),
  ];

  return (
    <Maqam as="div" mode="editorial" name={workMaqam} className="work-page-maqam">
      {locale === 'fa' ? <FaAmiriPreload /> : null}
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(o) }} />)}
      <ReadingProgress />
      <Container style={{ paddingBlockStart: 'var(--space-6)' }} data-work-maqam={workMaqam}>
        <Breadcrumb label={t('breadcrumb')} items={[{ label: t('home'), href: `/${locale}/` }, { label: t('works'), href: `/${locale}/works/` }, { label: name }]} />
        <Maqam as="header" mode="editorial" name={workMaqam} className="hero-ed hero-ed--clean work-hero-maqam" data-hero-layout={hero && hero.height > hero.width ? 'portrait' : 'landscape'} data-hero-count={secondary ? '2' : '1'}>
          <div className="hero-ed-pair">
            {hero ? (
              <figure className="hero-ed-frame hero-ed-frame-main">
                <ResponsiveImage work={work} image={hero} alt={imageAlt(hero, work, locale)} priority sizes="(min-width: 768px) 58vw, calc(100vw - 32px)" className="hero-ed-photo" />
              </figure>
            ) : null}
            {secondary ? (
              <figure className="hero-ed-frame hero-ed-frame-side">
                <ResponsiveImage work={work} image={secondary} alt={imageAlt(secondary, work, locale)} priority sizes="(min-width: 768px) 38vw, calc(100vw - 32px)" className="hero-ed-photo" />
              </figure>
            ) : null}
          </div>
        </Maqam>
        <div className="work-hero-meta">
          <p className="overline">{[locale === 'fa' ? work.meta.province : null, locale === 'fa' ? work.bodies.fa?.frontmatter.period : null].filter(Boolean).join(' · ')}</p>
          {work.meta.status !== 'published' ? <div><Badge tone="warning">{c('draft')}</Badge></div> : null}
          <h1 className="t-display">{name}</h1>
          <FavoriteButton kind="work" slug={work.slug} name={name} />
          {hero ? <p className="cap">{imageCredit(hero, locale)}</p> : null}
        </div>
        <ArticleTools copyLabel={t('copyLink')} copiedLabel={t('copied')} failedLabel={t('copyFailed')} printLabel={t('print')} />
        <div style={{ marginBlockStart: 'var(--space-3)' }}><ReadingComfort locale={locale} labels={{ group: t('readingComfort') }} /></div>
      </Container>

      <Container className="sec">
        <div className="detail">
          <ScrollSpyToc items={toc.map((h) => ({ id: h.id, label: h.label }))} label={t('toc')} mobileLabel={t('tocMobile')} />
          <article className="article prose-body" lang={body ? locale : undefined}>
            {work.meta.status !== 'published' ? <Note>{c('draftNote')}</Note> : null}
            {locale === 'en' && !body ? <Note>{c('enPending')}</Note> : null}
            {lead ? <p className="lead" style={{ color: 'var(--color-text-primary)' }}>{lead}</p> : null}
            <Divider theme="editorial" />
            {content}
            <section aria-labelledby="epigraph-h" style={{ marginBlockStart: 'var(--space-8)' }}>
              <h2 id="epigraph-h" className="t-h4" style={{ marginBlockEnd: 'var(--space-2)' }}>
                <span className="ui-secnum" aria-hidden="true">{localizeDigits(String(contentToc.length + 1).padStart(2, '0'), locale)}</span>
                {t('poeticMargin')}
              </h2>
              <PoeticEpigraph verse={epigraph.verse} poet={epigraph.poet} translation={epigraph.translation} kicker={t('poeticMargin')} side="end" />
            </section>
            <SourcesList
              locale={locale}
              sources={body?.frontmatter.sources ?? []}
              sectionNumber={localizeDigits(String(contentToc.length + 2).padStart(2, '0'), locale)}
            />
          </article>
          {LiveFacts ? (
            <LiveFacts slug={work.slug} locale={locale} staticFacts={staticFacts} labels={liveLabels} categoryLabels={categoryLabels} />
          ) : (
            <FactsBox
              title={t('keyFacts')}
              facts={staticFacts.map((f) => ({
                label: f.label,
                value: f.warning ? <Badge tone="warning">{c('unverified')}</Badge> : f.value,
              }))}
              footer={<Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/explore">{t('onMap')}</Link>}
            />
          )}
        </div>

        <section aria-labelledby="map-h" className="ui-chapter-reveal" style={{ marginBlockStart: 'var(--space-16)' }}>
          <h2 id="map-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('approxMap')}</h2>
          <div className="wrap"><LazyHeritageMap pins={pins} highlight={work.slug} label={`${t('approxMap')}: ${name}`} locale={locale} compact mapSources={mapsResponsive('/maps/iran-vintage.jpg')} /></div>
        </section>

        {timeline.length > 0 ? (
          <section aria-labelledby="tl-h" className="ui-chapter-reveal" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="tl-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('timeline')}</h2>
            <Timeline label={t('timeline')} headingLevel={3} items={timeline.map((r) => ({ id: r.id, label: r.label, title: r.title, ...(r.text ? { body: r.text } : {}) }))} />
          </section>
        ) : null}

        {videos.length > 0 ? (
          <section aria-labelledby="vid-h" className="ui-chapter-reveal" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="vid-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('video')}</h2>
            {videos.map((v) => (
              <VideoFacade
                key={v.file_name}
                {...videoSources(work.slug, v, locale)}
                width={v.width}
                height={v.height}
                title={videoTitle(v, locale, name)}
                playLabel={t('playVideo')}
                captionsMissing={t('captionsMissing')}
                credit={videoCredit(v, locale)}
                creditMissing={t('videoCreditMissing')}
              />
            ))}
          </section>
        ) : null}

        {compare ? (
          <section aria-labelledby="compare-h" className="ui-chapter-reveal" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="compare-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('compareTitle')}</h2>
            <CompareSlider before={compare.before} after={compare.after} labels={compare.labels} />
          </section>
        ) : null}

        {audio ? (
          <section aria-labelledby="audio-h" className="ui-chapter-reveal" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="audio-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('audioTitle')}</h2>
            <AudioFacade src={audio.src} title={audio.title} playLabel={audio.playLabel} pauseLabel={audio.pauseLabel} credit={audio.credit} />
          </section>
        ) : null}

        {gallery.length > 0 ? (
          <Maqam as="section" mode="editorial" name={workMaqam} className="ui-chapter-reveal work-gallery-maqam" aria-labelledby="gal-h" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="gal-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('gallery')}</h2>
            <GalleryGrid
              locale={locale}
              labels={lightboxLabels((k) => lb(k))}
              entries={gallery.map((im) => {
                const ref = { id: `${work.slug}/${im.file_name}`, work, image: im };
                return { id: ref.id, workSlug: work.slug, workName: name, thumb: <ResponsiveImage work={work} image={im} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />, lightbox: lightboxItem(ref, locale), credit: imageCredit(im, locale) };
              })}
            />
          </Maqam>
        ) : null}

        {related.length > 0 ? (
          <section aria-labelledby="rel-h" style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 id="rel-h" className="t-h3" style={{ marginBlockEnd: 'var(--space-4)' }}>{t('related')}</h2>
            <Reveal className="cards">{related.map((w) => <WorkCard key={w.slug} work={w} locale={locale} />)}</Reveal>
          </section>
        ) : null}
      </Container>
    </Maqam>
  );
}

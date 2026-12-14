import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { buttonClass, Container, Overline, Section } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { HeroTriptych } from '@/components/HeroTriptych';
import { HomeGallery } from '@/components/HomeGallery';
import { HomeShowcaseLazy } from '@/components/HomeShowcaseLazy';
import { LazyHeritageMap } from '@/components/LazyHeritageMap';
import { Picture } from '@/components/Picture';
import { SHOWCASE_CANDIDATES } from '@/lib/stories/showcase';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { gallerySources, lightboxItem } from '@/lib/gallery';
import { mapsResponsive } from '@/lib/responsive';
import { getWorks, heroImage, workName } from '@/lib/content';
import { getEmpires, getKings } from '@/lib/royal';
import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Meta' });
  return pageMetadata({ locale, path: '/', title: t('siteName'), description: t('description') });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Home' });
  const ts = await getTranslations({ locale, namespace: 'Stories' });
  const works = getWorks();
  const kings = getKings();
  const empires = getEmpires();
  // Ten frames for the ten heritage sites — each work's best approved image.
  const strip = works.flatMap((work) => {
    const image = heroImage(work);
    return image ? [{ id: `${work.slug}/${image.file_name}`, work, image }] : [];
  }).slice(0, 10);
  const galleryItems = strip.map((ref) => lightboxItem(ref, locale));
  const galleryItemsSources = strip.map((ref) => gallerySources(ref));
  const gallerySlugs = strip.map((ref) => ref.work.slug);
  const pins = works.flatMap((w) => (w.coordinates ? [{ slug: w.slug, name: workName(w, locale), lng: w.coordinates[0], lat: w.coordinates[1], category: w.meta.category }] : []));
  return (
    <>
      <section className="hero sec hero--cinema">
        <Container className="grid">
          <div className="hero-copy">
            <span className="hero-ornament" aria-hidden="true">
              <span className="hero-ornament-mark">✦</span>
            </span>
            <Overline>{t('overline')}</Overline>
            <h1 className="t-display hero-title-gold">
              {t('titleLine1')}
              <br />
              {t('titleLine2')}
            </h1>
            <span className="hero-divider" aria-hidden="true" />
            <p className="lead" style={{ marginBlockStart: 'var(--space-5)' }}>{t('lead')}</p>
            <div className="cta">
              <Link className={buttonClass({ variant: 'primary', size: 'lg' })} href="/works">{t('ctaWorks')}</Link>
              <Link className={buttonClass({ variant: 'secondary', size: 'lg' })} href="/explore">{t('ctaMap')}</Link>
            </div>
          </div>
          <HeroTriptych locale={locale} />
        </Container>
      </section>
      <FaravaharDivider />
      <Section>
        <Container>
          <HomeShowcaseLazy images={SHOWCASE_CANDIDATES} locale={locale} />
        </Container>
      </Section>
      <Section className="sec-spot ds-reveal">
        <Container>
          <div className="royal-home">
            <Link className="royal-home-tile" href="/kings">
              <span className="royal-home-index" aria-hidden="true">{localizeDigits(String(kings.length), locale)}</span>
              <Overline>{t('kingsOverline')}</Overline>
              <span className="royal-home-title">{t('kingsTitle')}</span>
              <span className="royal-home-lead">{t('kingsLead')}</span>
              <span className="royal-home-cta">{t('kingsCta')} <span aria-hidden="true">{locale === 'fa' ? '←' : '→'}</span></span>
            </Link>
            <Link className="royal-home-tile" href="/empires">
              <span className="royal-home-index" aria-hidden="true">{localizeDigits(String(empires.length), locale)}</span>
              <Overline>{t('empiresOverline')}</Overline>
              <span className="royal-home-title">{t('empiresTitle')}</span>
              <span className="royal-home-lead">{t('empiresLead')}</span>
              <span className="royal-home-cta">{t('empiresCta')} <span aria-hidden="true">{locale === 'fa' ? '←' : '→'}</span></span>
            </Link>
          </div>
        </Container>
      </Section>
      <Section className="sec-spot ds-reveal">
        <Container className="split">
          <div>
            <Overline>{t('mapOverline')}</Overline>
            <h2 className="t-h2">{t('mapTitle')}</h2>
            <p className="lead">{t('mapLead')}</p>
            <div className="cta"><Link className={buttonClass({ variant: 'secondary' })} href="/explore">{t('mapOpen')}</Link></div>
          </div>
          <div>
            <LazyHeritageMap pins={pins} label={t('mapTitle')} locale={locale} stackAside mapSources={mapsResponsive('/maps/iran-vintage.jpg')} />
          </div>
        </Container>
      </Section>
      <Section className="sec-spot ds-reveal">
        <Container>
          <div style={{ maxInlineSize: '62ch' }}>
            <Overline>{t('introOverline')}</Overline>
            <h2 className="t-h2">{t('introTitle')}</h2>
            <p className="lead">{t('introLead', { count: localizeDigits(works.length, locale) })}</p>
            <div className="cta"><Link className={buttonClass({ variant: 'secondary' })} href="/about">{t('introCta')}</Link></div>
          </div>
        </Container>
      </Section>
      {strip.length > 0 ? (
        <Section className="sec-spot ds-reveal">
          <Container>
            <div className="sec-head">
              <div>
                <Overline>{t('galleryOverline')}</Overline>
                <h2 className="t-h2">{t('galleryTitle')}</h2>
              </div>
              <Link className={buttonClass({ variant: 'ghost' })} href="/gallery">{t('galleryAll')}</Link>
            </div>
            <HomeGallery items={galleryItems} sources={galleryItemsSources} slugs={gallerySlugs} locale={locale} />
          </Container>
        </Section>
      ) : null}
      {galleryItems[0] ? (
        <Section>
          <Container>
            <Link className="he-video-banner" href="/stories">
              <Picture sources={galleryItemsSources[0]} src={galleryItems[0].src} alt="" width={galleryItems[0].width} height={galleryItems[0].height} sizes="(min-width: 1024px) 1108px, 92vw" />
              <span className="he-video-banner-body">
                <span className="he-video-banner-play" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" focusable="false">
                    <path d="M8 5v14l11-7Z" fill="currentColor" />
                  </svg>
                </span>
                <span>
                  <Overline>{ts('homeOverline')}</Overline>
                  <span className="he-video-banner-title">{ts('homeTitle')}</span>
                  <span className="he-video-banner-lead">{ts('homeLead')}</span>
                </span>
              </span>
            </Link>
          </Container>
        </Section>
      ) : null}
      <Section className="sec-spot ds-reveal">
        <Container>
          <Overline>{t('journalOverline')}</Overline>
          <h2 className="t-h2">{t('journalTitle')}</h2>
          <p className="lead">{t('journalLead')}</p>
          <div className="cta"><Link className={buttonClass({ variant: 'ghost' })} href="/journal">{t('journalCta')}</Link></div>
        </Container>
      </Section>
    </>
  );
}

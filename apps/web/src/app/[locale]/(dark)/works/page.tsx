import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { CarpetIndex } from '@persiana/ui/components/CarpetIndex';
import { Container, Overline } from '@persiana/ui/components/primitives';
import { FaravaharDivider } from '@/components/FaravaharDivider';
import { FaAmiriPreload } from '@/components/FaAmiriPreload';
import { WorkCard } from '@/components/WorkCard';
import { WorksIsland } from '@/components/WorksIsland';
import { WorksStaticCatalogue } from '@/components/WorksStaticCatalogue';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getWorks, heroImage, workName, imageAlt } from '@/lib/content';
import { getManifestEntry } from '@/lib/media-manifest';
import { pictureData } from '@/lib/media';
import { listingItem } from '@/lib/listing-items';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Works' });
  return pageMetadata({ locale, path: '/works/', title: t('title'), description: t('lead') });
}

export default async function WorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Works' });
  const works = getWorks();
  const entries = works.map((w) => ({ item: listingItem(w, locale), card: <WorkCard key={w.slug} work={w} locale={locale} /> }));
  return (
    <Container className="sec works-archive">
      {locale === 'fa' ? <FaAmiriPreload /> : null}
      <Overline>{t('overline')}</Overline>
      <h1 className="t-h1">{t('title')}</h1>
      <p className="lead">{t('lead')}</p>
      <FaravaharDivider />
      <div className="works-carpet-stage">
        <div className="works-carpet-flag" aria-hidden="true" style={{ backgroundImage: "url('/flags/derafsh-kaveh.svg')" }} />
        <section aria-labelledby="carpet-index-h">
          <h2 id="carpet-index-h" className="t-h3">{t('carpetIndex')}</h2>
          <CarpetIndex
            label={t('carpetIndex')}
            locale={locale}
            linkAs={Link}
            items={works.map((w) => {
              const image = heroImage(w);
              const p = image ? pictureData(getManifestEntry(w.slug, image.file_name), `/media/${w.slug}`) : undefined;
              const visual = image && p
                ? {
                    src: p.fallback,
                    alt: imageAlt(image, w, locale),
                    sources: { avif: p.avif, webp: p.webp, jpeg: p.jpeg },
                    width: p.width,
                    height: p.height,
                    sizes: '(min-width: 1024px) 20vw, (min-width: 768px) 30vw, calc(50vw - 40px)',
                    blur: p.blur,
                  }
                : undefined;
              return { id: w.slug, label: workName(w, locale), href: `/works/${w.slug}`, meta: locale === 'fa' ? w.meta.province : undefined, visual };
            })}
          />
        </section>
      </div>
      <WorksIsland entries={entries} locale={locale}>
        <WorksStaticCatalogue entries={entries} locale={locale} />
      </WorksIsland>
    </Container>
  );
}

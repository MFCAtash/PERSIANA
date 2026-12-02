import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { buttonClass, Container, Overline, Section } from '@persiana/ui';
import { CinematicIntro, type FilmFrame } from '@/components/CinematicIntro';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getWorks, heroImage, imageAlt, workName } from '@/lib/content';
import { getManifestEntry } from '@/lib/media-manifest';
import { pictureData } from '@/lib/media';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Video' });
  return pageMetadata({ locale, path: '/video/', title: t('title'), description: t('lead') });
}

export default async function VideoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Video' });
  const works = getWorks();

  const films = works.flatMap((work) => {
    const image = heroImage(work);
    if (!image) return [];
    const picture = pictureData(getManifestEntry(work.slug, image.file_name), `/media/${work.slug}`);
    return [{ work, image, picture }];
  });

  const frames: FilmFrame[] = films.map(({ work, image, picture }) => ({
    src: picture.fallback,
    alt: imageAlt(image, work, locale),
    title: workName(work, locale),
    caption:
      locale === 'fa'
        ? work.meta.card_summary_fa ?? `${work.meta.province ?? ''} · میراث جهانی`
        : `${work.meta.category === 'natural' ? 'Natural' : 'Cultural'} World Heritage${work.meta.unesco_year ? ` · ${work.meta.unesco_year}` : ''}`,
    href: `/works/${work.slug}`,
  }));

  return (
    <>
      <Section className="sec">
        <Container>
          <Overline>{t('overline')}</Overline>
          <h1 className="t-h1">{t('title')}</h1>
          <p className="lead">{t('lead')}</p>
          {frames.length > 0 ? <CinematicIntro frames={frames} locale={locale} /> : null}
          <p className="note">{t('note')}</p>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="sec-head">
            <div>
              <Overline>{t('worksTitle')}</Overline>
              <h2 className="t-h2">{t('worksLead')}</h2>
            </div>
            <Link className={buttonClass({ variant: 'ghost' })} href="/works">{t('allWorks')}</Link>
          </div>
          <ul className="he-film-grid" role="list">
            {films.map(({ work, image, picture }) => (
              <li key={work.slug}>
                <Link className="he-film-card" href={`/works/${work.slug}`}>
                  <span className="he-film-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={picture.fallback} alt={imageAlt(image, work, locale)} width={picture.width} height={picture.height} loading="lazy" decoding="async" />
                    <span className="he-film-play" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="22" height="22" focusable="false">
                        <path d="M8 5v14l11-7Z" fill="currentColor" />
                      </svg>
                    </span>
                    <span className="he-film-badge">{t('coming')}</span>
                  </span>
                  <span className="he-film-meta">
                    <strong>{workName(work, locale)}</strong>
                    <span>
                      {locale === 'fa'
                        ? `${work.meta.province ?? ''}${work.meta.unesco_year ? ` · ${localizeDigits(work.meta.unesco_year, locale)}` : ''}`
                        : `${work.meta.category}${work.meta.unesco_year ? ` · ${work.meta.unesco_year}` : ''}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
    </>
  );
}

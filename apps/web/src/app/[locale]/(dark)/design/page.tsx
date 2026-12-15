import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, type Locale } from '@persiana/shared-utils';
import { Container, Overline, Section } from '@persiana/ui/components/primitives';
import { MAQAM_META, THEME_FAMILY_NAMES, type ThemeFamilyName } from '@persiana/ui/components/Maqam';
import { BrandMark } from '@/components/BrandMark';
import { ArtDirectionGallery } from '@/components/ArtDirectionGallery';
import { DesignStudio } from '@/components/DesignStudio';
import s from '@/components/DesignPreview.module.css';
import { SHOWCASE_CANDIDATES } from '@/lib/stories/showcase';
import { routing } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Design' });
  return pageMetadata({ locale, path: '/design/', title: t('title'), description: t('lead') });
}

const PAIRS = ['a', 'b', 'c', 'd'] as const;

const MOCK_CLASS = { a: s.mockA, b: s.mockB, c: s.mockC } as const;

function MockHeader({ variant, labels, brand }: { variant: 'a' | 'b' | 'c'; labels: string[]; brand: string }) {
  return (
    <div className={`${s.mock} ${MOCK_CLASS[variant]}`}>
      <span className={s.mockBrand}>{brand}</span>
      <span className={s.mockLinks}>
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </span>
      <span className={s.mockActions}>
        <span className={s.mockDot} />
        <span className={s.mockDot} />
      </span>
    </div>
  );
}

export default async function DesignPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Design' });
  const navLabels = [t('navHome'), t('navWorks'), t('navGallery'), t('navStories')];
  const seenCategory = new Set<string>();
  const studioImages = SHOWCASE_CANDIDATES.filter((image) => {
    if (image.category === 'shushtar') return false;
    if (seenCategory.has(image.category)) return false;
    seenCategory.add(image.category);
    return true;
  })
    .slice(0, 8)
    .map((image) => ({
      id: image.id,
      src: image.src,
      thumb: image.thumb,
      title: image.title[locale as Locale],
      category: image.category,
    }));

  return (
    <Section className="sec">
      <Container>
        <Overline>{t('overline')}</Overline>
        <h1 className="t-h1">{t('title')}</h1>
        <p className="lead">{t('lead')}</p>

        <section className={s.block} aria-labelledby="design-logo">
          <div className={s.blockHead}>
            <h2 id="design-logo" className="t-h2">{t('logoTitle')}</h2>
            <p className={s.blockLead}>{t('logoLead')}</p>
          </div>
          <ul className={s.grid} role="list">
            <li className={s.card}>
              <div className={s.stage}>
                <BrandMark className={s.iwanP} sizes="192px" />
              </div>
              <span className={s.tag}>{t('optionA')}</span>
              <h3>{t('logoA')}</h3>
              <p>{t('logoANote')}</p>
            </li>
          </ul>
        </section>

        <section className={s.block} aria-labelledby="design-type">
          <div className={s.blockHead}>
            <h2 id="design-type" className="t-h2">{t('typeTitle')}</h2>
            <p className={s.blockLead}>{t('typeLead')}</p>
          </div>
          <ul className={`${s.grid} ${s.typeGrid}`} role="list">
            {PAIRS.map((key, index) => (
              <li key={key} className={`${s.card} ${s.typeCard} ${s[`pair${['AmiriLateef', 'GulzarAmiri', 'LateefAmiri', 'AmiriAmiri'][index]}` as 'pairAmiriLateef']}`}>
                <span className={s.tag}>{t(`type${key.toUpperCase()}Label`)}</span>
                <span className={s.typeSample}>{t('sampleTitle')}</span>
                <span className={s.typeBody}>{t('sampleBody')}</span>
                <span className={s.typeLatin}>{t('sampleLatin')}</span>
                <h3>{t(`type${key.toUpperCase()}`)}</h3>
                <p>{t(`type${key.toUpperCase()}Note`)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.block} aria-labelledby="design-nav">
          <div className={s.blockHead}>
            <h2 id="design-nav" className="t-h2">{t('navTitle')}</h2>
            <p className={s.blockLead}>{t('navLead')}</p>
          </div>
          <div className={`${s.grid} ${s.headerGrid}`}>
            {(['a', 'b', 'c'] as const).map((key) => (
              <div key={key} className={s.headerStudy}>
                <MockHeader variant={key} labels={navLabels} brand={locale === 'fa' ? 'میراث پارسی' : 'PERSIANA'} />
                <h3>{t(`nav${key.toUpperCase()}`)}</h3>
                <p>{t(`nav${key.toUpperCase()}Note`)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={s.block} aria-labelledby="design-palette">
          <div className={s.blockHead}>
            <h2 id="design-palette" className="t-h2">{t('paletteTitle')}</h2>
            <p className={s.blockLead}>{t('paletteLead')}</p>
          </div>
          <ul className={`${s.grid} ${s.paletteGrid}`} role="list">
            {THEME_FAMILY_NAMES.map((name: ThemeFamilyName) => (
              <li key={name} className={s.swatch} data-maqam={name} data-mode="cinematic" data-maqam-preview>
                <span className={s.swatchChip} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span className={s.swatchName}>{MAQAM_META[name][locale as Locale]}</span>
                <span className={s.swatchUse}>{MAQAM_META[name].use}</span>
              </li>
            ))}
          </ul>
          <p className={s.blockLead}>{t('paletteHint')}</p>
        </section>

        <p className={s.choose}>{t('choose')}</p>

        <DesignStudio locale={locale} images={studioImages} />

        <ArtDirectionGallery locale={locale} images={studioImages} />

        <p className="adg-lead" style={{ marginBlockStart: 'var(--space-12)' }}>
          {locale === 'fa' ? 'همهٔ فیچرها و ۵۵ ایده را زنده ببینید:' : 'See every feature and all 55 ideas live:'}{' '}
          <a className="ds-gold-underline" href={`/${locale}/design/lab/`}>
            {locale === 'fa' ? 'آزمایشگاه فیچر →' : 'Feature Lab →'}
          </a>
        </p>

        <p className="adg-lead" style={{ marginBlockStart: 'var(--space-4)' }}>
          {locale === 'fa'
            ? 'فونت نستعلیق، تیتر صفحهٔ اصلی، منو، اسکرول، نمایشگر تصویر و پالت نور را زنده ببینید و انتخاب کنید:'
            : 'See the Nastaliq type, the home headline, menu, scroll, showcases and light palette live — and choose:'}{' '}
          <a className="ds-gold-underline" href={`/${locale}/design/ideas/`}>
            {locale === 'fa' ? 'آزمایشگاه ایده‌ها →' : 'Ideas Lab →'}
          </a>
        </p>
      </Container>
    </Section>
  );
}

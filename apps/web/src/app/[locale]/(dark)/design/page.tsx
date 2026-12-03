import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, type Locale } from '@persiana/shared-utils';
import { Container, MAQAM_META, Overline, Section, THEME_FAMILY_NAMES, type ThemeFamilyName } from '@persiana/ui';
import { BrandMark } from '@/components/BrandMark';
import s from '@/components/DesignPreview.module.css';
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

function StarMark() {
  return (
    <svg className={s.star} viewBox="0 0 120 120" role="img" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <path
          className={s.starFill}
          d="M60 4 75 32 105 15 88 45 116 60 88 75 105 105 75 88 60 116 45 88 15 105 32 75 4 60 32 45 15 15 45 32Z"
        />
        <circle cx="60" cy="60" r="21" />
        <circle cx="60" cy="60" r="13" opacity="0.55" />
        <path d="M60 39c9 7 9 14 0 21-9-7-9-14 0-21Z" />
        <path d="M60 81c-9-7-9-14 0-21 9 7 9 14 0 21Z" />
        <path d="M39 60c7-9 14-9 21 0-7 9-14 9-21 0Z" />
        <path d="M81 60c-7 9-14 9-21 0 7-9 14-9 21 0Z" />
      </g>
    </svg>
  );
}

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
          <ul className={`${s.grid} ${s.logoGrid}`} role="list">
            <li className={s.card}>
              <div className={s.stage}>
                <BrandMark className={s.faravahar} />
              </div>
              <span className={s.tag}>{t('optionA')}</span>
              <h3>{t('logoA')}</h3>
              <p>{t('logoANote')}</p>
            </li>
            <li className={s.card}>
              <div className={s.stage}>
                <span className={s.monogram} aria-hidden="true">
                  <span className={s.monogramLetter}>پ</span>
                </span>
              </div>
              <span className={s.tag}>{t('optionB')}</span>
              <h3>{t('logoB')}</h3>
              <p>{t('logoBNote')}</p>
            </li>
            <li className={s.card}>
              <div className={s.stage}>
                <StarMark />
              </div>
              <span className={s.tag}>{t('optionC')}</span>
              <h3>{t('logoC')}</h3>
              <p>{t('logoCNote')}</p>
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
              <li key={name} className={s.swatch} data-maqam={name} data-mode="cinematic">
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
      </Container>
    </Section>
  );
}

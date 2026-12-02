import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, localizeDigits } from '@persiana/shared-utils';
import { Badge, Timeline } from '@persiana/ui';
import { Link } from '@/i18n/navigation';
import { Reveal } from '@/components/Reveal';
import { StaticPage } from '@/components/StaticPage';
import { WorkCard } from '@/components/WorkCard';
import { routing } from '@/i18n/routing';
import { ARCH_ELEMENTS } from '@/lib/architecture';
import { getWorks, workName } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
import { PERIODS, periodKeys } from '@/lib/taxonomy';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Architecture' });
  return pageMetadata({ locale, path: '/architecture/', title: t('title'), description: t('lead') });
}

export default async function ArchitecturePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Architecture' });
  const works = getWorks().map((w) => ({ w, periods: periodKeys(w.bodies.fa?.frontmatter.period) }));
  const inscribed = getWorks().filter((w) => typeof w.meta.unesco_year === 'number').sort((a, b) => (a.meta.unesco_year as number) - (b.meta.unesco_year as number) || a.order - b.order);
  const periods = PERIODS.map((p) => ({ ...p, works: works.filter((x) => x.periods.includes(p.key)).map((x) => x.w) })).filter((p) => p.works.length > 0);
  return (
    <StaticPage locale={locale} path="/architecture/" ns="Architecture" draft>
      <div>
        <h2>{t('timelineTitle')}</h2>
        <p className="cap">{t('timelineNote')}</p>
        <Timeline
          label={t('timelineTitle')}
          items={inscribed.map((w) => ({ id: w.slug, label: localizeDigits(w.meta.unesco_year as number, locale).replace(/[,٬]/g, ''), title: <Link href={`/works/${w.slug}`}>{workName(w, locale)}</Link>, tag: t('unverifiedTag') }))}
        />
        <h2 style={{ marginBlockStart: 'var(--space-16)' }}>{t('periodsTitle')}</h2>
        <p className="cap">{t('periodsNote')}</p>
        {periods.map((p) => (
          <section key={p.key} aria-labelledby={`p-${p.key}`} style={{ marginBlockStart: 'var(--space-8)' }}>
            <h3 id={`p-${p.key}`} className="t-h3">{locale === 'fa' ? p.fa : p.en} <span className="cap">({localizeDigits(p.works.length, locale)})</span></h3>
            <Reveal className="cards">
              {p.works.map((w) => <WorkCard key={w.slug} work={w} locale={locale} />)}
            </Reveal>
          </section>
        ))}
        <h2 style={{ marginBlockStart: 'var(--space-16)' }}>{t('elementsTitle')}</h2>
        <p className="cap">{t('elementsNote')}</p>
        <ul className="ui-terms" role="list">
          {ARCH_ELEMENTS.map((e) => (
            <li key={e.key}>
              <Link className="t-h4" href={`/architecture/${e.key}`}>{locale === 'fa' ? e.fa : e.en}</Link>
              <Badge tone="warning">{t('inPreparation')}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </StaticPage>
  );
}

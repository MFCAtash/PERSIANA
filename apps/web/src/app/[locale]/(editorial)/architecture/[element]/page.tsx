import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@persiana/shared-utils';
import { Badge, Breadcrumb, Container, Divider, Note, Overline } from '@persiana/ui';
import { Link } from '@/i18n/navigation';
import { Reveal } from '@/components/Reveal';
import { SourcesList } from '@/components/SourcesList';
import { WorkCard } from '@/components/WorkCard';
import { routing } from '@/i18n/routing';
import { ARCH_ELEMENTS, getElement, worksMentioning } from '@/lib/architecture';
import { getElementDoc } from '@/lib/architecture-content';
import { getWorks, renderBody } from '@/lib/content';
import type { Body } from '@/lib/content';
import { breadcrumbLd, safeJson } from '@/lib/jsonld';
import { pageMetadata, SITE_URL } from '@/lib/seo';

type Params = { locale: string; element: string };

export function generateStaticParams(): Params[] {
  return routing.locales.flatMap((locale) => ARCH_ELEMENTS.map((e) => ({ locale, element: e.key })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, element } = await params;
  const el = getElement(element);
  if (!isLocale(locale) || !el) return {};
  const t = await getTranslations({ locale, namespace: 'Architecture' });
  // indexable only when a published + verified + sourced description exists in THIS language
  return pageMetadata({ locale, path: `/architecture/${el.key}/`, title: `${locale === 'fa' ? el.fa : el.en} — ${t('title')}`, indexable: getElementDoc(el.key, locale) !== undefined });
}

export default async function ArchitectureElementPage({ params }: { params: Promise<Params> }) {
  const { locale, element } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const el = getElement(element);
  if (!el) notFound();

  const [t, w] = await Promise.all([getTranslations({ locale, namespace: 'Architecture' }), getTranslations({ locale, namespace: 'Work' })]);
  const name = locale === 'fa' ? el.fa : el.en;
  const doc = getElementDoc(el.key, locale);
  const content = doc ? await renderBody({ locale, file: doc.file, format: 'mdx', source: doc.source } as Body) : null;
  const works = getWorks();
  const mentioned = worksMentioning(el, works.map((work) => ({ work, text: work.bodies.fa?.source ?? '' })));
  const others = ARCH_ELEMENTS.filter((e) => e.key !== el.key);
  const ld = breadcrumbLd([
    { name: w('home'), url: `${SITE_URL}/${locale}/` },
    { name: t('title'), url: `${SITE_URL}/${locale}/architecture/` },
    { name },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />
      <Container prose className="sec">
        <Breadcrumb label={w('breadcrumb')} items={[{ label: w('home'), href: `/${locale}/` }, { label: t('title'), href: `/${locale}/architecture/` }, { label: name }]} />
        <Overline>{t('elementOverline')}</Overline>
        <h1 className="t-h1">{name}</h1>
        {doc ? null : <Note>{t('elementPending')}</Note>}
        <Divider theme="editorial" />
        <div className="article prose-body">
          {doc ? content : <p><Badge tone="warning">{t('inPreparation')}</Badge></p>}
          {doc ? <SourcesList locale={locale} sources={doc.fm.sources} /> : null}
          <h2 id="mentions">{t('mentionedIn')}</h2>
          <p className="cap">{t('mentionedNote')}</p>
          {mentioned.length > 0 ? (
            <Reveal className="cards">{mentioned.map((work) => <WorkCard key={work.slug} work={work} locale={locale} />)}</Reveal>
          ) : (
            <p>{t('noMentions')}</p>
          )}
          <nav aria-label={t('elementsAria')} style={{ marginBlockStart: 'var(--space-16)' }}>
            <h2 className="t-h3">{t('allElements')}</h2>
            <ul className="ui-terms" role="list">
              {others.map((e) => (
                <li key={e.key}><Link href={`/architecture/${e.key}`}>{locale === 'fa' ? e.fa : e.en}</Link></li>
              ))}
              <li><Link href="/architecture">{t('title')}</Link></li>
            </ul>
          </nav>
        </div>
      </Container>
    </>
  );
}

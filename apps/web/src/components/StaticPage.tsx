import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@persiana/shared-utils';
import { Breadcrumb, Container, Divider, Note, Overline } from '@persiana/ui/components/primitives';
import { breadcrumbLd, safeJson } from '@/lib/jsonld';
import { SITE_URL } from '@/lib/seo';

export interface Section { heading: string; paragraphs: string[] }

/** Editorial shell shared by About / Contact / Privacy / Architecture / Journal: breadcrumb (+ JSON-LD), h1, lead, optional draft notice. */
export async function StaticPage({ locale, path, ns, draft = false, showSections = true, children }: { locale: Locale; path: string; ns: string; draft?: boolean; showSections?: boolean; children?: ReactNode }) {
  const [t, w, c] = await Promise.all([getTranslations({ locale, namespace: ns }), getTranslations({ locale, namespace: 'Work' }), getTranslations({ locale, namespace: 'Common' })]);
  const ld = breadcrumbLd([{ name: w('home'), url: `${SITE_URL}/${locale}/` }, { name: t('title') }]);
  const sections = (showSections && t.has('sections') ? (t.raw('sections') as Section[]) : []);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />
      <Container prose className="sec">
        <Breadcrumb label={w('breadcrumb')} items={[{ label: w('home'), href: `/${locale}/` }, { label: t('title') }]} />
        <Overline>{t('overline')}</Overline>
        <h1 className="t-h1">{t('title')}</h1>
        <p className="lead">{t('lead')}</p>
        {draft ? <Note>{c('textDraft')}</Note> : null}
        <Divider theme="editorial" />
        <div className="article prose-body" data-path={path}>
          {sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
            </section>
          ))}
          {children}
        </div>
      </Container>
    </>
  );
}

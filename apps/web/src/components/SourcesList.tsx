import { getTranslations } from 'next-intl/server';
import { localizeDigits, type Locale } from '@persiana/shared-utils';

export interface SourceItem { title: string; author?: string | undefined; year?: number | undefined; url?: string | undefined; tier: number; accessed_at?: string | undefined }

/** Visible source list for verified texts (roadmap: every claim traceable). Server component; links open safely. */
export async function SourcesList({ locale, sources, sectionNumber }: { locale: Locale; sources: SourceItem[]; sectionNumber?: string }) {
  if (sources.length === 0) return null;
  const t = await getTranslations({ locale, namespace: 'Sources' });
  return (
    <section aria-labelledby="sources-h" className="sources">
      <h2 id="sources-h" className="t-h3">
        {sectionNumber ? <span className="ui-secnum" aria-hidden="true">{sectionNumber}</span> : null}
        {t('title')}
      </h2>
      <ol>
        {sources.map((s, i) => (
          <li key={`${i}-${s.title}`} id={`src-${i + 1}`}>
            <span className="src-title">{s.url ? <a href={s.url} rel="noopener noreferrer" target="_blank">{s.title}</a> : s.title}</span>
            {s.author || s.year ? <span className="cap"> — {[s.author, s.year ? localizeDigits(String(s.year), locale) : null].filter(Boolean).join('، ')}</span> : null}
            <span className="cap src-meta"> · {t('tier', { tier: localizeDigits(String(s.tier), locale) })}{s.accessed_at ? ` · ${t('accessed', { date: localizeDigits(s.accessed_at, locale) })}` : ''}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

import { getTranslations } from 'next-intl/server';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { WorkMark } from '@persiana/ui/components/Identity';
import { Link } from '@/i18n/navigation';
import { workName, type Work } from '@/lib/content';

/**
 * Visual invocation for a journal article: the works named in `related_works`
 * as a compact, scrollable timeline of marks, inscription years and names.
 * Code-drawn (WorkMark); no photographs, so no image licence is implied.
 * The works are ordered by UNESCO inscription year (then pilot order).
 */
export async function JournalVisual({ works, locale }: { works: Work[]; locale: Locale }) {
  if (works.length === 0) return null;
  const [t, j] = await Promise.all([
    getTranslations({ locale, namespace: 'Common' }),
    getTranslations({ locale, namespace: 'Journal' }),
  ]);
  const ordered = [...works].sort(
    (a, b) => (a.meta.unesco_year ?? 9999) - (b.meta.unesco_year ?? 9999) || a.order - b.order,
  );
  return (
    <section className="jr-visual" aria-labelledby="jr-visual-h">
      <header className="jr-visual-head">
        <p className="overline">{j('visualOverline')}</p>
        <h2 id="jr-visual-h" className="t-h4">{j('visualTitle')}</h2>
        <p className="cap">{j('visualCaption')}</p>
      </header>
      <ol className="jr-visual-track" role="list">
        {ordered.map((work) => {
          const name = workName(work, locale);
          const year = work.meta.unesco_year ? localizeDigits(String(work.meta.unesco_year), locale) : null;
          return (
            <li key={work.slug}>
              <Link className="jr-visual-item" href={`/works/${work.slug}`}>
                <WorkMark slug={work.slug} size={34} />
                <span className="jr-visual-year">{year ?? '—'}</span>
                <span className="jr-visual-name">{name}</span>
                <span className="jr-visual-tags">
                  <span>{t(work.meta.category)}</span>
                  {work.meta.serial ? <span>{t('serial')}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

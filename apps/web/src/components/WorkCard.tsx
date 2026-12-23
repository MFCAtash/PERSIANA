import { getTranslations } from 'next-intl/server';
import type { Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { heroImage, imageAlt, workName, type Work } from '@/lib/content';
import { provinceLine } from '@/lib/taxonomy';
import { FavoriteButton } from './favorites';
import { ResponsiveImage } from './ResponsiveImage';

/**
 * «جلد خالص» — the pure cover card: the arched image carries the work on its own,
 * followed by a small ornament, the title and the province. Category and draft
 * badges are deliberately not shown here (draft state stays in the content data).
 */
export async function WorkCard({ work, locale }: { work: Work; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'Common' });
  const hero = heroImage(work);
  const name = workName(work, locale);
  return (
    <article className="card card--pure">
      <Link href={`/works/${work.slug}`} lang={locale}>
        <div className="card-img">
          {hero ? (
            <ResponsiveImage work={work} image={hero} alt={imageAlt(hero, work, locale)} sizes="(min-width: 1024px) 33vw, 100vw" />
          ) : null}
        </div>
        <div className="card-txt">
          <span className="card-orn" aria-hidden="true"><i /></span>
          <h3>{name}</h3>
          <p className="meta">{provinceLine(work.meta.province, locale)}</p>
        </div>
      </Link>
      <div className="card-foot">
        <span className="cap">{work.meta.serial ? t('serial') : t('single')}</span>
        <FavoriteButton kind="work" slug={work.slug} name={name} />
      </div>
    </article>
  );
}

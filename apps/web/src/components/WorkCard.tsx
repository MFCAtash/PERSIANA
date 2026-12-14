import { getTranslations } from 'next-intl/server';
import type { Locale } from '@persiana/shared-utils';
import { ArchFrame, Badge } from '@persiana/ui/components/primitives';
import { WorkMark } from '@persiana/ui/components/Identity';
import { Link } from '@/i18n/navigation';
import { heroImage, imageAlt, workName, type Work } from '@/lib/content';
import { provinceLine } from '@/lib/taxonomy';
import { FavoriteButton } from './favorites';
import { ResponsiveImage } from './ResponsiveImage';

export async function WorkCard({ work, locale }: { work: Work; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'Common' });
  const hero = heroImage(work);
  const name = workName(work, locale);
  return (
    <article className="card">
      <Link href={`/works/${work.slug}`} lang={locale}>
        <div className="card-img">
          {hero ? (
            <ArchFrame>
              <ResponsiveImage work={work} image={hero} alt={imageAlt(hero, work, locale)} sizes="(min-width: 1024px) 33vw, 100vw" />
            </ArchFrame>
          ) : null}
          <Badge>{t(work.meta.category)}</Badge>
        </div>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <WorkMark slug={work.slug} size={28} />
          <span>{name}</span>
        </h3>
        <p className="meta">{provinceLine(work.meta.province, locale)}</p>
      </Link>
      <div className="card-foot">
        <span className="cap">{work.meta.serial ? t('serial') : t('single')}</span>
        {work.meta.status !== 'published' ? <Badge tone="warning">{t('draft')}</Badge> : null}
        <FavoriteButton kind="work" slug={work.slug} name={name} />
      </div>
    </article>
  );
}

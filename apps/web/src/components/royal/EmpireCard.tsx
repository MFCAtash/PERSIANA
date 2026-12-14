import type { Locale } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { coverOf, empireName, empireSpan, empireSummary, empireType, monogramOf, type Empire } from '@/lib/royal';
import { RoyalMedia } from './RoyalMedia';

/** One government/empire in the archive: emblem/cover, span, founder and capitals. */
export function EmpireCard({ empire, locale, draftLabel }: { empire: Empire; locale: Locale; draftLabel: string }) {
  const name = empireName(empire, locale);
  return (
    <article className="royal-card royal-card--empire">
      <Link className="royal-card-link" href={`/empires/${empire.slug}`} lang={locale}>
        <RoyalMedia
          image={coverOf(empire.meta)}
          name={name}
          monogram={monogramOf(empire.meta, name)}
          className="royal-card-media royal-card-media--wide"
          sizes="(min-width: 1280px) 380px, (min-width: 768px) 50vw, 90vw"
          badge={empireType(empire, locale)}
        />
        <div className="royal-card-body">
          <p className="royal-card-kicker">{empireSpan(empire, locale)}</p>
          <h3 className="royal-card-title">{name}</h3>
          <p className="royal-card-subtitle">
            {locale === 'fa' ? 'بنیان‌گذار: ' : 'Founder: '}
            {locale === 'fa' ? empire.meta.founder_fa : empire.meta.founder_en ?? empire.meta.founder_fa}
          </p>
          <p className="royal-card-summary">{empireSummary(empire, locale)}</p>
        </div>
      </Link>
      {empire.meta.status !== 'published' ? (
        <div className="royal-card-foot">
          <Badge tone="warning">{draftLabel}</Badge>
        </div>
      ) : null}
    </article>
  );
}

import type { Locale } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { coverOf, kingDynasty, kingName, kingReign, kingSummary, kingTitle, monogramOf, type King } from '@/lib/royal';
import { RoyalMedia } from './RoyalMedia';

/**
 * One king in the archive grid — «قاب طاقی»: the portrait sits in an arched frame
 * (the same arch signature as the work covers) with the dynasty badge kept on the
 * image, and a centred plate underneath carries name, years between two hairline
 * rules, title and a short summary. No kicker or reign bar above the name.
 */
export function KingCard({ king, locale, draftLabel }: { king: King; locale: Locale; draftLabel: string }) {
  const name = kingName(king, locale);
  const monogram = monogramOf(king.meta, name);
  const title = kingTitle(king, locale);
  return (
    <article className="royal-card royal-card--king">
      <Link className="royal-card-link" href={`/kings/${king.slug}`} lang={locale}>
        <RoyalMedia
          image={coverOf(king.meta)}
          name={name}
          monogram={monogram}
          className="royal-card-media royal-card-arch"
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 80vw"
          badge={kingDynasty(king, locale)}
        />
        <div className="royal-card-plate">
          <h3 className="royal-card-title">{name}</h3>
          <p className="royal-card-years">{kingReign(king, locale)}</p>
          {title ? <p className="royal-card-subtitle">{title}</p> : null}
          <p className="royal-card-summary">{kingSummary(king, locale)}</p>
        </div>
      </Link>
      {king.meta.status !== 'published' ? (
        <div className="royal-card-foot">
          <Badge tone="warning">{draftLabel}</Badge>
        </div>
      ) : null}
    </article>
  );
}

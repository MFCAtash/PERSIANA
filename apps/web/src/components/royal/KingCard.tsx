import type { Locale } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { coverOf, kingDynasty, kingName, kingReign, kingSummary, kingTitle, monogramOf, type King } from '@/lib/royal';
import { RoyalMedia } from './RoyalMedia';

/** One king in the archive grid: portrait, dynasty, reign and a one-line summary. */
export function KingCard({ king, locale, draftLabel }: { king: King; locale: Locale; draftLabel: string }) {
  const name = kingName(king, locale);
  return (
    <article className="royal-card">
      <Link className="royal-card-link" href={`/kings/${king.slug}`} lang={locale}>
        <RoyalMedia
          image={coverOf(king.meta)}
          name={name}
          monogram={monogramOf(king.meta, name)}
          className="royal-card-media"
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 80vw"
          badge={kingDynasty(king, locale)}
        />
        <div className="royal-card-body">
          <p className="royal-card-kicker">{kingReign(king, locale)}</p>
          <h3 className="royal-card-title">{name}</h3>
          {king.meta.title_fa ? <p className="royal-card-subtitle">{kingTitle(king, locale)}</p> : null}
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

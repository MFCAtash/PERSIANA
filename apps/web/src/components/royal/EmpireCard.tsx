import type { Locale } from '@persiana/shared-utils';
import { Badge } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import {
  coverOf,
  empireName,
  empireRulers,
  empireSpan,
  empireSummary,
  empireType,
  getKings,
  monogramOf,
  type Empire,
} from '@/lib/royal';
import { RoyalPicture } from './RoyalPicture';

/**
 * One government/empire in the archive — «سه‌گانهٔ فرمانروا»: the cover shows the
 * featured ruler's portrait (or the shared Achaemenid triptych of Cyrus, Darius
 * and Xerxes), with the empire name and ruler name(s) over the cover, the type
 * badge kept on the image, and span, founder and summary in the body below.
 */
export function EmpireCard({ empire, locale, draftLabel }: { empire: Empire; locale: Locale; draftLabel: string }) {
  const name = empireName(empire, locale);
  const rulers = empireRulers(empire, getKings(), locale);
  const primary = rulers[0];
  const rulerNames = rulers.map((ruler) => ruler.name).join(locale === 'fa' ? ' · ' : ' · ');
  const empireCover = coverOf(empire.meta);
  const singleImage = primary?.image?.src ? primary.image : empireCover;
  const singleAlt = primary?.image?.src ? primary.name : name;
  const singleMono = primary?.monogram ?? monogramOf(empire.meta, name);
  const sizes = '(min-width: 1280px) 380px, (min-width: 768px) 50vw, 90vw';
  return (
    <article className="royal-card royal-card--empire" data-cover={rulers.length > 1 ? 'triple' : primary ? 'ruler' : 'empire'}>
      <Link className="royal-card-link" href={`/empires/${empire.slug}`} lang={locale}>
        <div className="royal-card-cover">
          {rulers.length > 1 ? (
            <div className="royal-card-tri">
              {rulers.map((ruler) => (
                <span key={ruler.slug} className="royal-card-tri-cell">
                  {ruler.image?.src ? (
                    <RoyalPicture image={ruler.image} alt={ruler.name} sizes="(min-width: 1280px) 130px, 33vw" />
                  ) : (
                    <span className="royal-card-cover-mono" aria-hidden="true">{ruler.monogram}</span>
                  )}
                </span>
              ))}
            </div>
          ) : singleImage?.src ? (
            <RoyalPicture image={singleImage} alt={singleAlt} sizes={sizes} />
          ) : (
            <span className="royal-card-cover-mono" aria-hidden="true">{singleMono}</span>
          )}
          <span className="royal-card-type">{empireType(empire, locale)}</span>
          <div className="royal-card-cap">
            <h3 className="royal-card-title">{name}</h3>
            {rulerNames ? <p className="royal-card-rulers">{rulerNames}</p> : null}
          </div>
        </div>
        <div className="royal-card-body">
          <p className="royal-card-kicker">{empireSpan(empire, locale)}</p>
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

import { Link } from '@/i18n/navigation';

export interface RoyalRailItem {
  id: string;
  href: string;
  label: string;
  title: string;
  meta?: string;
}

/** Compact, horizontally scrollable chronology used at the top of both archives. */
export function RoyalRail({ items, label }: { items: RoyalRailItem[]; label: string }) {
  return (
    <div className="royal-rail-wrap" role="region" aria-label={label} tabIndex={0}>
      <ol className="royal-rail">
        {items.map((item) => (
          <li key={item.id} className="royal-rail-item">
            <Link href={item.href} className="royal-rail-link">
              <span className="royal-rail-year">{item.label}</span>
              <span className="royal-rail-title">{item.title}</span>
              {item.meta ? <span className="royal-rail-meta">{item.meta}</span> : null}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

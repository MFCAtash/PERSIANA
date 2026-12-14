'use client';
import { CaravanseraiCarousel, type CaravanItem } from '@persiana/ui/components/CaravanseraiCarousel';
import { Link } from '@/i18n/navigation';

/**
 * Client boundary for the caravan carousel. next-intl's <Link> is a client
 * component reference, so it must never be passed as a prop from a Server
 * Component — it is imported here instead. Only serialisable data crosses
 * the boundary from the page.
 */
export function CaravanRoutes({
  items,
  label,
  prevLabel,
  nextLabel,
  locale,
}: {
  items: CaravanItem[];
  label: string;
  prevLabel: string;
  nextLabel: string;
  locale: 'fa' | 'en';
}) {
  return (
    <CaravanseraiCarousel
      items={items}
      label={label}
      prevLabel={prevLabel}
      nextLabel={nextLabel}
      locale={locale}
      linkAs={Link}
    />
  );
}

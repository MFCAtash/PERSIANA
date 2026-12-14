/**
 * Pure grouping for the dynasty chart (/dynasties): the archive's kings, bucketed
 * by the dynasty recorded for them and ordered by the same `order` field the rest
 * of the royal sections use. No React and no filesystem, so it is unit-tested
 * (tests/royal-lineage.test.ts). It only reads fields that already exist in the
 * archive — it never adds relations (no kinship is claimed).
 */
import type { Locale } from '@persiana/shared-utils';
import type { Empire, King } from './types';

export interface LineageKing {
  slug: string;
  name: string;
  href: string;
  reign: string;
}

export interface LineageLane {
  /** the government the lane is filed under; also the heading's link target */
  slug: string;
  /** dynasty label in the active locale */
  dynasty: string;
  /** full government name, used as the heading link's title */
  title: string;
  href: string;
  /** "type · span" caption */
  meta: string;
  kings: LineageKing[];
}

/** One lane per government that has at least one king, in the archive's government order. */
export function buildLineage(kings: King[], empires: Empire[], locale: Locale): LineageLane[] {
  const fa = locale === 'fa';
  const members = new Map<string, King[]>();
  for (const king of kings) {
    const list = members.get(king.meta.empire);
    if (list) list.push(king);
    else members.set(king.meta.empire, [king]);
  }
  return empires.flatMap((empire) => {
    const list = (members.get(empire.slug) ?? []).slice().sort((a, b) => a.meta.order - b.meta.order);
    const first = list[0];
    if (!first) return [];
    return [
      {
        slug: empire.slug,
        dynasty: fa ? first.meta.dynasty_fa : first.meta.dynasty_en,
        title: fa ? empire.meta.name_fa : empire.meta.name_en,
        href: `/empires/${empire.slug}`,
        meta: `${fa ? empire.meta.type_fa : empire.meta.type_en} · ${fa ? empire.meta.span_fa : empire.meta.span_en}`,
        kings: list.map((king) => ({
          slug: king.slug,
          name: fa ? king.meta.name_fa : king.meta.name_en,
          href: `/kings/${king.slug}`,
          reign: fa ? king.meta.reign_fa : king.meta.reign_en,
        })),
      },
    ];
  });
}

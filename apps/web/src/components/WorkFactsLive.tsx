'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Badge, FactsBox, buttonClass } from '@persiana/ui/components/primitives';
import type { HeritageDetail } from '@persiana/api-client';
import type { Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { liveFactLines, type FactLine, type LiveFactLabels } from '@/lib/work-facts';

/** Server-resolved `Work` labels, passed as props so the `Work` namespace never ships to the client. */
export interface WorkFactsLabels extends LiveFactLabels {
  keyFacts: string;
  liveRecord: string;
  offline: string;
  onMap: string;
}

/**
 * API-enabled key facts for a work page (only rendered when NEXT_PUBLIC_USE_API=true).
 *
 * The static facts are server-rendered first and stay in place while the lazy data-source chunk
 * loads. A canonical record replaces them; a missing/unreachable record leaves them untouched and
 * announces the offline state. The 4xx answer for an unpublished work is therefore never used to
 * blank the page: the static content remains the reader's source of truth.
 */
export function WorkFactsLive({
  slug,
  locale,
  staticFacts,
  labels,
  categoryLabels,
}: {
  slug: string;
  locale: Locale;
  staticFacts: FactLine[];
  labels: WorkFactsLabels;
  categoryLabels: Record<string, string>;
}) {
  const c = useTranslations('Common');
  const [detail, setDetail] = useState<HeritageDetail | null>(null);
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const { createDataSource } = await import('@/lib/data/source');
        const record = await createDataSource().heritage(slug, locale);
        if (!alive) return;
        if (!record) setDegraded(true);
        else setDetail(record);
      } catch {
        if (alive) setDegraded(true);
      }
    })();
    return () => { alive = false; };
  }, [slug, locale]);

  const lines = detail
    ? liveFactLines(detail, locale, labels, categoryLabels[detail.category] ?? detail.category)
    : staticFacts;
  const facts = lines.map((f) => ({
    label: f.label,
    value: f.warning ? <Badge tone="warning">{c('unverified')}</Badge> : f.value,
  }));

  return (
    <>
      <FactsBox
        title={labels.keyFacts}
        facts={facts}
        footer={<Link className={buttonClass({ variant: 'secondary', size: 'sm' })} href="/explore">{labels.onMap}</Link>}
      />
      {degraded || detail ? (
        <p className="cap" role="status" aria-live="polite" style={{ marginBlockStart: 'var(--space-2)' }}>
          {degraded ? labels.offline : labels.liveRecord}
        </p>
      ) : null}
    </>
  );
}

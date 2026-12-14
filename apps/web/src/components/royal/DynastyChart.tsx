import { Link } from '@/i18n/navigation';
import type { LineageLane } from '@/lib/royal/lineage';

export interface DynastyLabels {
  listLabel: string;
  note: string;
  empty: string;
}

/**
 * «تبارنامه» — the kings grouped under the dynasty recorded for them, in archive
 * order. A plain server component: no state, so it adds nothing to the client
 * bundle. The heading of each lane links to its government; each node to its king.
 */
export function DynastyChart({ lanes, labels }: { lanes: LineageLane[]; labels: DynastyLabels }) {
  if (lanes.length === 0) return <p className="royal-empty">{labels.empty}</p>;
  return (
    <div className="dynasty">
      <ol className="dynasty-board" aria-label={labels.listLabel}>
        {lanes.map((lane) => (
          <li key={lane.slug} className="dynasty-lane">
            <Link className="dynasty-head" href={lane.href} title={lane.title}>
              <span className="dynasty-dynasty">{lane.dynasty}</span>
              <span className="dynasty-meta">{lane.meta}</span>
            </Link>
            <ol className="dynasty-nodes">
              {lane.kings.map((king) => (
                <li key={king.slug} className="dynasty-item">
                  <Link className="dynasty-node" href={king.href}>
                    <span className="dynasty-name">{king.name}</span>
                    <span className="dynasty-reign">{king.reign}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className="dynasty-note">{labels.note}</p>
    </div>
  );
}

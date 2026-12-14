'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Chip } from '@persiana/ui/components/primitives';
import { Link } from '@/i18n/navigation';
import { compareRows, type CompareData, type CompareKind, type CompareItem } from '@/lib/royal/compare';
import { RoyalMedia } from './RoyalMedia';

export interface CompareLabels {
  kindLabel: string;
  kindKings: string;
  kindEmpires: string;
  selectA: string;
  selectB: string;
  swap: string;
  factsTitle: string;
  factLabel: string;
  openPage: string;
  copyLink: string;
  copied: string;
  copyFailed: string;
  empty: string;
}

interface Selection {
  kind: CompareKind;
  a: string;
  b: string;
}

const EMPTY = '—';
const KIND_ORDER: readonly CompareKind[] = ['kings', 'empires'];

/** Keeps the URL's slug when it names a real item, otherwise falls back to a default position. */
function pick(data: CompareData, kind: CompareKind, id: string | null, fallback: number): string {
  const list = data[kind];
  return id && list.some((i) => i.id === id) ? id : list[fallback]?.id ?? '';
}

/**
 * «مقایسه» — pick two kings, or two governments, and read their recorded facts
 * side by side. Every item and its facts are prepared on the server; this client
 * component only chooses which two to show, so the page stays a static export.
 * The selection is mirrored into `?kind=&a=&b=` with the History API, so any
 * comparison can be shared as a link (and a share-link is read back on load).
 */
export function RoyalCompare({ data, labels }: { data: CompareData; labels: CompareLabels }) {
  const t = useTranslations('Compare');
  // Default selection first (server-rendered, no useSearchParams CSR bailout — the Suspense
  // fallback swap was worth 0.165 CLS in Lighthouse); the shared-link selection is read from
  // the URL once after mount and swapped in place (media boxes keep a fixed aspect ratio).
  const [sel, setSel] = useState<Selection>(() => ({
    kind: 'kings',
    a: pick(data, 'kings', null, 0),
    b: pick(data, 'kings', null, 1),
  }));
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const kind: CompareKind = search.get('kind') === 'empires' ? 'empires' : 'kings';
    // One-time mount sync from the shared link; runs once ([] deps), so no cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSel({ kind, a: pick(data, kind, search.get('a'), 0), b: pick(data, kind, search.get('b'), 1) });
    // Mount-only: read the shared link once. `data` is a stable server prop; adding it to the deps
    // would re-run the effect on every render and cascade setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');

  const items = data[sel.kind];
  const a = items.find((i) => i.id === sel.a);
  const b = items.find((i) => i.id === sel.b);
  const rows = useMemo(() => compareRows(a, b), [a, b]);
  const differ = rows.filter((r) => r.differ).length;

  /** Change the selection and mirror it into the address bar (no navigation). */
  const apply = (next: Partial<Selection>) => {
    const merged: Selection = { ...sel, ...next };
    if (next.kind && next.kind !== sel.kind) {
      merged.a = data[next.kind][0]?.id ?? '';
      merged.b = data[next.kind][1]?.id ?? '';
    }
    setSel(merged);
    const params = new URLSearchParams({ kind: merged.kind, a: merged.a, b: merged.b });
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('ok');
      window.setTimeout(() => setCopied('idle'), 2000);
    } catch {
      setCopied('fail');
      window.setTimeout(() => setCopied('idle'), 3000);
    }
  };

  const card = (item: CompareItem | undefined, side: 'A' | 'B') => (
    <div className="rcmp-card">
      {item ? (
        <>
          <Link className="rcmp-card-media" href={item.href}>
            <RoyalMedia image={item.image} name={item.name} monogram={item.monogram} sizes="(min-width: 720px) 300px, 80vw" />
          </Link>
          <div className="rcmp-card-body">
            <Link className="rcmp-card-name" href={item.href}>
              {item.name}
            </Link>
            <p className="rcmp-card-sub">{item.subtitle}</p>
            <p className="rcmp-card-summary">{item.summary}</p>
            <Link className="rcmp-card-open" href={item.href}>
              {labels.openPage}
            </Link>
          </div>
        </>
      ) : (
        <p className="royal-empty">{labels.empty}</p>
      )}
      <span className="rcmp-card-side" aria-hidden="true">
        {side}
      </span>
    </div>
  );

  return (
    <div className="rcmp">
      <div className="rcmp-controls">
        <div className="rcmp-kinds" role="group" aria-label={labels.kindLabel}>
          {KIND_ORDER.map((k) => (
            <Chip key={k} pressed={sel.kind === k} onClick={() => apply({ kind: k })}>
              {k === 'kings' ? labels.kindKings : labels.kindEmpires}
            </Chip>
          ))}
        </div>
        <label className="rcmp-field">
          <span className="rcmp-field-label">{labels.selectA}</span>
          <select value={sel.a} onChange={(e) => apply({ a: e.target.value })}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} — {i.subtitle}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="rcmp-swap" onClick={() => apply({ a: sel.b, b: sel.a })} aria-label={labels.swap}>
          ⇄
        </button>
        <label className="rcmp-field">
          <span className="rcmp-field-label">{labels.selectB}</span>
          <select value={sel.b} onChange={(e) => apply({ b: e.target.value })}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} — {i.subtitle}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="rcmp-copy" onClick={copyLink}>
          {copied === 'ok' ? labels.copied : labels.copyLink}
        </button>
      </div>
      <p className="rcmp-status" aria-live="polite">
        {copied === 'fail' ? labels.copyFailed : ''}
      </p>

      <div className="rcmp-cards">
        {card(a, 'A')}
        {card(b, 'B')}
      </div>

      <table className="rcmp-table">
        <caption>{labels.factsTitle}</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="rcmp-sr">{labels.factLabel}</span>
            </th>
            <th scope="col">{a?.name}</th>
            <th scope="col">{b?.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className={row.differ ? 'rcmp-row--differ' : undefined}>
              <th scope="row">{row.key}</th>
              <td>{row.a || EMPTY}</td>
              <td>{row.b || EMPTY}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rcmp-note">{t('differNote', { count: differ })}</p>
    </div>
  );
}

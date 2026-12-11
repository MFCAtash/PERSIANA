import type { ReactNode } from 'react';
import { cn } from '@persiana/shared-utils';

export type DataTableSortDirection = 'asc' | 'desc' | 'none';

export interface DataTableColumn<T> {
  /** Stable key; reads `row[key]` unless `render` is given. */
  key: string;
  /** Column heading. */
  header: ReactNode;
  /** Custom cell renderer. */
  render?: (row: T, rowIndex: number) => ReactNode;
  /** Right-align + tabular numerals + LTR direction; caller localises digits. */
  numeric?: boolean;
  /** Sortable column: renders a header button + `aria-sort`. */
  sortable?: boolean;
  /** Header cell class. */
  headerClassName?: string;
  /** Cell class. */
  className?: string;
  /** `id` for the column header (for `aria-labelledby`). */
  id?: string;
}

export interface DataTableProps<T> {
  /** Required caption; gives the table an accessible name. */
  caption: ReactNode;
  /** Visually hide the caption (it still names the table for SR). */
  hideCaption?: boolean;
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Row key; defaults to `row.id` / `row.slug` / index. */
  rowKey?: (row: T, index: number) => string;
  /** Currently sorted column `key` + direction. */
  sortKey?: string;
  sortDirection?: DataTableSortDirection;
  /** Called when a sortable header is activated; consumer reorders `rows`. */
  onSortChange?: (key: string, direction: DataTableSortDirection) => void;
  /** Rendered in a full-width `<tbody>` row when `rows` is empty. */
  emptyLabel?: ReactNode;
  /** Extra class for `<table>`. */
  className?: string;
  /** `striped`, `bordered`, `compact`, `sticky-header`. */
  variant?: { striped?: boolean; bordered?: boolean; compact?: boolean; stickyHeader?: boolean };
}

function keyOf<T>(row: T, i: number): string {
  if (row && typeof row === 'object') {
    const r = row as Record<string, unknown>;
    if (typeof r.id === 'string' || typeof r.id === 'number') return String(r.id);
    if (typeof r.slug === 'string') return r.slug;
    if (typeof r.key === 'string') return r.key;
  }
  return String(i);
}

function cellOf<T>(row: T, key: string): ReactNode {
  if (row && typeof row === 'object' && key in (row as Record<string, unknown>)) {
    const v = (row as Record<string, unknown>)[key];
    if (v === null || v === undefined) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  }
  return null;
}

/**
 * DataTable — accessible data table with required `<caption>`, `<th scope="col">`,
 * `<tbody>`, optional sortable headers (`aria-sort` + `<button>` inside the
 * header cell), numeric column alignment, empty state, print-friendly rules.
 * Pure markup; consumer owns sorting/filtering/pagination (see `Pagination`).
 */
export function DataTable<T>({ caption, hideCaption, columns, rows, rowKey, sortKey, sortDirection = 'none', onSortChange, emptyLabel, className, variant }: DataTableProps<T>) {
  const sorted = sortKey ? sortDirection : 'none';
  const nextDirection = (col: string): DataTableSortDirection => {
    if (sortKey !== col || sorted === 'none') return 'asc';
    if (sorted === 'asc') return 'desc';
    return 'none';
  };
  return (
    <div className={cn('table-scroll', 'ui-table-scroll', variant?.stickyHeader && 'ui-table-sticky', className)}>
      <table className={cn('ui-table', variant?.striped && 'ui-table--striped', variant?.bordered && 'ui-table--bordered', variant?.compact && 'ui-table--compact')}>
        <caption className={cn('ui-table-caption', hideCaption && 'ui-vh')}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key && sorted !== 'none';
              const ariaSort = !col.sortable ? undefined : isSorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none';
              return (
                <th key={col.key} scope="col" id={col.id} aria-sort={ariaSort} className={cn(col.numeric && 'ui-num', col.headerClassName)}>
                  {col.sortable ? (
                    <button type="button" className="ui-table-sort" onClick={() => onSortChange?.(col.key, nextDirection(col.key))}>
                      <span>{col.header}</span>
                      <span className="ui-table-sort-ind" aria-hidden="true">{isSorted ? (sorted === 'asc' ? '↑' : '↓') : '↕'}</span>
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="ui-table-empty">{emptyLabel ?? '—'}</td>
            </tr>
          ) : (
            rows.map((row, ri) => (
              <tr key={rowKey ? rowKey(row, ri) : keyOf(row, ri)}>
                {columns.map((col) => (
                  <td key={col.key} className={cn(col.numeric && 'ui-num', col.className)}>
                    {col.render ? col.render(row, ri) : cellOf(row, col.key)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

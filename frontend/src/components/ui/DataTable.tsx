import { flexRender, type Header } from '@tanstack/react-table';

// One look for every data table (Players, Teams): a bordered frame on the surface token, a quiet
// header, hairline rows that lift on hover, and a footer line. Rows and headers use these
// so a change here changes both pages.
export const TABLE_FRAME = 'overflow-x-auto rounded-lg border border-line bg-surface';
export const TABLE_HEAD = 'border-b border-line bg-surface-raised/60';
export const TABLE_ROW = 'border-b border-line transition-colors hov:bg-surface-raised/60';
export const TABLE_CELL = 'px-3 py-2';
export const TABLE_FOOT = 'border-t border-line px-4 py-2 text-xs text-slate-400';
/** Row that opens something: keyboard focus shows the same outline as every other control. */
/** A bare table inside a card or panel: same hairline frame, no fill. */
export const TABLE_BARE = 'overflow-x-auto rounded-lg border border-line';
export const ROW_FOCUS = 'focus:outline-none foc:bg-surface-raised foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring';

const HEAD_TEXT = 'text-xs font-medium text-slate-400';

function SortGlyph({ dir }: { dir: 'asc' | 'desc' | false }) {
  return (
    <svg viewBox="0 0 10 10" className={`h-2.5 w-2.5 shrink-0 ${dir ? 'opacity-100' : 'opacity-0'}`} fill="currentColor" aria-hidden="true">
      {dir === 'asc' ? <path d="M5 2l4 6H1z" /> : <path d="M5 8L1 2h8z" />}
    </svg>
  );
}

/**
 * Column header. Sortable columns are real buttons (keyboard and screen-reader reachable) and
 * report aria-sort; the arrow's space is always reserved so sorting never shifts the column.
 * Numeric columns right-align so the header sits over its figures.
 */
export function HeaderCell<T>({ header, align = 'left' }: { header: Header<T, unknown>; align?: 'left' | 'right' }) {
  const canSort = header.column.getCanSort();
  const sorted = header.column.getIsSorted();
  const label = flexRender(header.column.columnDef.header, header.getContext());
  const justify = align === 'right' ? 'justify-end' : 'justify-start';

  if (!canSort) {
    return <th scope="col" className={`px-3 py-2 ${HEAD_TEXT} ${align === 'right' ? 'text-right' : 'text-left'}`}>{label}</th>;
  }
  return (
    <th scope="col" aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'} className="p-0">
      <button
        type="button"
        onClick={header.column.getToggleSortingHandler()}
        className={`flex w-full items-center gap-1 px-3 py-2 ${HEAD_TEXT} ${justify} select-none transition-colors hov:text-white focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring ${sorted ? 'text-white' : ''}`}
      >
        {label}
        <SortGlyph dir={sorted} />
      </button>
    </th>
  );
}

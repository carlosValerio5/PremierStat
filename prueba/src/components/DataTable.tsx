import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'

export interface Column<T> {
  id: string
  header: ReactNode
  /** Full name for abbreviated headers, read by screen readers and shown on hover */
  title?: string
  align?: 'left' | 'right' | 'center'
  cell: (row: T, index: number) => ReactNode
  /** Enables sorting on this column; rows without a value (null) always sort last */
  sortValue?: (row: T) => number | string | null
  /** Sort descending first (most stats read best high-to-low) */
  descFirst?: boolean
  className?: string
  /** Hide below this breakpoint to keep small screens readable */
  hideBelow?: 'sm' | 'md' | 'lg'
}

export interface SortState {
  id: string
  desc: boolean
}

interface DataTableProps<T> {
  rows: readonly T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  caption: string
  sort?: SortState
  defaultSort?: SortState
  onSortChange?: (sort: SortState) => void
  /** 1-based page; pagination is off unless pageSize is set */
  page?: number
  pageSize?: number
  onPageChange?: (page: number) => void
  rowClassName?: (row: T) => string
  /** Animate rows inking in on first render */
  animate?: boolean
}

const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' } as const
const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' } as const

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  caption,
  sort: controlledSort,
  defaultSort,
  onSortChange,
  page = 1,
  pageSize,
  onPageChange,
  rowClassName,
  animate,
}: DataTableProps<T>) {
  const [localSort, setLocalSort] = useState<SortState | undefined>(defaultSort)
  const sort = controlledSort ?? localSort

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.id === sort?.id)
    if (!sort || !column?.sortValue) return rows
    const get = column.sortValue
    return [...rows].sort((a, b) => {
      const va = get(a)
      const vb = get(b)
      if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1
      const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb))
      return sort.desc ? -cmp : cmp
    })
  }, [rows, columns, sort])

  const pageCount = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1
  const currentPage = Math.min(Math.max(1, page), pageCount)
  const visible = pageSize ? sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize) : sorted

  const toggleSort = (column: Column<T>) => {
    const next: SortState =
      sort?.id === column.id ? { id: column.id, desc: !sort.desc } : { id: column.id, desc: column.descFirst ?? true }
    if (!controlledSort) setLocalSort(next)
    onSortChange?.(next)
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="agate w-full border-collapse text-[0.9375rem]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-y-2 border-rule">
              {columns.map((column) => {
                const active = sort?.id === column.id
                const align = ALIGN[column.align ?? 'left']
                return (
                  <th
                    key={column.id}
                    scope="col"
                    title={column.title}
                    aria-sort={active ? (sort?.desc ? 'descending' : 'ascending') : undefined}
                    className={`px-2 py-2 text-xs font-bold whitespace-nowrap uppercase tracking-[0.06em] first:pl-0 last:pr-0 ${align} ${
                      column.hideBelow ? HIDE[column.hideBelow] : ''
                    }`}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column)}
                        className={`inline-flex items-center gap-0.5 uppercase hover:text-red ${active ? 'text-red' : ''}`}
                      >
                        {column.header}
                        {column.title && <span className="sr-only"> ({column.title})</span>}
                        {active &&
                          (sort?.desc ? (
                            <ArrowDown aria-hidden className="size-3.5" />
                          ) : (
                            <ArrowUp aria-hidden className="size-3.5" />
                          ))}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr
                key={rowKey(row)}
                className={`border-b border-hair hover:bg-paper-2 ${animate ? 'animate-rise' : ''} ${rowClassName?.(row) ?? ''}`}
                style={animate ? ({ '--i': Math.min(index, 20) } as React.CSSProperties) : undefined}
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={`px-2 py-1.5 whitespace-nowrap first:pl-0 last:pr-0 ${ALIGN[column.align ?? 'left']} ${
                      column.hideBelow ? HIDE[column.hideBelow] : ''
                    } ${column.className ?? ''}`}
                  >
                    {column.cell(row, (currentPage - 1) * (pageSize ?? 0) + index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageSize && pageCount > 1 && (
        <nav aria-label="Table pages" className="agate mt-4 flex items-center justify-between gap-4 text-sm">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange?.(currentPage - 1)}
            className="border-2 border-ink px-3 py-1 font-semibold uppercase tracking-[0.06em] hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-35"
          >
            Previous
          </button>
          <span className="text-ink-2">
            Page {currentPage} of {pageCount} · {sorted.length} rows
          </span>
          <button
            type="button"
            disabled={currentPage === pageCount}
            onClick={() => onPageChange?.(currentPage + 1)}
            className="border-2 border-ink px-3 py-1 font-semibold uppercase tracking-[0.06em] hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-35"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  )
}

import { ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import { IconButton } from './Button'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  /** Rend la colonne triable. Les valeurs nulles sont toujours en dernier. */
  sortValue?: (row: T) => string | number | null
  align?: 'right'
}

interface DataTableProps<T> {
  label: string
  rows: T[]
  columns: ReadonlyArray<Column<T>>
  rowKey: (row: T) => number
  initialSort?: { key: string; descending: boolean }
  pageSize?: number
  empty: ReactNode
  minWidth?: string
}

/** Tableau triable et paginé, avec en-tête fixe pendant le défilement. */
export function DataTable<T>({
  label,
  rows,
  columns,
  rowKey,
  initialSort,
  pageSize = 15,
  empty,
  minWidth = 'min-w-[44rem]',
}: DataTableProps<T>) {
  const [sort, setSort] = useState(initialSort ?? null)
  const [page, setPage] = useState(0)

  const triees = useMemo(() => {
    const valeur = columns.find((column) => column.key === sort?.key)?.sortValue
    if (!sort || !valeur) return rows
    const sens = sort.descending ? -1 : 1
    return rows.toSorted((a, b) => {
      const va = valeur(a)
      const vb = valeur(b)
      if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1
      return typeof va === 'number' && typeof vb === 'number'
        ? (va - vb) * sens
        : String(va).localeCompare(String(vb), 'fr', { numeric: true }) * sens
    })
  }, [rows, columns, sort])

  if (rows.length === 0) return empty

  const pages = Math.ceil(triees.length / pageSize)
  // Un filtre peut réduire la liste : la page courante reste dans les bornes.
  const courante = Math.min(page, pages - 1)
  const debut = courante * pageSize
  const visibles = triees.slice(debut, debut + pageSize)

  return (
    <div>
      {/* Focalisable : le tableau doit pouvoir défiler au clavier. */}
      <section
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={label}
        className="relative max-h-[70dvh] overflow-auto overscroll-x-contain [scrollbar-width:thin] rounded-xl border border-line"
      >
        <table className={`w-full ${minWidth} border-separate border-spacing-0 text-left text-sm`}>
          <thead>
            <tr>
              {columns.map((column) => {
                const active = sort?.key === column.key
                const Icone = active ? ArrowUp : ChevronsUpDown
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined}
                    className={`sticky top-0 z-10 whitespace-nowrap border-b border-line bg-surface px-2 py-2 text-xs sm:px-3 font-semibold text-slate-700 ${
                      column.align === 'right' ? 'text-right' : ''
                    }`}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSort({
                            key: column.key,
                            descending: active ? !sort.descending : false,
                          })
                          setPage(0)
                        }}
                        className="inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-lg transition-colors hover:text-brand-700"
                      >
                        {column.header}
                        <Icone
                          aria-hidden="true"
                          className={`size-4 transition-transform duration-200 ${
                            active ? 'text-brand-700' : 'text-slate-500'
                          } ${active && sort.descending ? 'rotate-180' : ''}`}
                        />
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
            {visibles.map((row) => (
              <tr key={rowKey(row)} className="group transition-colors hover:bg-surface-sunken">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`border-b border-line px-2 py-3 sm:px-3 text-slate-700 group-last:border-b-0 ${
                      column.align === 'right' ? 'text-right tabular-nums' : ''
                    }`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {pages > 1 ? (
        <nav
          aria-label={`Pagination : ${label}`}
          className="mt-3 flex items-center justify-between gap-3 text-sm text-slate-600"
        >
          <p role="status">
            {debut + 1}–{debut + visibles.length} sur {triees.length}
          </p>
          <div className="flex items-center gap-1">
            <IconButton
              icon={ChevronLeft}
              label="Page précédente"
              disabled={courante === 0}
              onClick={() => setPage(courante - 1)}
            />
            <span>
              Page {courante + 1} / {pages}
            </span>
            <IconButton
              icon={ChevronRight}
              label="Page suivante"
              disabled={courante >= pages - 1}
              onClick={() => setPage(courante + 1)}
            />
          </div>
        </nav>
      ) : null}
    </div>
  )
}

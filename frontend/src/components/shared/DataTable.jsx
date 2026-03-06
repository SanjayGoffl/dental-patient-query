import { useState } from 'react'
import { Search, ChevronLeft, ChevronRight, Filter } from 'lucide-react'

export default function DataTable({ columns, data, onRowClick, searchable = true, pageSize = 10 }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [sortCol, setSortCol] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  const filtered = data.filter(row =>
    !search || columns.some(col => {
      const val = typeof col.accessor === 'function' ? col.accessor(row) : row[col.accessor]
      return String(val || '').toLowerCase().includes(search.toLowerCase())
    })
  )

  const sorted = sortCol !== null
    ? [...filtered].sort((a, b) => {
        const col = columns[sortCol]
        const aVal = typeof col.accessor === 'function' ? col.accessor(a) : a[col.accessor]
        const bVal = typeof col.accessor === 'function' ? col.accessor(b) : b[col.accessor]
        const cmp = String(aVal || '').localeCompare(String(bVal || ''))
        return sortDir === 'asc' ? cmp : -cmp
      })
    : filtered

  const totalPages = Math.ceil(sorted.length / pageSize)
  const paged = sorted.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <div className="card">
      {searchable && (
        <div className="px-4 py-3 border-b border-border flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }}
              className="input pl-9"
            />
          </div>
          <span className="text-sm text-text-secondary">{filtered.length} results</span>
        </div>
      )}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th
                  key={i}
                  className="cursor-pointer select-none hover:text-text"
                  onClick={() => {
                    if (sortCol === i) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
                    else { setSortCol(i); setSortDir('asc') }
                  }}
                >
                  {col.header}
                  {sortCol === i && <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={columns.length} className="text-center py-8 text-text-muted">No data found</td></tr>
            ) : (
              paged.map((row, ri) => (
                <tr
                  key={ri}
                  className={onRowClick ? 'cursor-pointer' : ''}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((col, ci) => (
                    <td key={ci}>
                      {col.render
                        ? col.render(row)
                        : typeof col.accessor === 'function'
                          ? col.accessor(row)
                          : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-border flex items-center justify-between">
          <span className="text-sm text-text-secondary">
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-1">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

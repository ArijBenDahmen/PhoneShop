import EmptyState from './EmptyState'
import { useMediaQuery } from '../../hooks/useMediaQuery'

export default function DataTable({
  columns,
  rows,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  rowKey = 'id',
  sortKey,
  sortDir,
  onSort,
}) {
  const desktop = useMediaQuery('(min-width: 48rem)')
  if (!rows?.length) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
  }

  if (desktop) {
    return (
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-side text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`px-4 py-3 font-medium ${column.centered ? 'text-center' : 'text-start'}`}>
                  {column.sortable ? (
                    <button type="button" className="font-medium" onClick={() => onSort?.(column.key)}>
                      {column.label}
                      {sortKey === column.key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[rowKey]} className="border-t border-line/70">
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3 text-ink ${column.centered ? 'text-center' : ''}`}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <article key={row[rowKey]} className="rounded-lg border border-line bg-surface p-4 shadow-sm">
          <dl className="space-y-2">
            {columns.map((column) => (
              <div key={column.key} className={column.centered ? 'grid justify-items-center gap-1.5' : 'flex items-start justify-between gap-3'}>
                <dt className="text-xs text-muted">{column.label}</dt>
                <dd className={`min-w-0 text-sm text-ink [overflow-wrap:anywhere] ${column.centered ? 'text-center' : 'text-end'}`}>
                  {column.render ? column.render(row) : row[column.key]}
                </dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  )
}

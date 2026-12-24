import EmptyState from './EmptyState'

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
  if (!rows?.length) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-[28px] border border-white/70 bg-surface/90 shadow-[0_16px_40px_rgba(28,20,16,0.05)] md:block">
        <table className="w-full text-sm">
          <thead className="bg-white/50 text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-4 py-3 text-start font-medium">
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
                  <td key={column.key} className="px-4 py-3 text-ink">
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <article key={row[rowKey]} className="rounded-[24px] border border-white/70 bg-surface p-4 shadow-sm">
            <dl className="space-y-2">
              {columns.map((column) => (
                <div key={column.key} className="flex items-start justify-between gap-3">
                  <dt className="text-xs text-muted">{column.label}</dt>
                  <dd className="text-end text-sm text-ink">
                    {column.render ? column.render(row) : row[column.key]}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </>
  )
}

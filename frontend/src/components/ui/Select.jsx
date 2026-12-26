import { cn } from '../../utils/cn'

export default function Select({ label, error, className, id, children, ...props }) {
  const selectId = id || props.name

  return (
    <label className="block space-y-1.5" htmlFor={selectId}>
      {label ? <span className="text-sm font-medium text-ink">{label}</span> : null}
      <select
        id={selectId}
        className={cn(
          'h-12 w-full rounded-2xl border bg-white/80 shadow-sm px-4 text-sm text-ink outline-none transition-colors',
          error ? 'border-danger focus:border-danger' : 'border-line focus:border-primary',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  )
}

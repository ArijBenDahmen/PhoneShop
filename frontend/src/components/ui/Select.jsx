import { cn } from '../../utils/cn'

export default function Select({ label, error, className, id, children, ...props }) {
  const selectId = id || props.name

  return (
    <label className="block min-w-0 space-y-1.5" htmlFor={selectId}>
      {label ? <span className="block text-sm font-semibold text-ink">{label}</span> : null}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'h-12 w-full min-w-0 truncate rounded-lg border bg-white px-3 text-base text-ink outline-none transition-colors focus:ring-2 sm:text-sm',
          error ? 'border-danger focus:ring-danger/15' : 'border-stone-300 focus:border-primary focus:ring-primary/10',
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

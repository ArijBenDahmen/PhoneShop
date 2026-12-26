import { cn } from '../../utils/cn'

export default function Input({
  label,
  error,
  hint,
  className,
  id,
  endAdornment,
  ref,
  ...props
}) {
  const inputId = id || props.name

  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      {label ? <span className="text-sm font-medium text-ink">{label}</span> : null}
      <span className="relative block">
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'h-12 w-full rounded-2xl border bg-white/80 shadow-sm px-4 text-sm text-ink outline-none transition-colors placeholder:text-muted',
            error ? 'border-danger focus:border-danger' : 'border-line focus:border-primary',
            endAdornment ? 'pe-11' : '',
            className,
          )}
          {...props}
        />
        {endAdornment ? (
          <span className="absolute inset-y-0 end-0 flex items-center pe-2">{endAdornment}</span>
        ) : null}
      </span>
      {error ? <span className="text-xs text-danger">{error}</span> : null}
      {!error && hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  )
}

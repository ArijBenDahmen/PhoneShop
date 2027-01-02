import { useId } from 'react'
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
  const uid = useId()
  const inputId = id || props.name || uid
  const inputMode = props.type !== 'number' ? undefined
    : props.step && Number(props.step) !== 1 ? 'decimal'
    : Number(props.min) >= 0 ? 'numeric' : undefined

  return (
    <label className="block min-w-0 space-y-1.5" htmlFor={inputId}>
      {label ? <span className="block text-sm font-semibold text-ink">{label}{props['aria-required'] && <span aria-hidden="true" className="text-danger"> *</span>}</span> : null}
      <span className="relative block">
        <input
          ref={ref}
          id={inputId}
          inputMode={inputMode}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? uid + '-help' : undefined}
          className={cn(
            'h-12 w-full min-w-0 rounded-lg border bg-white px-3 text-base text-ink outline-none transition-colors placeholder:text-muted shadow-[inset_0_2px_3px_rgb(18_35_94/.06)] focus:ring-4 sm:text-sm',
            error ? 'border-danger focus:ring-danger/15' : 'border-line-strong focus:border-primary focus:ring-primary/15',
            endAdornment ? 'pe-11' : '',
            className,
          )}
          {...props}
        />
        {endAdornment ? (
          <span className="absolute inset-y-0 end-0 flex items-center pe-2">{endAdornment}</span>
        ) : null}
      </span>
      {error || hint ? <span id={uid + '-help'} className={cn('block text-xs', error ? 'text-danger' : 'text-muted')}>{error || hint}</span> : null}
    </label>
  )
}

import { cn } from '../../utils/cn'

const iconTones = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  navy: 'bg-navy text-white',
}

export default function StatCard({ label, value, icon: Icon, tone = 'primary', hint }) {
  return (
    <article className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-col-reverse gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 break-words font-display text-2xl font-extrabold text-ink">{value}</p>
          {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', iconTones[tone])}>
            <Icon size={18} />
          </span>
        ) : null}
      </div>
    </article>
  )
}

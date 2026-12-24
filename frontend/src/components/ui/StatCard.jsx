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
    <article className="rounded-[28px] border border-white/70 bg-surface/90 p-5 shadow-[0_16px_40px_rgba(28,20,16,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-3 truncate font-display text-2xl font-bold text-ink">{value}</p>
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

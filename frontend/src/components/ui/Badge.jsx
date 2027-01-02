import { cn } from '../../utils/cn'

const tones = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-soft text-muted',
  primary: 'bg-primary-soft text-primary',
}

export const statusTone = {
  paid: 'success',
  partial: 'warning',
  unpaid: 'danger',
  pending: 'warning',
  in_progress: 'info',
  ready: 'success',
  delivered: 'neutral',
  cancelled: 'danger',
  low: 'warning',
  out: 'danger',
  ok: 'success',
  normal: 'success',
  inactive: 'neutral',
  active: 'success',
}

export default function Badge({ children, tone = 'neutral', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-medium',
        tones[tone] || tones.neutral,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  )
}

import Tilt from './Tilt'
import { cn } from '../../utils/cn'

const iconTones = {
  primary: 'bg-primary shadow-[0_4px_0_#122c94]',
  success: 'bg-[#0f8f6a] shadow-[0_4px_0_#085a43]',
  warning: 'bg-[#c07a10] shadow-[0_4px_0_#7d4c03]',
  danger: 'bg-danger shadow-[0_4px_0_#861229]',
  info: 'bg-primary shadow-[0_4px_0_#122c94]',
  navy: 'bg-navy shadow-[0_4px_0_#0a153d]',
  bloom: 'bg-bloom shadow-[0_4px_0_#97184f]',
}

export default function StatCard({ label, value, icon: Icon, tone = 'primary', hint }) {
  return (
    <Tilt as="article" className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 break-words font-display text-2xl font-semibold text-ink">{value}</p>
          {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white', iconTones[tone])}>
            <Icon size={20} />
          </span>
        ) : null}
      </div>
    </Tilt>
  )
}

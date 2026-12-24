import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Bell, PackageX, Receipt, Smartphone } from 'lucide-react'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'
import { formatDate } from '../../utils/format'
import { cn } from '../../utils/cn'

const meta = {
  lowStock: { icon: AlertTriangle, tone: 'text-warning bg-warning-soft' },
  outOfStock: { icon: PackageX, tone: 'text-danger bg-danger-soft' },
  invoiceDue: { icon: Receipt, tone: 'text-info bg-info-soft' },
  deviceReady: { icon: Smartphone, tone: 'text-success bg-success-soft' },
}

export default function AlertsPanel({ alerts, loading }) {
  const { t, i18n } = useTranslation()

  const detail = (alert) => {
    if (alert.type === 'lowStock') {
      return t('alerts.lowStockDetail', alert.payload)
    }
    if (alert.type === 'outOfStock') {
      return t('alerts.outOfStockDetail', alert.payload)
    }
    if (alert.type === 'invoiceDue') {
      return t('alerts.invoiceDueDetail', {
        ...alert.payload,
        date: formatDate(alert.payload.date, i18n.language),
      })
    }
    return t('alerts.deviceReadyDetail', alert.payload)
  }

  return (
    <section className="rounded-[28px] border border-white/70 bg-surface/90 p-4 shadow-[0_16px_40px_rgba(28,20,16,0.05)] lg:p-5">
      <h2 className="font-display mb-4 text-lg font-bold text-ink">{t('dashboard.alerts')}</h2>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : !alerts?.length ? (
        <EmptyState icon={Bell} title={t('dashboard.noAlerts')} />
      ) : (
        <ul className="space-y-2">
          {alerts.map((alert) => {
            const Icon = meta[alert.type].icon
            return (
              <li key={alert.id}>
                <Link
                  to={alert.href}
                  className="flex items-start gap-3 rounded-xl border border-line px-3 py-3 hover:bg-slate-50"
                >
                  <span className={cn('mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg', meta[alert.type].tone)}>
                    <Icon size={16} />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-ink">{t(`alerts.${alert.type}`)}</span>
                    <span className="block text-xs text-muted">{detail(alert)}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

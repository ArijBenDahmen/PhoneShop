import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarClock, Store, Ban } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Skeleton from '../../components/ui/Skeleton'
import Button from '../../components/ui/Button'
import { useAsync } from '../../hooks/useAsync'
import { getSuperAdminStats } from '../../services/superadminService'
import { formatNumber } from '../../utils/format'

export default function SuperAdminDashboardPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getSuperAdminStats(), [])

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('superadmin.dashboard')}
        subtitle={t('superadmin.dashboardSubtitle')}
        actions={
          <Link to="/superadmin/stores">
            <Button>{t('superadmin.stores')}</Button>
          </Link>
        }
      />
      {error ? (
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {loading || !data ? (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24" />)
          ) : (
            <>
              <StatCard label={t('superadmin.activeStores')} value={formatNumber(data.active, i18n.language)} icon={Store} tone="success" />
              <StatCard label={t('superadmin.suspendedStores')} value={formatNumber(data.suspended, i18n.language)} icon={Ban} tone="danger" />
              <StatCard
                label={t('superadmin.expiringSoon')}
                value={formatNumber(data.expiringSoon, i18n.language)}
                icon={CalendarClock}
                tone="warning"
              />
            </>
          )}
        </div>
      )}
    </div>
  )
}

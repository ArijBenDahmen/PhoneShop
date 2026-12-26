import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarClock, Store, Ban } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import StatCard from '../../components/ui/StatCard'
import Skeleton from '../../components/ui/Skeleton'
import Button from '../../components/ui/Button'
import { useAsync } from '../../hooks/useAsync'
import { getSuperAdminStats } from '../../services/superadminService'
import { formatNumber } from '../../utils/format'

export default function SuperAdminDashboardPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => getSuperAdminStats(), [])

  return (
    <div className="space-y-6">
      <section className="hero rise flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
        <div>
          <h2 className="font-display text-3xl font-extrabold">{user?.name}</h2>
          <p className="mt-1 text-sm text-white/85">{t('superadmin.dashboardSubtitle')}</p>
        </div>
        <Link
          to="/superadmin/stores"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-primary transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-soft"
        >
          <Store size={18} />
          {t('superadmin.stores')}
        </Link>
      </section>
      {error ? (
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-3">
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

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Banknote,
  Boxes,
  CircleDollarSign,
  Package,
  Receipt,
  ShoppingCart,
  TriangleAlert,
  Wallet,
  Wrench,
} from 'lucide-react'
import ProductArt from '../../components/ProductArt'
import StatCard from '../../components/ui/StatCard'
import Skeleton from '../../components/ui/Skeleton'
import Button from '../../components/ui/Button'
import { useAsync } from '../../hooks/useAsync'
import { getDashboardAlerts, getDashboardStats } from '../../services/dashboardService'
import { getRecentRepairs } from '../../services/repairService'
import { getRecentSales } from '../../services/saleService'
import { formatCurrency, formatNumber } from '../../utils/format'
import QuickActions from './QuickActions'
import SalesChart from './SalesChart'
import RecentSales from './RecentSales'
import RecentRepairs from './RecentRepairs'
import AlertsPanel from './AlertsPanel'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const statsQuery = useAsync(() => getDashboardStats(), [])
  const salesQuery = useAsync(() => getRecentSales(6), [])
  const repairsQuery = useAsync(() => getRecentRepairs(6), [])
  const alertsQuery = useAsync(() => getDashboardAlerts(), [])

  const stats = statsQuery.data
  const money = (value) => formatCurrency(value, i18n.language)

  return (
    <div className="space-y-6">
      <section className="hero rise flex items-center justify-between gap-6 p-6 sm:p-8">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white/85">{t('dashboard.salesToday')}</p>
          <p className="font-display mt-1 text-4xl font-extrabold">{stats ? money(stats.salesToday) : '…'}</p>
          <p className="mt-2 max-w-md text-sm text-white/85">{t('dashboard.subtitle')}</p>
          <Link
            to="/pos"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-bold text-primary transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-soft"
          >
            {t('dashboard.newSale')}
          </Link>
        </div>
        <ProductArt product={{ category: 'smartphone' }} className="float me-4 hidden h-44 w-44 shrink-0 drop-shadow-2xl sm:block" />
      </section>

      <QuickActions />

      {statsQuery.error ? (
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={statsQuery.reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statsQuery.loading || !stats
            ? Array.from({ length: 11 }).map((_, index) => <Skeleton key={index} className="h-24" />)
            : (
              <>
                <StatCard label={t('dashboard.salesToday')} value={money(stats.salesToday)} icon={ShoppingCart} />
                <StatCard label={t('dashboard.salesMonth')} value={money(stats.salesMonth)} icon={CircleDollarSign} tone="navy" />
                <StatCard label={t('dashboard.repairsToday')} value={money(stats.repairsToday)} icon={Wrench} />
                <StatCard label={t('dashboard.repairsMonth')} value={money(stats.repairsMonth)} icon={Wrench} tone="navy" />
                <StatCard label={t('dashboard.collections')} value={money(stats.collections)} icon={Banknote} tone="success" />
                {owner ? <StatCard label={t('dashboard.expenses')} value={money(stats.expenses)} icon={Wallet} tone="warning" /> : null}
                {owner ? <StatCard label={t('dashboard.estimatedProfit')} value={money(stats.estimatedProfit)} icon={Receipt} tone="info" /> : null}
                <StatCard label={t('dashboard.productsCount')} value={formatNumber(stats.productsCount, i18n.language)} icon={Package} />
                <StatCard label={t('dashboard.lowStock')} value={formatNumber(stats.lowStock, i18n.language)} icon={TriangleAlert} tone="warning" />
                <StatCard label={t('dashboard.repairsInProgress')} value={formatNumber(stats.repairsInProgress, i18n.language)} icon={Wrench} tone="info" />
                {owner ? <StatCard label={t('dashboard.supplierDebts')} value={money(stats.supplierDebts)} icon={Boxes} tone="danger" /> : null}
              </>
            )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SalesChart />
        </div>
        <AlertsPanel alerts={alertsQuery.data} loading={alertsQuery.loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <RecentSales sales={salesQuery.data} loading={salesQuery.loading} />
        <RecentRepairs repairs={repairsQuery.data} loading={repairsQuery.loading} />
      </div>
    </div>
  )
}

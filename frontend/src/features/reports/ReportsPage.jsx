import { useTranslation } from 'react-i18next'
import { AlertTriangle, ShoppingCart, TrendingUp, Truck, Wallet, Wrench } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Skeleton from '../../components/ui/Skeleton'
import Button from '../../components/ui/Button'
import SalesReport from '../dashboard/SalesReport'
import { useAsync } from '../../hooks/useAsync'
import { getReportSummary } from '../../services/reportService'
import { formatCurrency, formatNumber } from '../../utils/format'

export default function ReportsPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getReportSummary(), [])
  const money = (value) => formatCurrency(value, i18n.language)

  return (
    <div>
      <PageHeader title={t('pages.reports.title')} subtitle={t('pages.reports.subtitle')} />
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      ) : error ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label={t('dashboard.salesMonth')} value={money(data.salesTotal)} icon={ShoppingCart} />
          <StatCard label={t('dashboard.repairsMonth')} value={money(data.repairsTotal)} icon={Wrench} />
          <StatCard label={t('dashboard.collections')} value={money(data.collections)} icon={Wallet} />
          <StatCard label={t('dashboard.estimatedProfit')} value={money(data.estimatedProfit)} icon={TrendingUp} tone="bloom" />
          <StatCard label={t('dashboard.supplierDebts')} value={money(data.supplierDebts)} icon={Truck} tone="navy" />
          <StatCard label={t('nav.repairs')} value={formatNumber(data.repairsCount, i18n.language)} icon={Wrench} tone="navy" />
          <StatCard label={t('dashboard.lowStock')} value={formatNumber(data.lowStock, i18n.language)} icon={AlertTriangle} tone="warning" />
        </div>
      )}
      <div className="mt-8">
        <SalesReport />
      </div>
    </div>
  )
}

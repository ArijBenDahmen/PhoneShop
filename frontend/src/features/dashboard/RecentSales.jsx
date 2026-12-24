import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ShoppingCart } from 'lucide-react'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import { formatCurrency, formatDateTime } from '../../utils/format'

export default function RecentSales({ sales, loading }) {
  const { t, i18n } = useTranslation()

  const columns = [
    { key: 'reference', label: t('table.reference') },
    { key: 'clientName', label: t('table.client') },
    {
      key: 'total',
      label: t('table.amount'),
      render: (row) => formatCurrency(row.total, i18n.language),
    },
    {
      key: 'status',
      label: t('table.status'),
      render: (row) => <Badge tone={statusTone[row.status]}>{t(`status.${row.status}`)}</Badge>,
    },
    {
      key: 'date',
      label: t('table.date'),
      render: (row) => formatDateTime(row.date, i18n.language),
    },
  ]

  return (
    <section className="rounded-[28px] border border-white/70 bg-surface/90 p-4 shadow-[0_16px_40px_rgba(28,20,16,0.05)] lg:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink">{t('dashboard.recentSales')}</h2>
        <Link to="/sales" className="text-sm font-medium text-primary">
          {t('dashboard.viewAll')}
        </Link>
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={sales}
          emptyIcon={ShoppingCart}
          emptyTitle={t('dashboard.noSales')}
        />
      )}
    </section>
  )
}

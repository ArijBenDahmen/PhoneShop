import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import StatCard from '../../components/ui/StatCard'
import { Users } from 'lucide-react'
import { useAsync } from '../../hooks/useAsync'
import { getClientSheet, updateClient } from '../../services/clientService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'

export default function ClientDetailPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getClientSheet(id), [id])
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (data?.client) setNotes(data.client.notes || '')
  }, [data])

  if (loading) return <Skeleton className="h-64 w-full" />
  if (error || !data?.client) {
    return (
      <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
        <p className="text-sm text-muted">{t('common.error')}</p>
        <Button className="mt-3" onClick={reload}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  const { client, sales, repairs, payments } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title={client.name}
        subtitle={client.phone}
        actions={
          <Link to="/clients">
            <Button variant="secondary">{t('catalog.backToList')}</Button>
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label={t('clients.operations')} value={client.operations} icon={Users} />
        <StatCard label={t('clients.total')} value={formatCurrency(client.total, i18n.language)} icon={Users} />
        <StatCard label={t('clients.balance')} value={formatCurrency(client.balance, i18n.language)} icon={Users} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('clients.purchases')}</h2>
        <DataTable
          columns={[
            { key: 'reference', label: t('table.reference') },
            { key: 'date', label: t('table.date'), render: (row) => formatDateTime(row.date, i18n.language) },
            { key: 'total', label: t('table.amount'), render: (row) => formatCurrency(row.total, i18n.language) },
            {
              key: 'status',
              label: t('table.status'),
              render: (row) => <Badge tone={statusTone[row.status]}>{t(`status.${row.status}`)}</Badge>,
            },
          ]}
          rows={sales}
          emptyTitle={t('catalog.noSales')}
          emptyDescription={t('catalog.noSalesHint')}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('nav.repairs')}</h2>
        <DataTable
          columns={[
            { key: 'reference', label: t('table.reference') },
            { key: 'device', label: t('table.device') },
            { key: 'issue', label: t('table.issue') },
            {
              key: 'status',
              label: t('table.status'),
              render: (row) => <Badge tone={statusTone[row.status]}>{t(`status.${row.status}`)}</Badge>,
            },
          ]}
          rows={repairs}
          emptyTitle={t('pages.repairs.emptyTitle')}
          emptyDescription={t('pages.repairs.emptyDescription')}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('pos.payments')}</h2>
        <DataTable
          columns={[
            { key: 'reference', label: t('table.reference') },
            { key: 'date', label: t('table.date'), render: (row) => formatDateTime(row.date, i18n.language) },
            { key: 'method', label: t('pos.paymentMethod'), render: (row) => t(`pos.method.${row.method || 'cash'}`) },
            { key: 'amount', label: t('table.amount'), render: (row) => formatCurrency(row.amount, i18n.language) },
          ]}
          rows={(payments || []).map((payment, index) => ({ ...payment, id: `${payment.reference}-${index}` }))}
          emptyTitle={t('pos.noPayments')}
          emptyDescription={t('pos.noPaymentsHint')}
        />
      </section>

      <section className="rounded-[28px] border border-white/70 bg-surface p-4">
        <Input label={t('crud.notes')} value={notes} onChange={(event) => setNotes(event.target.value)} />
        <Button
          className="mt-3"
          onClick={async () => {
            try {
              await updateClient(client.id, { notes })
              toast.success(t('crud.updated'))
              reload()
            } catch (err) {
              toast.error(getApiErrorMessage(err, t('common.error')))
            }
          }}
        >
          {t('crud.save')}
        </Button>
      </section>
    </div>
  )
}

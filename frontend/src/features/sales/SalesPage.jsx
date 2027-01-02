import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, ShoppingCart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import { useAsync } from '../../hooks/useAsync'
import { cancelSale, getSales } from '../../services/saleService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

export default function SalesPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getSales(), [])
  const { user } = useAuth()
  const owner = isOwner(user)
  const [query, setQuery] = useState('')
  const [cancelling, setCancelling] = useState(null)
  const [reason, setReason] = useState('')
  const rows = filterRows(data, query, ['reference', 'clientName', 'status', 'paymentMethod'])

  const columns = [
    { key: 'reference', label: t('table.reference') },
    {
      key: 'clientName',
      label: t('table.client'),
      render: (row) => row.clientName || t('pos.walkIn'),
    },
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
    {
      key: 'actions',
      label: t('crud.actions'),
      centered: true,
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <Link
            to={`/sales/${row.id}`}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-soft"
            aria-label={t('catalog.view')}
          >
            <Eye size={16} />
          </Link>
          {owner && !row.cancelled ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setCancelling(row)
                setReason('')
              }}
            >
              {t('pos.cancelSale')}
            </Button>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('pages.sales.title')}
        subtitle={t('pages.sales.subtitle')}
        actions={
          <Link to="/pos">
            <Button>{t('dashboard.newSale')}</Button>
          </Link>
        }
      />
      <div className="mb-4">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('pos.searchSales')} />
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          emptyIcon={ShoppingCart}
          emptyTitle={t('pages.sales.emptyTitle')}
          emptyDescription={t('pages.sales.emptyDescription')}
        />
      )}

      <Modal
        open={Boolean(cancelling)}
        title={t('pos.cancelTitle')}
        onClose={() => setCancelling(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelling(null)}>
              {t('header.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!reason.trim()) {
                  toast.error(t('crud.required'))
                  return
                }
                try {
                  await cancelSale(cancelling.id, reason.trim())
                  toast.success(t('pos.cancelled'))
                  setCancelling(null)
                  reload()
                } catch (err) {
                  toast.error(getApiErrorMessage(err, t('common.error')))
                }
              }}
            >
              {t('pos.confirmCancel')}
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-muted">{t('pos.cancelMessage')}</p>
        <Input label={t('crud.reason')} value={reason} onChange={(event) => setReason(event.target.value)} />
      </Modal>
    </div>
  )
}

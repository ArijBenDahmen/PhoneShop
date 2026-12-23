import { useState } from 'react'
import { Warehouse } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { adjustStock, getStockItems } from '../../services/stockService'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

export default function StockPage() {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getStockItems(), [])
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(null)
  const [quantity, setQuantity] = useState(0)
  const [reason, setReason] = useState('')
  const rows = filterRows(data, query, ['sku', 'name', 'brand'])

  const onAdjust = async () => {
    try {
      await adjustStock({
        productId: current.id,
        quantity: Number(quantity),
        type: 'adjust',
        reason,
      })
      toast.success(t('crud.updated'))
      setCurrent(null)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'sku', label: t('crud.sku') },
    { key: 'name', label: t('crud.name') },
    { key: 'quantity', label: t('crud.quantity') },
    { key: 'minQuantity', label: t('crud.minQuantity') },
    {
      key: 'stockStatus',
      label: t('table.status'),
      render: (row) => <Badge tone={statusTone[row.stockStatus]}>{t(`status.${row.stockStatus}`)}</Badge>,
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setCurrent(row)
            setQuantity(0)
            setReason('')
          }}
        >
          {t('crud.adjustStock')}
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title={t('pages.stock.title')} subtitle={t('pages.stock.subtitle')} />
      <div className="mb-4">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('crud.search')} />
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="rounded-2xl border border-line bg-white p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          emptyIcon={Warehouse}
          emptyTitle={t('pages.stock.emptyTitle')}
          emptyDescription={t('pages.stock.emptyDescription')}
        />
      )}

      <Modal
        open={Boolean(current)}
        title={t('crud.adjustStock')}
        onClose={() => setCurrent(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCurrent(null)}>
              {t('header.cancel')}
            </Button>
            <Button onClick={onAdjust}>{t('crud.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-muted">{current?.name}</p>
          <Input
            label={t('crud.adjustment')}
            type="number"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <Input label={t('crud.reason')} value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
      </Modal>
    </div>
  )
}

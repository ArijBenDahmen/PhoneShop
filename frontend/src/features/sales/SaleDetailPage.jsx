import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import Badge, { statusTone } from '../../components/ui/Badge'
import DataTable from '../../components/ui/DataTable'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { cancelSale, getSaleById, updateSalePayment } from '../../services/saleService'
import { getSettings } from '../../services/settingsService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import Receipt from './Receipt'
import { printReceipt } from './printReceipt'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

export default function SaleDetailPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const { data, loading, error, reload } = useAsync(() => getSaleById(id), [id])
  const settings = useAsync(() => getSettings(), [])
  const shop = settings.data
  const [payOpen, setPayOpen] = useState(false)
  const [paid, setPaid] = useState(0)
  const [method, setMethod] = useState('cash')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [printMode, setPrintMode] = useState('a4')

  const openPay = async () => {
    setPaid(data.paid)
    setMethod(data.paymentMethod || 'cash')
    setPayOpen(true)
  }

  if (loading) return <Skeleton className="h-64 w-full" />
  if (error || !data) {
    return (
      <div className="rounded-lg border border-line bg-surface p-6 text-center">
        <p className="text-sm text-muted">{t('common.error')}</p>
        <Button className="mt-3" onClick={reload}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title={data.reference}
          subtitle={data.clientName || t('pos.walkIn')}
          actions={
            <>
              <Link to="/sales">
                <Button variant="secondary">{t('catalog.backToList')}</Button>
              </Link>
              <Button
                variant="secondary"
                onClick={() => {
                  setPrintMode('a4')
                  printReceipt('a4')
                }}
              >
                {t('pos.printA4')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setPrintMode('ticket')
                  printReceipt('ticket')
                }}
              >
                {t('pos.printTicket')}
              </Button>
              {!data.cancelled ? (
                <>
                  <Button variant="secondary" onClick={openPay}>
                    {t('crud.updatePayment')}
                  </Button>
                  {owner ? (
                    <Button variant="danger" onClick={() => setCancelOpen(true)}>
                      {t('pos.cancelSale')}
                    </Button>
                  ) : null}
                </>
              ) : null}
            </>
          }
        />

        <div className="mb-4 flex flex-wrap gap-2">
          <Badge tone={statusTone[data.status]}>{t(`status.${data.status}`)}</Badge>
          <Badge>{t(`pos.method.${data.paymentMethod || 'cash'}`)}</Badge>
        </div>

        {data.clientPhone && (
          <p className="mb-4 text-sm font-semibold">
            {data.clientName} · <bdi dir="ltr">{data.clientPhone}</bdi>
          </p>
        )}

        <div className="mb-6 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          <p>{t('table.date')}: {formatDateTime(data.date, i18n.language)}</p>
          <p>{t('pos.total')}: {formatCurrency(data.total, i18n.language)}</p>
          <p>{t('pos.remainingDue')}: {formatCurrency(data.remainingDue, i18n.language)}</p>
          {owner ? <p>{t('pos.profit')}: {formatCurrency(data.profit, i18n.language)}</p> : null}
        </div>

        {data.cancelled ? (
          <p className="mb-4 rounded-lg border border-line bg-surface p-4 text-sm">
            {t('pos.cancelReason')}: {data.cancelReason}
          </p>
        ) : null}

        <DataTable
          columns={[
            { key: 'name', label: t('crud.product') },
            { key: 'qty', label: t('crud.qty') },
            { key: 'price', label: t('crud.price'), render: (row) => formatCurrency(row.price, i18n.language) },
            { key: 'discount', label: t('pos.lineDiscount'), render: (row) => formatCurrency(row.discount, i18n.language) },
            ...(owner ? [{ key: 'cost', label: t('crud.purchasePrice'), render: (row) => formatCurrency(row.cost, i18n.language) }] : []),
            { key: 'lineTotal', label: t('table.amount'), render: (row) => formatCurrency(row.lineTotal, i18n.language) },
          ]}
          rows={(data.items || []).map((item, index) => ({ ...item, id: `${item.productId}-${index}` }))}
          emptyTitle={t('pages.sales.emptyTitle')}
          emptyDescription={t('pages.sales.emptyDescription')}
        />

        <h2 className="mb-3 mt-6 text-lg font-semibold">{t('pos.payments')}</h2>
        <DataTable
          columns={[
            { key: 'date', label: t('table.date'), render: (row) => formatDateTime(row.date, i18n.language) },
            { key: 'method', label: t('pos.paymentMethod'), render: (row) => t(`pos.method.${row.method || 'cash'}`) },
            { key: 'amount', label: t('table.amount'), render: (row) => formatCurrency(row.amount, i18n.language) },
            { key: 'note', label: t('catalog.note') },
          ]}
          rows={(data.payments || []).map((payment, index) => ({ ...payment, id: `${payment.date}-${index}` }))}
          emptyTitle={t('pos.noPayments')}
          emptyDescription={t('pos.noPaymentsHint')}
        />
      </div>

      <div id="receipt-print" className="hidden">
        <Receipt sale={data} shop={shop} mode={printMode} />
      </div>

      <Modal
        open={payOpen}
        title={t('crud.updatePayment')}
        onClose={() => setPayOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayOpen(false)}>{t('header.cancel')}</Button>
            <Button
              onClick={async () => {
                try {
                  await updateSalePayment(data.id, Number(paid), { paymentMethod: method })
                  toast.success(t('crud.updated'))
                  setPayOpen(false)
                  reload()
                } catch (err) {
                  toast.error(getApiErrorMessage(err, t('common.error')))
                }
              }}
            >
              {t('crud.save')}
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Input label={t('crud.paid')} type="number" step="0.001" value={paid} onChange={(event) => setPaid(event.target.value)} />
          <Select label={t('pos.paymentMethod')} value={method} onChange={(event) => setMethod(event.target.value)}>
            <option value="cash">{t('pos.method.cash')}</option>
            <option value="card">{t('pos.method.card')}</option>
            <option value="transfer">{t('pos.method.transfer')}</option>
            <option value="other">{t('pos.method.other')}</option>
          </Select>
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        title={t('pos.cancelTitle')}
        onClose={() => setCancelOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>{t('header.cancel')}</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!reason.trim()) {
                  toast.error(t('crud.required'))
                  return
                }
                try {
                  await cancelSale(data.id, reason.trim())
                  toast.success(t('pos.cancelled'))
                  setCancelOpen(false)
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
        <Input label={t('crud.reason')} value={reason} onChange={(event) => setReason(event.target.value)} />
      </Modal>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Plus, ShoppingCart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { createSale, getSales, updateSalePayment } from '../../services/saleService'
import { getClients } from '../../services/clientService'
import { getProducts } from '../../services/productService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

export default function SalesPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getSales(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [paymentSale, setPaymentSale] = useState(null)
  const [paid, setPaid] = useState(0)
  const [clients, setClients] = useState([])
  const [products, setProducts] = useState([])
  const [clientId, setClientId] = useState('')
  const [items, setItems] = useState([{ productId: '', qty: 1 }])
  const rows = filterRows(data, query, ['reference', 'clientName', 'status'])

  useEffect(() => {
    Promise.all([getClients(), getProducts()]).then(([clientList, productList]) => {
      setClients(clientList)
      setProducts(productList)
    })
  }, [])

  const onCreate = async () => {
    try {
      await createSale({
        clientId,
        items: items
          .filter((item) => item.productId)
          .map((item) => ({ productId: item.productId, qty: Number(item.qty) })),
      })
      toast.success(t('crud.created'))
      setOpen(false)
      setItems([{ productId: '', qty: 1 }])
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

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
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setPaymentSale(row)
            setPaid(row.paid)
          }}
        >
          {t('crud.updatePayment')}
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('pages.sales.title')}
        subtitle={t('pages.sales.subtitle')}
        actions={
          <Button
            onClick={() => {
              setClientId(clients[0]?.id || '')
              setItems([{ productId: products[0]?.id || '', qty: 1 }])
              setOpen(true)
            }}
          >
            <Plus size={16} />
            {t('crud.add')}
          </Button>
        }
      />
      <div className="mb-4">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('crud.search')} />
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="rounded-2xl border border-line bg-white p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <DataTable columns={columns} rows={rows} emptyIcon={ShoppingCart} emptyTitle={t('pages.sales.emptyTitle')} emptyDescription={t('pages.sales.emptyDescription')} />
      )}

      <Modal
        open={open}
        wide
        title={t('dashboard.newSale')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('header.cancel')}</Button>
            <Button onClick={onCreate}>{t('crud.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label={t('crud.client')} value={clientId} onChange={(event) => setClientId(event.target.value)}>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </Select>
          {items.map((item, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_100px]">
              <Select
                label={t('crud.product')}
                value={item.productId}
                onChange={(event) => {
                  const next = [...items]
                  next[index] = { ...next[index], productId: event.target.value }
                  setItems(next)
                }}
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.quantity})
                  </option>
                ))}
              </Select>
              <Input
                label={t('crud.qty')}
                type="number"
                min="1"
                value={item.qty}
                onChange={(event) => {
                  const next = [...items]
                  next[index] = { ...next[index], qty: event.target.value }
                  setItems(next)
                }}
              />
            </div>
          ))}
          <Button variant="secondary" onClick={() => setItems([...items, { productId: products[0]?.id || '', qty: 1 }])}>
            {t('crud.addItem')}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(paymentSale)}
        title={t('crud.updatePayment')}
        onClose={() => setPaymentSale(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaymentSale(null)}>{t('header.cancel')}</Button>
            <Button
              onClick={async () => {
                try {
                  await updateSalePayment(paymentSale.id, Number(paid))
                  toast.success(t('crud.updated'))
                  setPaymentSale(null)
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
        <Input label={t('crud.paid')} type="number" step="0.001" value={paid} onChange={(event) => setPaid(event.target.value)} />
      </Modal>
    </div>
  )
}

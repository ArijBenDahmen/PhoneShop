import { useEffect, useState } from 'react'
import { Plus, ShoppingBag } from 'lucide-react'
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
import { createPurchase, getPurchases, updatePurchasePayment } from '../../services/purchaseService'
import { getSuppliers } from '../../services/supplierService'
import { getProducts } from '../../services/productService'
import { formatCurrency, formatDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

export default function PurchasesPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getPurchases(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [payment, setPayment] = useState(null)
  const [paid, setPaid] = useState(0)
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [supplierId, setSupplierId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [items, setItems] = useState([{ productId: '', qty: 1 }])
  const rows = filterRows(data, query, ['reference', 'supplierName', 'status'])

  useEffect(() => {
    Promise.all([getSuppliers(), getProducts()])
      .then(([supplierList, productList]) => {
        setSuppliers(supplierList)
        setProducts(productList.filter((product) => product.active !== false))
      })
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.error'))))
  }, [t])

  const onCreate = async () => {
    try {
      await createPurchase({
        supplierId,
        dueDate: dueDate || null,
        items: items
          .filter((item) => item.productId)
          .map((item) => ({ productId: item.productId, qty: Number(item.qty) })),
      })
      toast.success(t('crud.created'))
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'reference', label: t('table.reference') },
    { key: 'supplierName', label: t('crud.supplier') },
    {
      key: 'amount',
      label: t('table.amount'),
      render: (row) => formatCurrency(row.amount, i18n.language),
    },
    {
      key: 'status',
      label: t('table.status'),
      render: (row) => <Badge tone={statusTone[row.status]}>{t(`status.${row.status}`)}</Badge>,
    },
    {
      key: 'dueDate',
      label: t('crud.dueDate'),
      render: (row) => (row.dueDate ? formatDate(row.dueDate, i18n.language) : ''),
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setPayment(row)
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
        title={t('pages.purchases.title')}
        subtitle={t('pages.purchases.subtitle')}
        actions={
          <Button
            onClick={() => {
              if (!suppliers.length) {
                toast.error(t('crud.needSupplier'))
                return
              }
              if (!products.length) {
                toast.error(t('crud.needProduct'))
                return
              }
              setSupplierId(suppliers[0]?.id || '')
              setDueDate('')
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
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <DataTable columns={columns} rows={rows} emptyIcon={ShoppingBag} emptyTitle={t('pages.purchases.emptyTitle')} emptyDescription={t('pages.purchases.emptyDescription')} />
      )}

      <Modal
        open={open}
        wide
        title={t('crud.add')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('header.cancel')}</Button>
            <Button onClick={onCreate}>{t('crud.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label={t('crud.supplier')} value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
            ))}
          </Select>
          <Input label={t('crud.dueDate')} type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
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
                  <option key={product.id} value={product.id}>{product.name}</option>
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
        open={Boolean(payment)}
        title={t('crud.updatePayment')}
        onClose={() => setPayment(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayment(null)}>{t('header.cancel')}</Button>
            <Button
              onClick={async () => {
                try {
                  await updatePurchasePayment(payment.id, Number(paid))
                  toast.success(t('crud.updated'))
                  setPayment(null)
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

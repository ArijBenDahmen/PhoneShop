import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Warehouse } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductThumb from '../../components/ProductThumb'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { createStockMovement, getStockItems, getStockMovements } from '../../services/stockService'
import { formatDate, toInputDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { movementReasonLabel, movementSourceLabel, stockStatusKey } from '../../utils/catalog'
import { filterRows } from '../shared/filterRows'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

export default function StockPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const stock = useAsync(() => getStockItems(), [])
  const [movementFilters, setMovementFilters] = useState({ productId: '', type: '', source: '', from: '', to: '' })
  const movements = useAsync(() => getStockMovements(cleanFilters(movementFilters)), [
    movementFilters.productId,
    movementFilters.type,
    movementFilters.source,
    movementFilters.from,
    movementFilters.to,
  ])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [open, setOpen] = useState(false)

  const schema = useMemo(
    () =>
      z.object({
        productId: z.string().min(1, t('crud.required')),
        type: z.enum(['in', 'out', 'adjust']),
        quantity: z.coerce.number().int(t('catalog.quantityInvalid')),
        date: z.string().min(1, t('crud.required')),
        reason: z.string().min(1, t('crud.required')),
        documentRef: z.string().optional(),
        note: z.string().optional(),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      productId: '',
      type: 'in',
      quantity: 1,
      date: toInputDate(new Date()),
      reason: '',
      documentRef: '',
      note: '',
    },
  })

  const movementType = watch('type')
  const rows = useMemo(() => {
    let list = filterRows(stock.data, query, ['sku', 'name', 'brand', 'model', 'reference', 'barcode', 'imei'])
    if (statusFilter) list = list.filter((row) => row.stockStatus === statusFilter)
    return list
  }, [stock.data, query, statusFilter])

  const openCreate = (product) => {
    reset({
      productId: product?.id || '',
      type: 'in',
      quantity: 1,
      date: toInputDate(new Date()),
      reason: '',
      documentRef: '',
      note: '',
    })
    setOpen(true)
  }

  const onSubmit = async (values) => {
    try {
      await createStockMovement({
        ...values,
        quantity: Number(values.quantity),
      })
      toast.success(t('crud.updated'))
      setOpen(false)
      stock.reload()
      movements.reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'sku', label: t('catalog.code') },
    {
      key: 'name',
      label: t('crud.name'),
      render: (row) => (
        <span className="inline-flex items-center gap-3">
          <ProductThumb product={row} />
          <span>{row.name}</span>
        </span>
      ),
    },
    { key: 'quantity', label: t('crud.quantity') },
    { key: 'minQuantity', label: t('crud.minQuantity') },
    {
      key: 'stockStatus',
      label: t('table.status'),
      render: (row) => (
        <Badge tone={statusTone[row.stockStatus]}>{t(`status.${stockStatusKey(row.stockStatus)}`)}</Badge>
      ),
    },
    ...(owner
      ? [{
          key: 'actions',
          label: t('crud.actions'),
          render: (row) => (
            <Button size="sm" variant="secondary" onClick={() => openCreate(row)} disabled={row.active === false}>
              {t('catalog.addMovement')}
            </Button>
          ),
        }]
      : []),
  ]

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          title={t('pages.stock.title')}
          subtitle={t('pages.stock.subtitle')}
          actions={
            owner ? (
              <Button onClick={() => openCreate()}>
                <Plus size={16} />
                {t('catalog.addMovement')}
              </Button>
            ) : null
          }
        />
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('catalog.searchProducts')} />
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">{t('catalog.allStock')}</option>
            <option value="ok">{t('status.normal')}</option>
            <option value="low">{t('status.low')}</option>
            <option value="out">{t('status.out')}</option>
          </Select>
        </div>
        {stock.loading ? (
          <Skeleton className="h-64 w-full" />
        ) : stock.error ? (
          <div className="card p-6 text-center">
            <p className="text-sm text-muted">{t('common.error')}</p>
            <Button className="mt-3" onClick={stock.reload}>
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
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">{t('catalog.movementHistory')}</h2>
        <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Select
            value={movementFilters.productId}
            onChange={(event) => setMovementFilters((current) => ({ ...current, productId: event.target.value }))}
          >
            <option value="">{t('catalog.allProducts')}</option>
            {(stock.data || []).map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </Select>
          <Select
            value={movementFilters.type}
            onChange={(event) => setMovementFilters((current) => ({ ...current, type: event.target.value }))}
          >
            <option value="">{t('catalog.allTypes')}</option>
            <option value="in">{t('catalog.type.in')}</option>
            <option value="out">{t('catalog.type.out')}</option>
            <option value="adjust">{t('catalog.type.adjust')}</option>
          </Select>
          <Select
            value={movementFilters.source}
            onChange={(event) => setMovementFilters((current) => ({ ...current, source: event.target.value }))}
          >
            <option value="">{t('catalog.allSources')}</option>
            <option value="manual">{t('catalog.sourceManual')}</option>
            <option value="sale">{t('catalog.sourceSale')}</option>
            <option value="purchase">{t('catalog.sourcePurchase')}</option>
            <option value="product">{t('catalog.sourceProduct')}</option>
          </Select>
          <Input
            type="date"
            value={movementFilters.from}
            onChange={(event) => setMovementFilters((current) => ({ ...current, from: event.target.value }))}
          />
          <Input
            type="date"
            value={movementFilters.to}
            onChange={(event) => setMovementFilters((current) => ({ ...current, to: event.target.value }))}
          />
        </div>
        {movements.loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <DataTable
            columns={[
              { key: 'date', label: t('catalog.date'), render: (row) => formatDate(row.date, i18n.language) },
              { key: 'productName', label: t('crud.product') },
              { key: 'type', label: t('catalog.movementType'), render: (row) => t(`catalog.type.${row.type}`) },
              { key: 'quantity', label: t('crud.quantity') },
              { key: 'reason', label: t('crud.reason'), render: (row) => movementReasonLabel(row.reason, t) },
              { key: 'source', label: t('catalog.source'), render: (row) => movementSourceLabel(row.source, t) },
              { key: 'documentRef', label: t('catalog.documentRef') },
              { key: 'note', label: t('catalog.note') },
            ]}
            rows={movements.data || []}
            emptyTitle={t('catalog.noMovements')}
            emptyDescription={t('catalog.noMovementsHint')}
          />
        )}
      </section>

      <Modal
        open={open}
        title={t('catalog.addMovement')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('header.cancel')}
            </Button>
            <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
              {isSubmitting ? t('crud.saving') : t('crud.save')}
            </Button>
          </>
        }
      >
        <form className="grid gap-3" onSubmit={handleSubmit(onSubmit)}>
          <Select label={t('crud.product')} error={errors.productId?.message} {...register('productId')}>
            <option value="">{t('catalog.chooseProduct')}</option>
            {(stock.data || [])
              .filter((product) => product.active !== false)
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
          </Select>
          <Select label={t('catalog.movementType')} {...register('type')}>
            <option value="in">{t('catalog.type.in')}</option>
            <option value="out">{t('catalog.type.out')}</option>
            <option value="adjust">{t('catalog.type.adjust')}</option>
          </Select>
          <Input
            label={movementType === 'adjust' ? t('crud.adjustment') : t('crud.quantity')}
            type="number"
            error={errors.quantity?.message}
            {...register('quantity')}
          />
          <Input label={t('catalog.date')} type="date" error={errors.date?.message} {...register('date')} />
          <Input label={t('crud.reason')} error={errors.reason?.message} {...register('reason')} />
          <Input label={t('catalog.documentRef')} {...register('documentRef')} />
          <Input label={t('catalog.note')} {...register('note')} />
        </form>
      </Modal>
    </div>
  )
}

function cleanFilters(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
}

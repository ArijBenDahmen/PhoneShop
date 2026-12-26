import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, History, Package, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductArt from '../../components/ProductArt'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import Pagination from '../../components/ui/Pagination'
import RowActions from '../../components/ui/RowActions'
import { useAsync } from '../../hooks/useAsync'
import {
  activateProduct,
  createProduct,
  deactivateProduct,
  getProductHistory,
  getProducts,
  updateProduct,
} from '../../services/productService'
import { formatCurrency, formatDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { movementReasonLabel, movementSourceLabel, stockStatusKey } from '../../utils/catalog'
import { filterRows } from '../shared/filterRows'

const PAGE_SIZE = 8

const emptyValues = {
  sku: '',
  reference: '',
  barcode: '',
  imei: '',
  name: '',
  category: 'smartphone',
  brand: '',
  model: '',
  condition: 'new',
  color: '',
  capacity: '',
  warranty: '',
  purchaseDate: '',
  purchasePrice: 0,
  salePrice: 0,
  quantity: 0,
  minQuantity: 0,
}

function compareValues(a, b, dir) {
  const left = a ?? ''
  const right = b ?? ''
  if (typeof left === 'number' && typeof right === 'number') {
    return dir === 'asc' ? left - right : right - left
  }
  return dir === 'asc'
    ? String(left).localeCompare(String(right), undefined, { numeric: true })
    : String(right).localeCompare(String(left), undefined, { numeric: true })
}

export default function ProductsPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getProducts(), [])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [sortKey, setSortKey] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [historyProduct, setHistoryProduct] = useState(null)
  const [historyRows, setHistoryRows] = useState([])

  const schema = useMemo(
    () =>
      z
        .object({
          sku: z.string().optional(),
          reference: z.string().optional(),
          barcode: z.string().optional(),
          imei: z.string().optional(),
          name: z.string().min(1, t('crud.required')),
          category: z.string().min(1, t('crud.required')),
          brand: z.string().optional(),
          model: z.string().optional(),
          condition: z.enum(['new', 'used']),
          color: z.string().optional(),
          capacity: z.string().optional(),
          warranty: z.string().optional(),
          purchaseDate: z.string().optional(),
          purchasePrice: z.coerce.number().nonnegative(t('catalog.priceInvalid')),
          salePrice: z.coerce.number().nonnegative(t('catalog.priceInvalid')),
          quantity: z.coerce.number().int(t('catalog.quantityInvalid')).nonnegative(t('catalog.quantityInvalid')),
          minQuantity: z.coerce.number().int(t('catalog.quantityInvalid')).nonnegative(t('catalog.quantityInvalid')),
        })
        .superRefine((values, ctx) => {
          if (values.imei?.trim() && values.quantity !== 0 && values.quantity !== 1) {
            ctx.addIssue({ code: 'custom', path: ['quantity'], message: t('catalog.imeiQuantity') })
          }
        }),
    [t],
  )

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: emptyValues })

  const imeiValue = watch('imei')

  const filtered = useMemo(() => {
    let rows = filterRows(data, query, ['name', 'sku', 'reference', 'barcode', 'imei', 'brand', 'model'])
    if (category) rows = rows.filter((row) => row.category === category)
    if (condition) rows = rows.filter((row) => row.condition === condition)
    if (stockFilter === 'low') rows = rows.filter((row) => row.stockStatus === 'low')
    if (stockFilter === 'out') rows = rows.filter((row) => row.stockStatus === 'out')
    return [...rows].sort((a, b) => compareValues(a[sortKey], b[sortKey], sortDir))
  }, [data, query, category, condition, stockFilter, sortKey, sortDir])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const onSort = (key) => {
    if (sortKey === key) setSortDir((value) => (value === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const openCreate = () => {
    setEditing(null)
    reset(emptyValues)
    setOpen(true)
  }

  const openEdit = (product) => {
    setEditing(product)
    reset({
      sku: product.sku || '',
      reference: product.reference || '',
      barcode: product.barcode || '',
      imei: product.imei || '',
      name: product.name,
      category: product.category,
      brand: product.brand || '',
      model: product.model || '',
      condition: product.condition || 'new',
      color: product.color || '',
      capacity: product.capacity || '',
      warranty: product.warranty || '',
      purchaseDate: product.purchaseDate || '',
      purchasePrice: product.purchasePrice,
      salePrice: product.salePrice,
      quantity: product.quantity,
      minQuantity: product.minQuantity,
    })
    setOpen(true)
  }

  const openHistory = async (product) => {
    try {
      setHistoryProduct(product)
      setHistoryRows(await getProductHistory(product.id))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        purchasePrice: Number(values.purchasePrice),
        salePrice: Number(values.salePrice),
        quantity: Number(values.quantity),
        minQuantity: Number(values.minQuantity),
      }
      if (editing) {
        await updateProduct(editing.id, payload)
        toast.success(t('crud.updated'))
      } else {
        await createProduct(payload)
        toast.success(t('crud.created'))
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const onToggleStatus = async () => {
    try {
      if (statusTarget.active) {
        await deactivateProduct(statusTarget.id)
        toast.success(t('catalog.deactivated'))
      } else {
        await activateProduct(statusTarget.id)
        toast.success(t('catalog.activated'))
      }
      setStatusTarget(null)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'sku', label: t('catalog.code'), sortable: true },
    {
      key: 'name',
      label: t('crud.name'),
      sortable: true,
      render: (row) => (
        <span className="inline-flex items-center gap-3">
          <ProductArt product={row} className="h-11 w-11 shrink-0 rounded-xl bg-primary-soft p-1" />
          <span className="font-semibold">{row.name}</span>
        </span>
      ),
    },
    {
      key: 'category',
      label: t('crud.category'),
      sortable: true,
      render: (row) => t(`crud.${row.category}`),
    },
    {
      key: 'brand',
      label: t('catalog.brandModel'),
      sortable: true,
      render: (row) => [row.brand, row.model].filter(Boolean).join(' / ') || '—',
    },
    {
      key: 'purchasePrice',
      label: t('crud.purchasePrice'),
      sortable: true,
      render: (row) => formatCurrency(row.purchasePrice, i18n.language),
    },
    {
      key: 'salePrice',
      label: t('crud.salePrice'),
      sortable: true,
      render: (row) => formatCurrency(row.salePrice, i18n.language),
    },
    { key: 'quantity', label: t('crud.quantity'), sortable: true },
    { key: 'minQuantity', label: t('crud.minQuantity'), sortable: true },
    {
      key: 'stockStatus',
      label: t('table.status'),
      sortable: true,
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={statusTone[row.stockStatus]}>{t(`status.${stockStatusKey(row.stockStatus)}`)}</Badge>
          {!row.active ? <Badge tone="inactive">{t('status.inactive')}</Badge> : null}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Link to={`/products/${row.id}`}>
            <Button variant="ghost" size="icon" aria-label={t('catalog.view')}>
              <Eye size={16} />
            </Button>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => openHistory(row)} aria-label={t('catalog.history')}>
            <History size={16} />
          </Button>
          <RowActions onEdit={() => openEdit(row)} />
          <Button size="sm" variant="secondary" onClick={() => setStatusTarget(row)}>
            {row.active ? t('catalog.deactivate') : t('catalog.activate')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('pages.products.title')}
        subtitle={t('pages.products.subtitle')}
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} />
            {t('crud.add')}
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
          placeholder={t('catalog.searchProducts')}
        />
        <Select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
        >
          <option value="">{t('catalog.allCategories')}</option>
          <option value="smartphone">{t('crud.smartphone')}</option>
          <option value="accessory">{t('crud.accessory')}</option>
        </Select>
        <Select
          value={condition}
          onChange={(event) => {
            setCondition(event.target.value)
            setPage(1)
          }}
        >
          <option value="">{t('catalog.allConditions')}</option>
          <option value="new">{t('catalog.new')}</option>
          <option value="used">{t('catalog.used')}</option>
        </Select>
        <Select
          value={stockFilter}
          onChange={(event) => {
            setStockFilter(event.target.value)
            setPage(1)
          }}
        >
          <option value="">{t('catalog.allStock')}</option>
          <option value="low">{t('status.low')}</option>
          <option value="out">{t('status.out')}</option>
        </Select>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            emptyIcon={Package}
            emptyTitle={t('pages.products.emptyTitle')}
            emptyDescription={t('pages.products.emptyDescription')}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={onSort}
          />
          <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={open}
        title={editing ? t('crud.edit') : t('crud.add')}
        onClose={() => setOpen(false)}
        wide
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
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <Input label={t('catalog.code')} error={errors.sku?.message} {...register('sku')} />
          <Input label={t('catalog.reference')} error={errors.reference?.message} {...register('reference')} />
          <Input label={t('catalog.barcode')} {...register('barcode')} />
          <Input label={t('crud.name')} error={errors.name?.message} {...register('name')} />
          <Select label={t('crud.category')} error={errors.category?.message} {...register('category')}>
            <option value="smartphone">{t('crud.smartphone')}</option>
            <option value="accessory">{t('crud.accessory')}</option>
          </Select>
          <Input label={t('crud.brand')} {...register('brand')} />
          <Input label={t('catalog.model')} {...register('model')} />
          <Select label={t('catalog.condition')} {...register('condition')}>
            <option value="new">{t('catalog.new')}</option>
            <option value="used">{t('catalog.used')}</option>
          </Select>
          <Input label={t('catalog.imei')} hint={t('catalog.imeiHint')} {...register('imei')} />
          <Input label={t('catalog.color')} {...register('color')} />
          <Input label={t('catalog.capacity')} {...register('capacity')} />
          <Input label={t('catalog.warranty')} {...register('warranty')} />
          <Input label={t('catalog.purchaseDate')} type="date" {...register('purchaseDate')} />
          <Input
            label={t('crud.purchasePrice')}
            type="number"
            step="0.001"
            error={errors.purchasePrice?.message}
            {...register('purchasePrice')}
          />
          <Input
            label={t('crud.salePrice')}
            type="number"
            step="0.001"
            error={errors.salePrice?.message}
            {...register('salePrice')}
          />
          <Input
            label={t('crud.quantity')}
            type="number"
            max={imeiValue?.trim() ? 1 : undefined}
            error={errors.quantity?.message}
            {...register('quantity')}
          />
          <Input
            label={t('crud.minQuantity')}
            type="number"
            error={errors.minQuantity?.message}
            {...register('minQuantity')}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.active ? t('catalog.deactivateTitle') : t('catalog.activateTitle')}
        message={statusTarget?.active ? t('catalog.deactivateMessage') : t('catalog.activateMessage')}
        confirmLabel={statusTarget?.active ? t('catalog.deactivate') : t('catalog.activate')}
        tone={statusTarget?.active ? 'danger' : 'primary'}
        onConfirm={onToggleStatus}
        onClose={() => setStatusTarget(null)}
      />

      <Modal
        open={Boolean(historyProduct)}
        title={t('catalog.history')}
        onClose={() => setHistoryProduct(null)}
        wide
      >
        <p className="mb-3 text-sm text-muted">{historyProduct?.name}</p>
        <DataTable
          columns={[
            { key: 'date', label: t('catalog.date'), render: (row) => formatDate(row.date, i18n.language) },
            { key: 'type', label: t('catalog.movementType'), render: (row) => t(`catalog.type.${row.type}`) },
            { key: 'quantity', label: t('crud.quantity') },
            { key: 'reason', label: t('crud.reason'), render: (row) => movementReasonLabel(row.reason, t) },
            { key: 'source', label: t('catalog.source'), render: (row) => movementSourceLabel(row.source, t) },
            { key: 'documentRef', label: t('catalog.documentRef') },
          ]}
          rows={historyRows}
          emptyTitle={t('catalog.noMovements')}
          emptyDescription={t('catalog.noMovementsHint')}
        />
      </Modal>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Eye, History, Package, Plus, ScanLine } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductArt from '../../components/ProductArt'
import CapitalCard from '../../components/CapitalCard'
import BarcodeScanner from '../../components/BarcodeScanner'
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
  getProductSuppliers,
  getProducts,
  lookupProductCode,
  updateProduct,
} from '../../services/productService'
import { addProductStock } from '../../services/stockService'
import { formatCurrency, formatDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { categoryLabel, movementReasonLabel, movementSourceLabel, stockStatusKey } from '../../utils/catalog'
import { compressImageToLimit } from '../../utils/image'
import { filterRows } from '../shared/filterRows'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

const PAGE_SIZE = 8

const emptyValues = {
  sku: '',
  reference: '',
  barcode: '',
  imei: '',
  name: '',
  category: '',
  brand: '',
  model: '',
  condition: 'new',
  color: '',
  capacity: '',
  warranty: '',
  purchaseDate: '',
  purchasePrice: '',
  salePrice: '',
  quantity: 0,
  minQuantity: 0,
  photo: '',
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

function looksLikeImei(code) {
  return /^\d{14,16}$/.test(code)
}

export default function ProductsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const owner = isOwner(user)
  const { data, loading, error, reload } = useAsync(() => getProducts(), [])
  const suppliersQuery = useAsync(() => getProductSuppliers(), [])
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
  const [scanOpen, setScanOpen] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [newSupplierName, setNewSupplierName] = useState('')
  const [supplierDetailsOpen, setSupplierDetailsOpen] = useState(false)
  const [newSupplierPhone, setNewSupplierPhone] = useState('')
  const [newSupplierAddress, setNewSupplierAddress] = useState('')
  const [newSupplierNotes, setNewSupplierNotes] = useState('')
  const [stockProduct, setStockProduct] = useState(null)
  const [stockQty, setStockQty] = useState(1)
  const [stockImeis, setStockImeis] = useState([''])
  const [stockSaving, setStockSaving] = useState(false)

  // les filtres viennent des catégories écrites sur les produits
  const categories = useMemo(
    () => [...new Set((data || []).map((row) => row.category).filter(Boolean))],
    [data],
  )
  const suppliers = suppliersQuery.data || []

  const schema = useMemo(
    () =>
      z
        .object({
          sku: z.string().optional(),
          reference: z.string().optional(),
          barcode: z.string().optional(),
          imei: z.string().optional(),
          name: z.string().min(1, t('crud.required')),
          category: z.string().trim().min(1, t('crud.required')),
          brand: z.string().optional(),
          model: z.string().optional(),
          condition: z.enum(['new', 'used']),
          color: z.string().optional(),
          capacity: z.string().optional(),
          warranty: z.string().optional(),
          purchaseDate: z.string().optional(),
          purchasePrice: owner
            ? z.coerce.number().nonnegative(t('catalog.priceInvalid'))
            : z.union([z.literal(''), z.coerce.number().nonnegative(t('catalog.priceInvalid'))]),
          salePrice: z.coerce.number().nonnegative(t('catalog.priceInvalid')),
          quantity: z.coerce.number().int(t('catalog.quantityInvalid')).nonnegative(t('catalog.quantityInvalid')),
          minQuantity: z.coerce.number().int(t('catalog.quantityInvalid')).nonnegative(t('catalog.quantityInvalid')),
          photo: z.string().optional(),
        })
        .superRefine((values, ctx) => {
          if (values.imei?.trim() && values.quantity !== 0 && values.quantity !== 1) {
            ctx.addIssue({ code: 'custom', path: ['quantity'], message: t('catalog.imeiQuantity') })
          }
        }),
    [owner, t],
  )

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: emptyValues })

  const imeiValue = watch('imei')
  const photoValue = watch('photo')
  const resetSupplierFields = (product = null) => {
    setSupplierId(product?.supplierId || '')
    setNewSupplierName('')
    setSupplierDetailsOpen(false)
    setNewSupplierPhone('')
    setNewSupplierAddress('')
    setNewSupplierNotes('')
  }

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

  const openCreate = (preset = {}) => {
    setEditing(null)
    setShowDetails(Boolean(preset.barcode || preset.imei))
    resetSupplierFields()
    reset({ ...emptyValues, ...preset })
    setOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const code = String(searchParams.get('code') || '').trim()
      const preset = !code ? {} : looksLikeImei(code) ? { imei: code } : { barcode: code }
      openCreate(preset)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const openEdit = (product) => {
    setEditing(product)
    setShowDetails(false)
    resetSupplierFields(product)
    reset({
      sku: product.sku || '',
      reference: product.reference || '',
      barcode: product.barcode || '',
      imei: product.imei || '',
      name: product.name,
      category: categoryLabel(product.category, t),
      brand: product.brand || '',
      model: product.model || '',
      condition: product.condition || 'new',
      color: product.color || '',
      capacity: product.capacity || '',
      warranty: product.warranty || '',
      purchaseDate: product.purchaseDate || '',
      purchasePrice: product.purchasePrice ?? '',
      salePrice: product.salePrice,
      quantity: product.quantity,
      minQuantity: product.minQuantity,
      photo: product.photo || '',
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

  const applyScannedCode = async (code) => {
    setScanOpen(false)
    if (!code) return
    try {
      const result = await lookupProductCode(code)
      if (result.found) {
        toast.success(t('catalog.scanFound'))
        navigate(`/products/${result.product.id}`)
        return
      }
      const preset = looksLikeImei(code) ? { imei: code } : { barcode: code }
      openCreate(preset)
      toast.success(t('catalog.scanFilled'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const onPhotoChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const photo = await compressImageToLimit(file)
      setValue('photo', photo)
    } catch {
      toast.error(t('catalog.photoTooLarge'))
    }
  }

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        salePrice: Number(values.salePrice),
        quantity: Number(values.quantity),
        minQuantity: Number(values.minQuantity),
        photo: values.photo || '',
        supplierId: newSupplierName.trim() ? '' : supplierId,
        newSupplierName: newSupplierName.trim(),
        newSupplierPhone: newSupplierPhone.trim(),
        newSupplierAddress: newSupplierAddress.trim(),
        newSupplierNotes: newSupplierNotes.trim(),
      }
      if (values.purchasePrice === '' || values.purchasePrice == null) {
        if (owner) payload.purchasePrice = 0
        else delete payload.purchasePrice
      } else {
        payload.purchasePrice = Number(values.purchasePrice)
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
      suppliersQuery.reload()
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
          <ProductArt product={row} className="h-11 w-11 shrink-0 rounded-xl bg-primary-soft object-cover p-1" />
          <span className="font-semibold">{row.name}</span>
        </span>
      ),
    },
    {
      key: 'category',
      label: t('crud.category'),
      sortable: true,
      render: (row) => categoryLabel(row.category, t),
    },
    {
      key: 'brand',
      label: t('catalog.brandModel'),
      sortable: true,
      render: (row) => [row.brand, row.model].filter(Boolean).join(' / ') || '—',
    },
    ...(owner
      ? [{
          key: 'purchasePrice',
          label: t('crud.purchasePrice'),
          sortable: true,
          render: (row) => (
            row.purchasePricePending
              ? <span className="text-warning">{t('catalog.purchasePricePending')}</span>
              : formatCurrency(row.purchasePrice, i18n.language)
          ),
        }]
      : []),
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
          {owner ? (
            <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={() => {
              setStockProduct(row)
              setStockQty(1)
              setStockImeis([''])
            }}>
              {t('catalog.addStock')}
            </Button>
          ) : null}
          {owner ? <RowActions onEdit={() => openEdit(row)} /> : null}
          {owner ? (
            <Button size="sm" variant="secondary" onClick={() => setStatusTarget(row)}>
              {row.active ? t('catalog.deactivate') : t('catalog.activate')}
            </Button>
          ) : null}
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
          <>
            <Button
              variant="secondary"
              onClick={() => setScanOpen(true)}
            >
              <ScanLine size={16} />
              {t('catalog.scan')}
            </Button>
            <Button onClick={() => openCreate()}>
              <Plus size={16} />
              {t('crud.add')}
            </Button>
          </>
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
          {categories.map((item) => (
            <option key={item} value={item}>{categoryLabel(item, t)}</option>
          ))}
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
          {owner ? <CapitalCard products={data} /> : null}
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
        <form className="grid gap-3" onSubmit={handleSubmit(onSubmit)}>
          <div className="flex items-center gap-3">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-primary-soft">
              {photoValue ? (
                <img src={photoValue} alt="" className="h-full w-full object-cover" />
              ) : (
                <Camera size={22} className="text-muted" />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-11 cursor-pointer items-center rounded-full bg-white/80 px-4 text-sm font-semibold text-ink">
                {t('catalog.takePhoto')}
                <input className="hidden" type="file" accept="image/*" capture="environment" onChange={onPhotoChange} />
              </label>
              {photoValue ? (
                <Button variant="ghost" onClick={() => setValue('photo', '')}>{t('catalog.removePhoto')}</Button>
              ) : null}
            </div>
          </div>

          <Input label={t('crud.name')} error={errors.name?.message} {...register('name')} />
          <Input
            label={t('crud.category')}
            placeholder={t('catalog.categoryPlaceholder')}
            autoComplete="off"
            error={errors.category?.message}
            {...register('category')}
          />
          {owner || !editing ? (
            <Input
              label={t('crud.purchasePrice')}
              type="number"
              step="0.001"
              hint={editing?.purchasePricePending ? t('catalog.purchasePricePending') : (!owner ? t('catalog.purchasePriceOptional') : undefined)}
              error={errors.purchasePrice?.message}
              {...register('purchasePrice')}
            />
          ) : null}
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
          <fieldset className="grid gap-2 rounded-2xl border border-line p-3">
            <legend className="px-1 text-sm font-semibold">{t('catalog.supplierOptional')}</legend>
            {suppliers.length ? (
              <div className="grid max-h-36 gap-1 overflow-y-auto sm:grid-cols-2">
                {suppliers.map((supplier) => (
                  <label key={supplier.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white/70 px-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={supplierId === supplier.id && !newSupplierName.trim()}
                      onChange={() => {
                        setNewSupplierName('')
                        setSupplierId((current) => (current === supplier.id ? '' : supplier.id))
                      }}
                    />
                    {supplier.name}
                  </label>
                ))}
              </div>
            ) : null}
            <Input
              label={t('catalog.newSupplierName')}
              autoComplete="off"
              value={newSupplierName}
              onChange={(event) => {
                setNewSupplierName(event.target.value)
                if (event.target.value.trim()) setSupplierId('')
              }}
            />
            <button
              type="button"
              className="text-start text-sm font-semibold text-primary"
              onClick={() => setSupplierDetailsOpen((value) => !value)}
            >
              {t('catalog.supplierDetails')}
            </button>
            {supplierDetailsOpen ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label={t('crud.phone')} value={newSupplierPhone} onChange={(event) => setNewSupplierPhone(event.target.value)} />
                <Input label={t('catalog.supplierAddress')} value={newSupplierAddress} onChange={(event) => setNewSupplierAddress(event.target.value)} />
                <Input label={t('crud.notes')} value={newSupplierNotes} onChange={(event) => setNewSupplierNotes(event.target.value)} />
              </div>
            ) : null}
          </fieldset>

          <button
            type="button"
            className="text-start text-sm font-semibold text-primary"
            onClick={() => setShowDetails((value) => !value)}
          >
            {t('catalog.moreDetails')}
          </button>

          {showDetails ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label={t('catalog.code')} error={errors.sku?.message} {...register('sku')} />
              <Input label={t('catalog.reference')} error={errors.reference?.message} {...register('reference')} />
              <Input label={t('catalog.barcode')} {...register('barcode')} />
              {editing?.imeiTracked ? null : (
                <Input label={t('catalog.imei')} hint={t('catalog.imeiHint')} {...register('imei')} />
              )}
              <Input label={t('crud.brand')} {...register('brand')} />
              <Input label={t('catalog.model')} {...register('model')} />
              <Select label={t('catalog.condition')} {...register('condition')}>
                <option value="new">{t('catalog.new')}</option>
                <option value="used">{t('catalog.used')}</option>
              </Select>
              <Input label={t('catalog.color')} {...register('color')} />
              <Input label={t('catalog.capacity')} {...register('capacity')} />
              <Input label={t('catalog.warranty')} {...register('warranty')} />
              <Input label={t('catalog.purchaseDate')} type="date" {...register('purchaseDate')} />
              <Input label={t('crud.minQuantity')} type="number" error={errors.minQuantity?.message} {...register('minQuantity')} />
            </div>
          ) : null}
        </form>
      </Modal>

      <BarcodeScanner open={scanOpen} onClose={() => setScanOpen(false)} onDetected={applyScannedCode} />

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
            { key: 'userName', label: t('catalog.user') },
          ]}
          rows={historyRows}
          emptyTitle={t('catalog.noMovements')}
          emptyDescription={t('catalog.noMovementsHint')}
        />
      </Modal>

      <Modal
        open={Boolean(stockProduct)}
        title={t('catalog.addStockTitle')}
        onClose={() => setStockProduct(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setStockProduct(null)}>{t('header.cancel')}</Button>
            <Button
              disabled={stockSaving}
              onClick={async () => {
                const quantity = Math.max(1, Number(stockQty) || 1)
                setStockSaving(true)
                try {
                  await addProductStock({
                    productId: stockProduct.id,
                    quantity,
                    imeis: stockProduct.imeiTracked ? stockImeis.map((item) => item.trim()) : undefined,
                  })
                  toast.success(t('catalog.stockAdded'))
                  setStockProduct(null)
                  reload()
                } catch (err) {
                  toast.error(getApiErrorMessage(err, t('common.error')))
                } finally {
                  setStockSaving(false)
                }
              }}
            >
              {stockSaving ? t('crud.saving') : t('crud.save')}
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-muted">{stockProduct?.name}</p>
        <Input
          label={t('crud.quantity')}
          type="number"
          min="1"
          value={stockQty}
          onChange={(event) => {
            const next = Math.max(1, Number(event.target.value) || 1)
            setStockQty(next)
            setStockImeis((current) => Array.from({ length: next }, (_, index) => current[index] || ''))
          }}
        />
        {stockProduct?.imeiTracked ? (
          <div className="mt-3 grid gap-3">
            {stockImeis.map((value, index) => (
              <Input
                key={`imei-${index}`}
                label={`${t('catalog.imeiUnit')} ${index + 1}`}
                value={value}
                onChange={(event) => setStockImeis((current) => current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
              />
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

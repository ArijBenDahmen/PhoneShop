import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, Eye, History, Package, Pencil, Plus, Power, ScanLine } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductArt from '../../components/ProductArt'
import { productKind } from '../../utils/productLook'
import ProductThumb from '../../components/ProductThumb'
import StatStrip from '../../components/ui/StatStrip'
import EmptyState from '../../components/ui/EmptyState'
import { stockCapital } from '../../utils/capital'
import BarcodeScanner from '../../components/BarcodeScanner'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import Pagination from '../../components/ui/Pagination'
import { useScanner } from '../../hooks/useScanner'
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
import AddStockModal from './AddStockModal'
import { LOW_STOCK_THRESHOLD } from '../../utils/calculations'
import { formatCurrency, formatDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { categoryLabel, movementReasonLabel, movementSourceLabel, stockStatusKey } from '../../utils/catalog'
import { filterRows } from '../shared/filterRows'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

const PAGE_SIZE = 8
const collator = new Intl.Collator(undefined, { numeric: true })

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
  minQuantity: LOW_STOCK_THRESHOLD,
  photo: '',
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
  const [query, setQuery] = useState('')
  const filterQuery = useDeferredValue(query)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const suppliersQuery = useAsync(() => open ? getProductSuppliers() : null, [open])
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

  const suppliers = suppliersQuery.data || []

  const schema = useMemo(
    () =>
      z
        .object({
          sku: z.string().optional(),
          reference: z.string().optional(),
          barcode: z.string().optional(),
          imei: z.string().optional(),
          name: z.string().trim().min(1, t('crud.required')),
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
          minQuantity: z.coerce.number()
            .int(t('catalog.quantityInvalid'))
            .min(LOW_STOCK_THRESHOLD, t('catalog.thresholdInvalid', { min: LOW_STOCK_THRESHOLD })),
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
  const barcodeValue = watch('barcode')
  const look = { name: watch('name'), category: watch('category'), color: watch('color') }
  const resetSupplierFields = (product = null) => {
    setSupplierId(product?.supplierId || '')
    setNewSupplierName('')
    setSupplierDetailsOpen(false)
    setNewSupplierPhone('')
    setNewSupplierAddress('')
    setNewSupplierNotes('')
  }

  const sortedProducts = useMemo(
    () => [...(data || [])].sort((a, b) => collator.compare(a.name, b.name)),
    [data],
  )
  const filtered = useMemo(
    () => filterRows(sortedProducts, filterQuery, ['name', 'sku', 'reference', 'barcode', 'imei', 'imeis', 'brand', 'model', 'category']),
    [sortedProducts, filterQuery],
  )

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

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
        const product = result.product
        setValue('name', product.name || '')
        setValue('category', categoryLabel(product.category, t))
        setValue('salePrice', product.salePrice ?? '')
        if (owner && product.purchasePrice != null && !product.purchasePricePending) {
          setValue('purchasePrice', product.purchasePrice)
        }
        setValue('barcode', product.barcode || (looksLikeImei(code) ? '' : code))
        setValue('imei', product.imei || (looksLikeImei(code) ? code : ''))
        setValue('brand', product.brand || '')
        setValue('model', product.model || '')
        setValue('reference', product.reference || '')
        setValue('photo', product.photo || '')
        setShowDetails(true)
        toast.success(t('catalog.scanFound'))
        return
      }
      if (looksLikeImei(code)) setValue('imei', code)
      else setValue('barcode', code)
      setShowDetails(true)
      toast.success(t('catalog.scanFilled'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  useScanner((code) => {
    if (open) applyScannedCode(code)
    else {
      setQuery(code)
      setPage(1)
    }
  }, !scanOpen && !stockProduct && !statusTarget && !historyProduct)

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
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const submitProduct = handleSubmit(onSubmit, (invalid) => {
    if (invalid.minQuantity) setShowDetails(true)
  })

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

  const money = (value) => formatCurrency(value, i18n.language)
  const { capital, low, out } = useMemo(() => ({
    capital: owner ? stockCapital(data || []) : null,
    low: data?.filter((row) => row.stockStatus === 'low').length,
    out: data?.filter((row) => row.stockStatus === 'out').length,
  }), [data, owner])
  const stats = [
    { label: t('pages.products.title'), value: data?.length },
    ...(owner ? [{ label: t('report.capital'), value: money(capital.total) }] : []),
    { label: t('status.low'), value: low },
    { label: t('status.out'), value: out },
  ]
  const cell = (label, value, className = 'sm:w-28') => (
    <div className={`border-s border-line ps-3 max-sm:min-w-0 max-sm:ps-2 max-sm:[overflow-wrap:anywhere] ${className}`}>
      <p className="text-[11px] text-muted">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-ink">{value}</div>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={t('pages.products.title')}
        actions={
          <Button onClick={() => openCreate()}>
            <Plus size={16} />
            {t('crud.add')}
          </Button>
        }
      />

      {data ? <StatStrip title={t('catalog.myStock')} items={stats} /> : null}
      {owner && capital.missing ? <p className="pt-2 text-xs text-warning">{t('report.capitalMissing', { total: capital.missing })}</p> : null}

      <div className="py-3">
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
          aria-label={t('catalog.searchProducts')}
          placeholder={t('catalog.searchProducts')}
        />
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
        <>
          {!rows.length ? (
            <EmptyState icon={Package} title={t('pages.products.emptyTitle')} description={t('pages.products.emptyDescription')} />
          ) : (
            <ul className="card px-3 sm:px-4">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-3 last:border-b-0 xl:flex-nowrap">
                  <ProductThumb product={row} />
                  <Link to={`/products/${row.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{row.name}</p>
                    <p className="truncate text-xs text-muted">
                      {[categoryLabel(row.category, t), [row.brand, row.model].filter(Boolean).join(' '), row.sku].filter(Boolean).join(' · ')}
                    </p>
                    {!row.active ? <Badge tone="inactive">{t('status.inactive')}</Badge> : null}
                  </Link>
                  <div className="grid w-full grid-cols-2 gap-y-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-x-3">
                    {owner
                      ? cell(t('crud.purchasePrice'), row.purchasePricePending
                        ? <span className="text-warning">{t('catalog.purchasePricePending')}</span>
                        : money(row.purchasePrice), 'max-sm:border-s-0 max-sm:ps-0 max-sm:pe-3 sm:w-28')
                      : null}
                    {cell(t('crud.salePrice'), money(row.salePrice), 'max-sm:me-3 sm:w-28')}
                    {cell(t('crud.quantity'), row.quantity, 'max-sm:me-3 sm:w-16')}
                    {cell(t('table.status'), <Badge tone={statusTone[row.stockStatus]}>{t(`status.${stockStatusKey(row.stockStatus)}`)}</Badge>, 'sm:w-24')}
                  </div>
                  <div className="ms-auto flex items-center gap-1">
                    {owner ? (
                      <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={() => setStockProduct(row)}>
                        {t('catalog.addStock')}
                      </Button>
                    ) : null}
                    {owner ? (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label={t('crud.edit')} title={t('crud.edit')}>
                        <Pencil size={16} />
                      </Button>
                    ) : null}
                    <Button variant="ghost" size="icon" onClick={() => navigate(`/products/${row.id}`)} aria-label={t('catalog.view')} title={t('catalog.view')}>
                      <Eye size={16} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => openHistory(row)} aria-label={t('catalog.history')} title={t('catalog.history')}>
                      <History size={16} />
                    </Button>
                    {owner ? (
                      <Button variant="ghost" size="icon" onClick={() => setStatusTarget(row)} aria-label={row.active ? t('catalog.deactivate') : t('catalog.activate')} title={row.active ? t('catalog.deactivate') : t('catalog.activate')}>
                        <Power size={16} />
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={open}
        title={editing ? t('crud.editProduct') : t('dashboard.newProduct')}
        onClose={() => {
          if (!scanOpen) setOpen(false)
        }}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('header.cancel')}
            </Button>
            <Button onClick={submitProduct} disabled={isSubmitting}>
              {isSubmitting ? t('crud.saving') : t('crud.save')}
            </Button>
          </>
        }
      >
        <form className="grid gap-3" onSubmit={submitProduct}>
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <Button type="button" variant="secondary" onClick={() => setScanOpen(true)}>
              <ScanLine size={16} />
              {t('catalog.scanProduct')}
            </Button>
            <p className="min-w-0 flex-1 text-xs text-muted max-sm:text-center">
              {barcodeValue || imeiValue
                ? t('catalog.scanCode', { code: barcodeValue || imeiValue })
                : t('catalog.scanOptional')}
            </p>
          </div>

          <div className="flex items-start gap-4">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary-soft" title={t('catalog.sticker')}>
              <ProductArt key={productKind(look)} product={look} className="pop h-17 w-17" />
            </span>
            <div className="min-w-0 flex-1">
              <Input label={t('crud.name')} aria-required hint={t('catalog.stickerHint')} error={errors.name?.message} {...register('name')} />
            </div>
          </div>
          <Input
            label={t('crud.category')}
            aria-required
            placeholder={t('catalog.categoryPlaceholder')}
            autoComplete="off"
            error={errors.category?.message}
            {...register('category')}
          />
          <div className="grid gap-3 min-[360px]:grid-cols-2">
            {owner || !editing ? (
              <Input
                label={`${t('crud.purchasePrice')} (${t('common.currency')})`}
                type="number"
                step="0.001"
                hint={editing?.purchasePricePending ? t('catalog.purchasePricePending') : (!owner ? t('catalog.purchasePriceOptional') : undefined)}
                error={errors.purchasePrice?.message}
                {...register('purchasePrice')}
              />
            ) : null}
            <Input
              label={`${t('crud.salePrice')} (${t('common.currency')})`}
              type="number"
              step="0.001"
              error={errors.salePrice?.message}
              {...register('salePrice')}
            />
          </div>
          <Input
            label={t('crud.quantity')}
            type="number"
            min="0"
            max={imeiValue?.trim() ? 1 : undefined}
            error={errors.quantity?.message}
            {...register('quantity')}
          />
          <details className="group min-w-0 border-y border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold">
              <span>{t('catalog.supplierOptional')}</span>
              <span className="min-w-0 flex-1 truncate text-end text-muted">{newSupplierName || suppliers.find((supplier) => supplier.id === supplierId)?.name}</span>
              <ChevronDown size={16} className="shrink-0 group-open:rotate-180" />
            </summary>
            <div className="grid gap-2 pb-3">
              {suppliersQuery.loading ? <p role="status" className="text-sm text-muted">{t('common.loading')}</p> : null}
              {suppliersQuery.error ? <Button variant="secondary" onClick={suppliersQuery.reload}>{t('common.retry')}</Button> : null}
              {suppliers.length ? (
                <div className="grid max-h-36 gap-1 overflow-y-auto sm:grid-cols-2">
                  {suppliers.map((supplier) => (
                    <label key={supplier.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-soft px-3 text-sm">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-primary"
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
              {newSupplierName.trim() && (
                <button
                  type="button"
                  className="min-h-11 text-start text-sm font-semibold text-primary"
                  aria-expanded={supplierDetailsOpen}
                  onClick={() => setSupplierDetailsOpen((value) => !value)}
                >
                  {t('catalog.supplierDetails')}
                </button>
              )}
              {newSupplierName.trim() && supplierDetailsOpen ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label={t('crud.phone')} type="tel" dir="ltr" value={newSupplierPhone} onChange={(event) => setNewSupplierPhone(event.target.value)} />
                  <Input label={t('catalog.supplierAddress')} value={newSupplierAddress} onChange={(event) => setNewSupplierAddress(event.target.value)} />
                  <Input label={t('crud.notes')} value={newSupplierNotes} onChange={(event) => setNewSupplierNotes(event.target.value)} />
                </div>
              ) : null}
            </div>
          </details>

          <button
            type="button"
            className="flex min-h-11 items-center justify-between text-start text-sm font-semibold text-primary"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((value) => !value)}
          >
            {t('catalog.moreDetails')}
            <ChevronDown size={16} className={showDetails ? 'rotate-180' : ''} />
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
              <Input label={t('crud.minQuantity')} type="number" min={LOW_STOCK_THRESHOLD} error={errors.minQuantity?.message} {...register('minQuantity')} />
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

      {owner && stockProduct && (
        <AddStockModal product={stockProduct} onClose={() => setStockProduct(null)} onSaved={reload} />
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Package, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import Badge, { statusTone } from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import RowActions from '../../components/ui/RowActions'
import { useAsync } from '../../hooks/useAsync'
import { createProduct, deleteProduct, getProducts, updateProduct } from '../../services/productService'
import { formatCurrency } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

const emptyValues = {
  sku: '',
  name: '',
  category: 'smartphone',
  brand: '',
  purchasePrice: 0,
  salePrice: 0,
  quantity: 0,
  minQuantity: 0,
}

export default function ProductsPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getProducts(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const schema = useMemo(
    () =>
      z.object({
        sku: z.string().min(1, t('crud.required')),
        name: z.string().min(1, t('crud.required')),
        category: z.string().min(1, t('crud.required')),
        brand: z.string().optional(),
        purchasePrice: z.coerce.number().nonnegative(),
        salePrice: z.coerce.number().nonnegative(),
        quantity: z.coerce.number().int().nonnegative(),
        minQuantity: z.coerce.number().int().nonnegative(),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: emptyValues })

  const rows = filterRows(data, query, ['sku', 'name', 'brand', 'category'])

  const openCreate = () => {
    setEditing(null)
    reset(emptyValues)
    setOpen(true)
  }

  const openEdit = (product) => {
    setEditing(product)
    reset({
      sku: product.sku,
      name: product.name,
      category: product.category,
      brand: product.brand || '',
      purchasePrice: product.purchasePrice,
      salePrice: product.salePrice,
      quantity: product.quantity,
      minQuantity: product.minQuantity,
    })
    setOpen(true)
  }

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await updateProduct(editing.id, values)
        toast.success(t('crud.updated'))
      } else {
        await createProduct(values)
        toast.success(t('crud.created'))
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const onDelete = async () => {
    try {
      await deleteProduct(deleting.id)
      toast.success(t('crud.deleted'))
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'sku', label: t('crud.sku') },
    { key: 'name', label: t('crud.name') },
    { key: 'brand', label: t('crud.brand') },
    {
      key: 'salePrice',
      label: t('crud.salePrice'),
      render: (row) => formatCurrency(row.salePrice, i18n.language),
    },
    { key: 'quantity', label: t('crud.quantity') },
    {
      key: 'stockStatus',
      label: t('table.status'),
      render: (row) => <Badge tone={statusTone[row.stockStatus]}>{t(`status.${row.stockStatus}`)}</Badge>,
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => <RowActions onEdit={() => openEdit(row)} onDelete={() => setDeleting(row)} />,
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
          emptyIcon={Package}
          emptyTitle={t('pages.products.emptyTitle')}
          emptyDescription={t('pages.products.emptyDescription')}
        />
      )}

      <Modal
        open={open}
        title={editing ? t('crud.edit') : t('crud.add')}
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
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <Input label={t('crud.sku')} error={errors.sku?.message} {...register('sku')} />
          <Input label={t('crud.name')} error={errors.name?.message} {...register('name')} />
          <Select label={t('crud.category')} {...register('category')}>
            <option value="smartphone">{t('crud.smartphone')}</option>
            <option value="accessory">{t('crud.accessory')}</option>
          </Select>
          <Input label={t('crud.brand')} {...register('brand')} />
          <Input label={t('crud.purchasePrice')} type="number" step="0.001" {...register('purchasePrice')} />
          <Input label={t('crud.salePrice')} type="number" step="0.001" {...register('salePrice')} />
          <Input label={t('crud.quantity')} type="number" {...register('quantity')} />
          <Input label={t('crud.minQuantity')} type="number" {...register('minQuantity')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('crud.confirmDeleteTitle')}
        message={t('crud.confirmDeleteMessage')}
        confirmLabel={t('crud.delete')}
        tone="danger"
        onConfirm={onDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

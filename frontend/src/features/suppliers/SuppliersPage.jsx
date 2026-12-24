import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import Skeleton from '../../components/ui/Skeleton'
import RowActions from '../../components/ui/RowActions'
import { useAsync } from '../../hooks/useAsync'
import { createSupplier, deleteSupplier, getSuppliers, updateSupplier } from '../../services/supplierService'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

const emptyValues = { name: '', phone: '', city: '', email: '', notes: '' }

export default function SuppliersPage() {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getSuppliers(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('crud.required')),
        phone: z.string().optional(),
        city: z.string().optional(),
        email: z.string().optional(),
        notes: z.string().optional(),
      }),
    [t],
  )

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  })

  const rows = filterRows(data, query, ['name', 'phone', 'city'])

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await updateSupplier(editing.id, values)
        toast.success(t('crud.updated'))
      } else {
        await createSupplier(values)
        toast.success(t('crud.created'))
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'name', label: t('crud.name') },
    { key: 'phone', label: t('crud.phone') },
    { key: 'city', label: t('crud.city') },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <RowActions
          onEdit={() => {
            setEditing(row)
            reset({
              name: row.name || '',
              phone: row.phone || '',
              city: row.city || '',
              email: row.email || '',
              notes: row.notes || '',
            })
            setOpen(true)
          }}
          onDelete={() => setDeleting(row)}
        />
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('pages.suppliers.title')}
        subtitle={t('pages.suppliers.subtitle')}
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              reset(emptyValues)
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
        <DataTable columns={columns} rows={rows} emptyIcon={Truck} emptyTitle={t('pages.suppliers.emptyTitle')} emptyDescription={t('pages.suppliers.emptyDescription')} />
      )}

      <Modal
        open={open}
        title={editing ? t('crud.edit') : t('crud.add')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('header.cancel')}</Button>
            <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>{isSubmitting ? t('crud.saving') : t('crud.save')}</Button>
          </>
        }
      >
        <form className="grid gap-3" onSubmit={handleSubmit(onSubmit)}>
          <Input label={t('crud.name')} error={errors.name?.message} {...register('name')} />
          <Input label={t('crud.phone')} {...register('phone')} />
          <Input label={t('crud.city')} {...register('city')} />
          <Input label={t('crud.email')} {...register('email')} />
          <Input label={t('crud.notes')} {...register('notes')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('crud.confirmDeleteTitle')}
        message={t('crud.confirmDeleteMessage')}
        confirmLabel={t('crud.delete')}
        tone="danger"
        onConfirm={async () => {
          try {
            await deleteSupplier(deleting.id)
            toast.success(t('crud.deleted'))
            setDeleting(null)
            reload()
          } catch (err) {
            toast.error(getApiErrorMessage(err, t('common.error')))
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import Skeleton from '../../components/ui/Skeleton'
import RowActions from '../../components/ui/RowActions'
import { useAsync } from '../../hooks/useAsync'
import { createExpense, deleteExpense, getExpenses, updateExpense } from '../../services/expenseService'
import { formatCurrency, formatDate, toInputDate } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

const categories = ['rent', 'utilities', 'salary', 'supplies', 'marketing']

export default function ExpensesPage() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getExpenses(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const schema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('crud.required')),
        category: z.string().min(1, t('crud.required')),
        amount: z.coerce.number().positive(),
        date: z.string().min(1, t('crud.required')),
      }),
    [t],
  )

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { label: '', category: 'utilities', amount: 0, date: toInputDate(new Date()) },
  })

  const rows = filterRows(data, query, ['label', 'category'])

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await updateExpense(editing.id, values)
        toast.success(t('crud.updated'))
      } else {
        await createExpense(values)
        toast.success(t('crud.created'))
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'label', label: t('crud.label') },
    {
      key: 'category',
      label: t('crud.category'),
      render: (row) => t(`crud.${row.category}`, { defaultValue: row.category }),
    },
    {
      key: 'amount',
      label: t('crud.amount'),
      render: (row) => formatCurrency(row.amount, i18n.language),
    },
    {
      key: 'date',
      label: t('table.date'),
      render: (row) => formatDate(row.date, i18n.language),
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <RowActions
          onEdit={() => {
            setEditing(row)
            reset({ label: row.label, category: row.category, amount: row.amount, date: row.date })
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
        title={t('pages.expenses.title')}
        subtitle={t('pages.expenses.subtitle')}
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              reset({ label: '', category: 'utilities', amount: 0, date: toInputDate(new Date()) })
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
        <DataTable columns={columns} rows={rows} emptyIcon={Wallet} emptyTitle={t('pages.expenses.emptyTitle')} emptyDescription={t('pages.expenses.emptyDescription')} />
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
          <Input label={t('crud.label')} error={errors.label?.message} {...register('label')} />
          <Select label={t('crud.category')} {...register('category')}>
            {categories.map((category) => (
              <option key={category} value={category}>{t(`crud.${category}`)}</option>
            ))}
          </Select>
          <Input label={t('crud.amount')} type="number" step="0.001" {...register('amount')} />
          <Input label={t('table.date')} type="date" {...register('date')} />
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
            await deleteExpense(deleting.id)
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

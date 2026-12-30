import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Wrench } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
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
import RowActions from '../../components/ui/RowActions'
import { useAsync } from '../../hooks/useAsync'
import { createRepair, getRepairs, updateRepair } from '../../services/repairService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { repairAmount } from '../../utils/calculations'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

const statuses = ['pending', 'in_progress', 'ready', 'delivered', 'cancelled']

const emptyValues = { clientName: '', clientPhone: '', device: '', issue: '', status: 'pending', estimatedCost: 0 }

function contactChanged(repair, values) {
  if (!repair) return true
  return values.clientName.trim() !== (repair.clientName || '').trim()
    || values.clientPhone.trim() !== (repair.clientPhone || '').trim()
}

export default function RepairsPage() {
  const { t, i18n } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, loading, error, reload } = useAsync(() => getRepairs(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const rows = filterRows(data, query, ['reference', 'clientName', 'clientPhone', 'device', 'issue', 'status'])

  const schema = useMemo(
    () =>
      z.object({
        clientName: z.string().trim().min(1, t('crud.required')),
        clientPhone: z.string().trim(),
        device: z.string().min(1, t('crud.required')),
        issue: z.string().min(1, t('crud.required')),
        status: z.string().min(1),
        estimatedCost: z.coerce.number().nonnegative(),
      }).superRefine((values, ctx) => {
        // une ancienne réparation sans numéro reste modifiable
        if (contactChanged(editing, values) && values.clientPhone.replace(/\D/g, '').length < 8) {
          ctx.addIssue({ code: 'custom', path: ['clientPhone'], message: t('crud.phoneInvalid') })
        }
      }),
    [editing, t],
  )

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    setEditing(null)
    reset(emptyValues)
    setOpen(true)
    setSearchParams({}, { replace: true })
  }, [reset, searchParams, setSearchParams])

  const onSubmit = async (values) => {
    try {
      if (editing) {
        const { clientName, clientPhone, ...rest } = values
        await updateRepair(editing.id, contactChanged(editing, values) ? { ...rest, clientName, clientPhone } : rest)
        toast.success(t('crud.updated'))
      } else {
        await createRepair(values)
        toast.success(t('crud.created'))
      }
      setOpen(false)
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const columns = [
    { key: 'reference', label: t('table.reference') },
    { key: 'device', label: t('table.device') },
    {
      key: 'clientName',
      label: t('table.client'),
      render: (row) => (
        <span className="inline-flex flex-col">
          <span>{row.clientName}</span>
          {row.clientPhone ? <span dir="ltr" className="self-start text-xs text-muted">{row.clientPhone}</span> : null}
        </span>
      ),
    },
    { key: 'issue', label: t('table.issue') },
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
      key: 'amount',
      label: t('table.price'),
      render: (row) => formatCurrency(repairAmount(row), i18n.language),
    },
    {
      key: 'actions',
      label: t('crud.actions'),
      render: (row) => (
        <RowActions
          onEdit={() => {
            setEditing(row)
            reset({
              clientName: row.clientName || '',
              clientPhone: row.clientPhone || '',
              device: row.device,
              issue: row.issue,
              status: row.status,
              estimatedCost: row.estimatedCost,
            })
            setOpen(true)
          }}
        />
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('pages.repairs.title')}
        subtitle={t('pages.repairs.subtitle')}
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
        <DataTable columns={columns} rows={rows} emptyIcon={Wrench} emptyTitle={t('pages.repairs.emptyTitle')} emptyDescription={t('pages.repairs.emptyDescription')} />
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
          <Input label={t('crud.clientName')} autoComplete="off" error={errors.clientName?.message} {...register('clientName')} />
          <Input label={t('crud.clientPhone')} type="tel" autoComplete="off" error={errors.clientPhone?.message} {...register('clientPhone')} />
          <Input label={t('crud.device')} error={errors.device?.message} {...register('device')} />
          <Input label={t('crud.issue')} error={errors.issue?.message} {...register('issue')} />
          <Select label={t('table.status')} {...register('status')}>
            {statuses.map((status) => (
              <option key={status} value={status}>{t(`status.${status}`)}</option>
            ))}
          </Select>
          <Input label={t('crud.estimatedCost')} type="number" step="0.001" {...register('estimatedCost')} />
        </form>
      </Modal>
    </div>
  )
}

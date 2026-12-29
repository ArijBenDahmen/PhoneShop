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
import { getClients } from '../../services/clientService'
import { formatCurrency, formatDateTime } from '../../utils/format'
import { repairAmount } from '../../utils/calculations'
import { getApiErrorMessage } from '../../utils/apiError'
import { filterRows } from '../shared/filterRows'

const statuses = ['pending', 'in_progress', 'ready', 'delivered', 'cancelled']

export default function RepairsPage() {
  const { t, i18n } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, loading, error, reload } = useAsync(() => getRepairs(), [])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [clients, setClients] = useState([])
  const [clientsReady, setClientsReady] = useState(false)
  const rows = filterRows(data, query, ['reference', 'clientName', 'device', 'issue', 'status'])

  const schema = useMemo(
    () =>
      z.object({
        clientId: z.string().min(1, t('crud.required')),
        device: z.string().min(1, t('crud.required')),
        issue: z.string().min(1, t('crud.required')),
        status: z.string().min(1),
        estimatedCost: z.coerce.number().nonnegative(),
      }),
    [t],
  )

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { clientId: '', device: '', issue: '', status: 'pending', estimatedCost: 0 },
  })

  useEffect(() => {
    getClients()
      .then(setClients)
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.error'))))
      .finally(() => setClientsReady(true))
  }, [t])

  useEffect(() => {
    if (searchParams.get('new') !== '1' || !clientsReady) return
    if (!clients.length) {
      toast.error(t('crud.needClient'))
      setSearchParams({}, { replace: true })
      return
    }
    setEditing(null)
    reset({ clientId: clients[0]?.id || '', device: '', issue: '', status: 'pending', estimatedCost: 0 })
    setOpen(true)
    setSearchParams({}, { replace: true })
  }, [clients, clientsReady, reset, searchParams, setSearchParams, t])

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await updateRepair(editing.id, values)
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
    { key: 'clientName', label: t('table.client') },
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
              clientId: row.clientId || '',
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
              if (!clients.length) {
                toast.error(t('crud.needClient'))
                return
              }
              setEditing(null)
              reset({ clientId: clients[0]?.id || '', device: '', issue: '', status: 'pending', estimatedCost: 0 })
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
          <Select label={t('crud.client')} error={errors.clientId?.message} {...register('clientId')}>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </Select>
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

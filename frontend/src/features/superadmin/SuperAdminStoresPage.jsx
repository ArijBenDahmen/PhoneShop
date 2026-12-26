import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Store } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Badge from '../../components/ui/Badge'
import Skeleton from '../../components/ui/Skeleton'
import EmptyState from '../../components/ui/EmptyState'
import { useAsync } from '../../hooks/useAsync'
import {
  createSuperAdminStore,
  createSuperAdminStoreUser,
  deleteSuperAdminStore,
  exportSuperAdminStore,
  extendSuperAdminStore,
  getSuperAdminStoreUsers,
  getSuperAdminStores,
  reactivateSuperAdminStore,
  resetSuperAdminStorePassword,
  suspendSuperAdminStore,
  updateSuperAdminStore,
} from '../../services/superadminService'
import { formatDate, formatDateTime } from '../../utils/format'
import { getApiErrorMessage } from '../../utils/apiError'

const emptyForm = {
  name: '',
  city: '',
  phone: '',
  adminName: '',
  temporaryPassword: '',
  subscriptionEndsAt: '',
}

export default function SuperAdminStoresPage() {
  const { t, i18n } = useTranslation()
  const [query, setQuery] = useState('')
  const { data, loading, error, reload } = useAsync(() => getSuperAdminStores(query), [query])
  const [createOpen, setCreateOpen] = useState(false)
  const [editStore, setEditStore] = useState(null)
  const [resetStore, setResetStore] = useState(null)
  const [extendStore, setExtendStore] = useState(null)
  const [deleteStore, setDeleteStore] = useState(null)
  const [usersStore, setUsersStore] = useState(null)
  const [storeUsers, setStoreUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [confirmName, setConfirmName] = useState('')
  const [busy, setBusy] = useState(false)

  const openUsers = async (store) => {
    setUsersStore(store)
    setForm({ ...emptyForm, adminName: '', temporaryPassword: '' })
    setUsersLoading(true)
    try {
      setStoreUsers(await getSuperAdminStoreUsers(store.id))
    } catch (err) {
      setStoreUsers([])
      toast.error(getApiErrorMessage(err, t('common.error')))
    } finally {
      setUsersLoading(false)
    }
  }

  const rows = data || []

  const openCreate = () => {
    setForm(emptyForm)
    setCreateOpen(true)
  }

  const run = async (action, successKey) => {
    setBusy(true)
    try {
      await action()
      toast.success(t(successKey))
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    } finally {
      setBusy(false)
    }
  }

  const downloadExport = async (store) => {
    try {
      const payload = await exportSuperAdminStore(store.id)
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${store.name}-export.json`
      link.click()
      URL.revokeObjectURL(url)
      toast.success(t('superadmin.exported'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const statusLabel = (row) => {
    if (row.status === 'suspended') return t('superadmin.suspended')
    if (row.expired) return t('superadmin.expired')
    return t('superadmin.active')
  }

  const statusTone = (row) => {
    if (row.status === 'suspended') return 'danger'
    if (row.expired) return 'warning'
    return 'success'
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('superadmin.stores')}
        subtitle={t('superadmin.storesSubtitle')}
        actions={<Button onClick={openCreate}>{t('superadmin.newStore')}</Button>}
      />
      <Input
        label={t('superadmin.search')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('superadmin.searchPlaceholder')}
      />
      {loading ? (
        <Skeleton className="h-40" />
      ) : error ? (
        <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>
            {t('common.retry')}
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Store} title={t('superadmin.emptyTitle')} description={t('superadmin.emptyDescription')} />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <article
              key={row.id}
              className="rounded-[28px] border border-white/70 bg-surface/90 p-4 shadow-[0_16px_40px_rgba(28,20,16,0.05)] sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">{row.name}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {row.city || t('superadmin.missing')}
                    {' · '}
                    {row.phone || t('superadmin.missing')}
                  </p>
                </div>
                <Badge tone={statusTone(row)}>{statusLabel(row)}</Badge>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted">{t('superadmin.admin')}</dt>
                  <dd className="mt-1 text-sm text-ink">{row.adminName || t('superadmin.missing')}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">{t('superadmin.subscriptionEndsAt')}</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {row.subscriptionEndsAt ? formatDate(row.subscriptionEndsAt, i18n.language) : t('superadmin.missing')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">{t('superadmin.lastLogin')}</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {row.lastLoginAt ? formatDateTime(row.lastLoginAt, i18n.language) : t('superadmin.never')}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditStore(row)
                    setForm({ ...emptyForm, name: row.name, city: row.city, phone: row.phone })
                  }}
                >
                  {t('crud.edit')}
                </Button>
                {row.status === 'suspended' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => run(() => reactivateSuperAdminStore(row.id), 'superadmin.reactivated')}
                  >
                    {t('superadmin.reactivate')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => run(() => suspendSuperAdminStore(row.id), 'superadmin.suspendedOk')}
                  >
                    {t('superadmin.suspend')}
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => openUsers(row)}>
                  {t('superadmin.users')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setResetStore(row)
                    setForm({ ...emptyForm, temporaryPassword: '' })
                  }}
                >
                  {t('superadmin.resetPassword')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setExtendStore(row)
                    setForm({ ...emptyForm, subscriptionEndsAt: row.subscriptionEndsAt })
                  }}
                >
                  {t('superadmin.extend')}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => downloadExport(row)}>
                  {t('superadmin.export')}
                </Button>
                {row.status === 'suspended' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setDeleteStore(row)
                      setConfirmName('')
                    }}
                  >
                    {t('crud.delete')}
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        title={t('superadmin.newStore')}
        onClose={() => setCreateOpen(false)}
        footer={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await createSuperAdminStore(form)
                setCreateOpen(false)
              }, 'superadmin.created')
            }
          >
            {t('crud.save')}
          </Button>
        }
      >
        <div className="space-y-3">
          <Input label={t('superadmin.name')} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <Input label={t('superadmin.city')} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
          <Input label={t('superadmin.phone')} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          <Input label={t('superadmin.admin')} value={form.adminName} onChange={(event) => setForm({ ...form, adminName: event.target.value })} />
          <Input
            label={t('superadmin.temporaryPassword')}
            type="password"
            value={form.temporaryPassword}
            onChange={(event) => setForm({ ...form, temporaryPassword: event.target.value })}
          />
          <Input
            label={t('superadmin.subscriptionEndsAt')}
            type="date"
            value={form.subscriptionEndsAt}
            onChange={(event) => setForm({ ...form, subscriptionEndsAt: event.target.value })}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(editStore)}
        title={t('crud.edit')}
        onClose={() => setEditStore(null)}
        footer={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await updateSuperAdminStore(editStore.id, { name: form.name, city: form.city, phone: form.phone })
                setEditStore(null)
              }, 'crud.updated')
            }
          >
            {t('crud.save')}
          </Button>
        }
      >
        <div className="space-y-3">
          <Input label={t('superadmin.name')} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <Input label={t('superadmin.city')} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
          <Input label={t('superadmin.phone')} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </div>
      </Modal>

      <Modal
        open={Boolean(usersStore)}
        title={t('superadmin.usersTitle')}
        onClose={() => setUsersStore(null)}
        footer={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await createSuperAdminStoreUser(usersStore.id, {
                  name: form.adminName,
                  temporaryPassword: form.temporaryPassword,
                })
                setForm({ ...emptyForm, adminName: '', temporaryPassword: '' })
                setStoreUsers(await getSuperAdminStoreUsers(usersStore.id))
              }, 'superadmin.userCreated')
            }
          >
            {t('superadmin.addUser')}
          </Button>
        }
      >
        <p className="text-sm text-muted">{t('superadmin.usersHint')}</p>
        {usersLoading ? (
          <Skeleton className="mt-3 h-20" />
        ) : storeUsers.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t('superadmin.noUsers')}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {storeUsers.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 text-sm">
                <span>{item.name}</span>
                <span className="text-muted">{t(`auth.role.${item.role === 'staff' ? 'staff' : 'owner'}`)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 space-y-3">
          <Input
            label={t('superadmin.name')}
            value={form.adminName}
            onChange={(event) => setForm({ ...form, adminName: event.target.value })}
          />
          <Input
            label={t('superadmin.temporaryPassword')}
            type="password"
            value={form.temporaryPassword}
            onChange={(event) => setForm({ ...form, temporaryPassword: event.target.value })}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(resetStore)}
        title={t('superadmin.resetPassword')}
        onClose={() => setResetStore(null)}
        footer={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await resetSuperAdminStorePassword(resetStore.id, form.temporaryPassword)
                setResetStore(null)
              }, 'superadmin.passwordReset')
            }
          >
            {t('crud.save')}
          </Button>
        }
      >
        <Input
          label={t('superadmin.temporaryPassword')}
          type="password"
          value={form.temporaryPassword}
          onChange={(event) => setForm({ ...form, temporaryPassword: event.target.value })}
        />
      </Modal>

      <Modal
        open={Boolean(extendStore)}
        title={t('superadmin.extend')}
        onClose={() => setExtendStore(null)}
        footer={
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await extendSuperAdminStore(extendStore.id, form.subscriptionEndsAt)
                setExtendStore(null)
              }, 'superadmin.extended')
            }
          >
            {t('crud.save')}
          </Button>
        }
      >
        <Input
          label={t('superadmin.subscriptionEndsAt')}
          type="date"
          value={form.subscriptionEndsAt}
          onChange={(event) => setForm({ ...form, subscriptionEndsAt: event.target.value })}
        />
      </Modal>

      <Modal
        open={Boolean(deleteStore)}
        title={t('superadmin.deleteTitle')}
        onClose={() => setDeleteStore(null)}
        footer={
          <Button
            variant="danger"
            disabled={busy || confirmName.trim() !== deleteStore?.name}
            onClick={() =>
              run(async () => {
                await deleteSuperAdminStore(deleteStore.id, confirmName)
                setDeleteStore(null)
              }, 'crud.deleted')
            }
          >
            {t('superadmin.deleteForever')}
          </Button>
        }
      >
        <p className="text-sm text-muted">{t('superadmin.deleteHint')}</p>
        <div className="mt-3">
          <Button variant="secondary" onClick={() => downloadExport(deleteStore)}>
            {t('superadmin.exportFirst')}
          </Button>
        </div>
        <div className="mt-3">
          <Input
            label={t('superadmin.confirmName')}
            value={confirmName}
            onChange={(event) => setConfirmName(event.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}

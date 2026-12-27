import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Skeleton from '../../components/ui/Skeleton'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Badge from '../../components/ui/Badge'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../app/AuthContext'
import { getSettings, updateSettings } from '../../services/settingsService'
import { getUsers, setUserActive, setUserPassword } from '../../services/userService'
import { getApiErrorMessage } from '../../utils/apiError'
import { isOwner } from '../../utils/permissions'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const { user, updateUser } = useAuth()
  const owner = isOwner(user)
  const { data, loading, error, reload } = useAsync(() => getSettings(), [])
  const usersQuery = useAsync(() => (owner ? getUsers() : Promise.resolve([])), [owner])
  const hydrated = useRef(false)
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { shopName: '', city: '', phone: '', currency: 'TND', language: 'fr' },
  })
  const [statusTarget, setStatusTarget] = useState(null)
  const [passwordTarget, setPasswordTarget] = useState(null)
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (data && !hydrated.current) {
      reset(data)
      hydrated.current = true
    }
  }, [data, reset])

  const onSubmit = async (values) => {
    try {
      const saved = await updateSettings(values)
      reset(saved)
      if (values.language) await i18n.changeLanguage(values.language)
      if (values.shopName) updateUser({ storeName: values.shopName })
      toast.success(t('crud.updated'))
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const confirmStatus = async () => {
    if (!statusTarget) return
    const nextActive = statusTarget.active === false
    try {
      await setUserActive(statusTarget.id, nextActive)
      toast.success(nextActive ? t('auth.employeeReactivated') : t('auth.employeeDeactivated'))
      setStatusTarget(null)
      usersQuery.reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  const savePassword = async () => {
    if (!passwordTarget) return
    if (password.length < 8) {
      toast.error(t('auth.passwordMinStrong'))
      return
    }
    try {
      await setUserPassword(passwordTarget.id, password)
      toast.success(t('auth.employeePasswordChanged'))
      setPasswordTarget(null)
      setPassword('')
      usersQuery.reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('pages.settings.title')} subtitle={t('pages.settings.subtitle')} />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="rounded-[28px] border border-line bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <form className="max-w-xl space-y-3 rounded-[28px] border border-white/70 bg-surface p-5" onSubmit={handleSubmit(onSubmit)}>
          {!owner ? <p className="text-sm text-muted">{t('auth.settingsReadOnly')}</p> : null}
          <Input label={t('crud.shopName')} disabled={!owner} {...register('shopName')} />
          <Input label={t('crud.city')} disabled={!owner} {...register('city')} />
          <Input label={t('crud.phone')} disabled={!owner} {...register('phone')} />
          <Input label={t('common.currency')} disabled={!owner} {...register('currency')} />
          <Select label={t('header.language')} disabled={!owner} {...register('language')}>
            <option value="fr">{t('header.french')}</option>
            <option value="ar">{t('header.arabic')}</option>
          </Select>
          {owner ? (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('crud.saving') : t('crud.save')}
            </Button>
          ) : null}
        </form>
      )}

      {owner ? (
        <section className="max-w-xl space-y-4 rounded-[28px] border border-white/70 bg-surface p-5">
          <div>
            <h2 className="font-display text-xl font-bold">{t('auth.teamTitle')}</h2>
            <p className="mt-1 text-sm text-muted">{t('auth.teamOwnerHint')}</p>
          </div>
          <ul className="space-y-2">
            {(usersQuery.data || []).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2 text-sm">
                <div>
                  <p>{item.name}</p>
                  <p className="text-muted">{t(`auth.role.${item.role === 'staff' ? 'staff' : 'owner'}`)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.active === false ? 'inactive' : 'success'}>
                    {item.active === false ? t('status.inactive') : t('status.active')}
                  </Badge>
                  {item.role === 'staff' ? (
                    <>
                      <Button size="sm" variant="secondary" onClick={() => setStatusTarget(item)}>
                        {item.active === false ? t('auth.reactivateEmployee') : t('auth.deactivateEmployee')}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => { setPasswordTarget(item); setPassword('') }}>
                        {t('auth.changeEmployeePassword')}
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.active === false ? t('auth.reactivateEmployeeTitle') : t('auth.deactivateEmployeeTitle')}
        message={statusTarget?.active === false ? t('auth.reactivateEmployeeMessage') : t('auth.deactivateEmployeeMessage')}
        confirmLabel={statusTarget?.active === false ? t('auth.reactivateEmployee') : t('auth.deactivateEmployee')}
        onConfirm={confirmStatus}
        onClose={() => setStatusTarget(null)}
      />

      <Modal
        open={Boolean(passwordTarget)}
        title={t('auth.changeEmployeePassword')}
        onClose={() => { setPasswordTarget(null); setPassword('') }}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setPasswordTarget(null); setPassword('') }}>{t('header.cancel')}</Button>
            <Button onClick={savePassword}>{t('crud.save')}</Button>
          </>
        }
      >
        <Input
          label={t('auth.newEmployeePassword')}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Modal>
    </div>
  )
}

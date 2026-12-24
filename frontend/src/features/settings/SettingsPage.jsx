import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../app/AuthContext'
import { getSettings, updateSettings } from '../../services/settingsService'
import { createUser, getUsers } from '../../services/userService'
import { getApiErrorMessage } from '../../utils/apiError'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const { user, updateUser } = useAuth()
  const { data, loading, error, reload } = useAsync(() => getSettings(), [])
  const usersQuery = useAsync(() => getUsers(), [])
  const [member, setMember] = useState({ name: '', password: '' })
  const canManageTeam = user?.role === 'owner' || user?.role === 'admin'
  const hydrated = useRef(false)
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { shopName: '', city: '', phone: '', currency: 'TND', language: 'fr' },
  })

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

  const onAddMember = async (event) => {
    event.preventDefault()
    try {
      await createUser(member)
      toast.success(t('auth.memberCreated'))
      setMember({ name: '', password: '' })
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
          <Input label={t('crud.shopName')} {...register('shopName')} />
          <Input label={t('crud.city')} {...register('city')} />
          <Input label={t('crud.phone')} {...register('phone')} />
          <Input label={t('common.currency')} {...register('currency')} />
          <Select label={t('header.language')} {...register('language')}>
            <option value="fr">{t('header.french')}</option>
            <option value="ar">{t('header.arabic')}</option>
          </Select>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('crud.saving') : t('crud.save')}
          </Button>
        </form>
      )}

      <section className="max-w-xl space-y-4 rounded-[28px] border border-white/70 bg-surface p-5">
        <div>
          <h2 className="font-display text-xl font-bold">{t('auth.teamTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{canManageTeam ? t('auth.teamSubtitle') : t('auth.teamReadOnly')}</p>
        </div>
        <ul className="space-y-2">
          {(usersQuery.data || []).map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-2xl bg-white/70 px-3 py-2 text-sm">
              <span>{item.name}</span>
              <span className="text-muted">{t(`auth.role.${item.role === 'staff' ? 'staff' : 'owner'}`)}</span>
            </li>
          ))}
        </ul>
        {canManageTeam ? (
          <form className="grid gap-3" onSubmit={onAddMember}>
            <Input
              label={t('auth.name')}
              value={member.name}
              onChange={(event) => setMember({ ...member, name: event.target.value })}
            />
            <Input
              label={t('auth.password')}
              type="password"
              value={member.password}
              onChange={(event) => setMember({ ...member, password: event.target.value })}
            />
            <Button type="submit">{t('auth.addMember')}</Button>
          </form>
        ) : null}
      </section>
    </div>
  )
}

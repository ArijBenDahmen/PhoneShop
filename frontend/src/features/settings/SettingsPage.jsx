import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { getSettings, updateSettings } from '../../services/settingsService'
import { getApiErrorMessage } from '../../utils/apiError'

export default function SettingsPage() {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useAsync(() => getSettings(), [])
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { shopName: '', city: '', phone: '', currency: 'TND', language: 'fr' },
  })

  useEffect(() => {
    if (data) reset(data)
  }, [data, reset])

  const onSubmit = async (values) => {
    try {
      await updateSettings(values)
      toast.success(t('crud.updated'))
      reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  return (
    <div>
      <PageHeader title={t('pages.settings.title')} subtitle={t('pages.settings.subtitle')} />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <div className="rounded-2xl border border-line bg-white p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <form className="max-w-xl space-y-3 rounded-2xl border border-line bg-white p-5" onSubmit={handleSubmit(onSubmit)}>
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
    </div>
  )
}

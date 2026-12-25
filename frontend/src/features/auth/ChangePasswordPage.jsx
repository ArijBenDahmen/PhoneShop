import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { getApiErrorMessage } from '../../utils/apiError'

export default function ChangePasswordPage() {
  const { t } = useTranslation()
  const { changePassword, user } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState('')

  const schema = useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(1, t('auth.requiredPassword')),
          newPassword: z.string().min(8, t('auth.passwordMinStrong')),
          confirmPassword: z.string().min(8, t('auth.passwordMinStrong')),
        })
        .refine((values) => values.newPassword === values.confirmPassword, {
          message: t('auth.passwordMismatch'),
          path: ['confirmPassword'],
        }),
    [t],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = async (values) => {
    setFormError('')
    try {
      await changePassword(values.currentPassword, values.newPassword)
      navigate(user?.role === 'superadmin' ? '/superadmin' : '/', { replace: true })
    } catch (err) {
      setFormError(getApiErrorMessage(err, t('auth.changePasswordError')))
    }
  }

  return (
    <section className="mx-auto mt-16 w-full max-w-md rounded-[32px] border border-white/70 bg-surface/90 p-6 shadow-[0_20px_50px_rgba(28,20,16,0.08)] sm:p-8">
      <h1 className="font-display text-3xl font-bold text-ink">{t('auth.changePasswordTitle')}</h1>
      <p className="mt-1 text-sm text-muted">{t('auth.changePasswordSubtitle')}</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label={t('auth.currentPassword')}
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <Input
          label={t('auth.newPassword')}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        {formError ? <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{formError}</p> : null}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t('auth.savingPassword') : t('auth.savePassword')}
        </Button>
      </form>
    </section>
  )
}

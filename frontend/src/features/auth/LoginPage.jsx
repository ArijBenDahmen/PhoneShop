import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'

export default function LoginPage() {
  const { t, i18n } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')

  const schema = useMemo(
    () =>
      z.object({
        username: z.string().min(1, t('auth.requiredUsername')),
        password: z.string().min(1, t('auth.requiredPassword')),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  })

  const onSubmit = async (values) => {
    setFormError('')
    try {
      await login(values.username, values.password)
      const redirectTo = location.state?.from?.pathname || '/'
      navigate(redirectTo, { replace: true })
    } catch {
      setFormError(t('auth.error'))
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 hidden justify-end lg:flex">
        <button
          type="button"
          className="rounded-lg border border-line px-3 py-2 text-sm"
          onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
        >
          {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
        </button>
      </div>
      <h2 className="text-2xl font-semibold text-ink">{t('auth.title')}</h2>
      <p className="mt-1 text-sm text-muted">{t('auth.subtitle')}</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label={t('auth.username')}
          placeholder={t('auth.usernamePlaceholder')}
          autoComplete="username"
          error={errors.username?.message}
          {...register('username')}
        />
        <Input
          label={t('auth.password')}
          placeholder={t('auth.passwordPlaceholder')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          error={errors.password?.message}
          endAdornment={
            <button
              type="button"
              className="rounded-md p-1.5 text-muted hover:bg-slate-100"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
          {...register('password')}
        />

        {formError ? (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{formError}</p>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t('auth.submitting') : t('auth.submit')}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted lg:hidden">{t('auth.demoHint')}</p>
    </section>
  )
}

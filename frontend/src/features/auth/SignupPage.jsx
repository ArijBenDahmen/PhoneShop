import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { signup } from '../../services/authService'
import { getApiErrorMessage } from '../../utils/apiError'

export default function SignupPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t('auth.requiredName')),
        password: z.string().min(4, t('auth.passwordMin')),
      }),
    [t],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', password: '' },
  })

  const onSubmit = async (values) => {
    setFormError('')
    try {
      await signup(values.name, values.password)
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      setFormError(getApiErrorMessage(err, t('auth.signupError')))
    }
  }

  return (
    <section className="rounded-[32px] border border-white/70 bg-surface/90 p-6 shadow-[0_20px_50px_rgba(28,20,16,0.08)] sm:p-8">
      <div className="mb-6 hidden justify-end lg:flex">
        <button
          type="button"
          className="rounded-2xl border border-line px-3 py-2 text-sm"
          onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
        >
          {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
        </button>
      </div>
      <h2 className="font-display text-3xl font-bold text-ink">{t('auth.signupTitle')}</h2>
      <p className="mt-1 text-sm text-muted">{t('auth.signupSubtitle')}</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label={t('auth.name')}
          placeholder={t('auth.namePlaceholder')}
          autoComplete="username"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label={t('auth.password')}
          placeholder={t('auth.passwordPlaceholder')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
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
          <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{formError}</p>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t('auth.signingUp') : t('auth.signupSubmit')}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        {t('auth.hasAccount')}{' '}
        <Link to="/login" className="font-medium text-primary">
          {t('auth.goLogin')}
        </Link>
      </p>
    </section>
  )
}

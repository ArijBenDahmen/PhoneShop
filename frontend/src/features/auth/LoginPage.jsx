import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { getApiErrorMessage } from '../../utils/apiError'

export default function LoginPage() {
  const { t, i18n } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const setPhoneOpen = useOutletContext()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('auth.requiredName')),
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
    defaultValues: { name: '', password: '' },
  })

  // le téléphone 3D s'assemble à mesure que le formulaire est rempli
  const assemble = (event) => {
    const { name, password } = event.currentTarget.elements
    setPhoneOpen?.([name, password].filter((field) => !field.value).length / 2)
  }

  const onSubmit = async (values) => {
    setFormError('')
    try {
      const session = await login(values.name, values.password)
      if (session.user?.mustChangePassword) {
        navigate('/change-password', { replace: true })
        return
      }
      if (session.user?.role === 'superadmin') {
        navigate('/superadmin', { replace: true })
        return
      }
      const redirectTo = location.state?.from?.pathname || '/'
      navigate(redirectTo, { replace: true })
    } catch (err) {
      const code = err?.response?.data?.code
      setFormError(
        code === 'TOO_MANY_ATTEMPTS'
          ? t('auth.tooManyAttempts')
          : code === 'ACCOUNT_DISABLED'
            ? t('auth.accountDisabled')
            : getApiErrorMessage(err, t('auth.error')),
      )
    }
  }

  return (
    <section className="rise px-1 sm:p-8">
      <div className="mb-4 flex justify-end lg:mb-10">
        <button
          type="button"
          className="key rounded-lg border border-line-strong bg-white px-3 py-2 text-sm"
          onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
        >
          {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
        </button>
      </div>
      <h2 className="font-display text-3xl font-semibold text-ink">{t('auth.title')}</h2>
      <p className="mt-1 text-sm text-muted">{t('auth.subtitle')}</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} onChange={assemble} noValidate>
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
          autoComplete="current-password"
          error={errors.password?.message}
          endAdornment={
            <button
              type="button"
              className="rounded-md p-1.5 text-muted hover:bg-soft"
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
    </section>
  )
}

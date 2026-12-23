import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'

export default function AuthLayout() {
  const { isAuthenticated } = useAuth()
  const { t, i18n } = useTranslation()

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-navy px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-200">{t('app.location')}</p>
          <h1 className="mt-3 text-4xl font-semibold">{t('app.name')}</h1>
          <p className="mt-3 max-w-sm text-base leading-7 text-slate-200">{t('app.tagline')}</p>
        </div>
        <div className="rounded-2xl bg-white/10 p-5 text-sm leading-6 text-slate-100">
          {t('auth.demoHint')}
        </div>
        <div className="pointer-events-none absolute -bottom-16 -end-10 h-64 w-64 rounded-full bg-primary/30 blur-2xl" />
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div>
              <p className="text-lg font-semibold text-navy">{t('app.name')}</p>
              <p className="text-sm text-muted">{t('app.tagline')}</p>
            </div>
            <button
              type="button"
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
              onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
            >
              {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
            </button>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}

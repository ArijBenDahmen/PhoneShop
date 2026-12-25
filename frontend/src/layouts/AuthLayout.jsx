import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'
import DemoBanner from '../components/DemoBanner'

export default function AuthLayout() {
  const { isAuthenticated, user } = useAuth()
  const { t, i18n } = useTranslation()

  if (isAuthenticated) {
    if (user?.mustChangePassword) return <Navigate to="/change-password" replace />
    if (user?.role === 'superadmin') return <Navigate to="/superadmin" replace />
    return <Navigate to="/" replace />
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-navy px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary-soft">{t('app.location')}</p>
          <h1 className="font-display mt-4 max-w-lg text-6xl font-extrabold leading-[0.95]">{t('app.name')}</h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-white/70">{t('app.tagline')}</p>
        </div>
        <div className="space-y-3">
          <p className="max-w-md rounded-2xl bg-warning-soft px-3 py-2 text-sm font-semibold text-warning">
            {t('app.demoBanner')}
          </p>
          <div className="max-w-md rounded-[28px] border border-white/10 bg-white/5 p-5 text-sm leading-6 text-white/80">
            {t('auth.multiHint')}
          </div>
        </div>
        <div className="pointer-events-none absolute -bottom-20 -end-10 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute start-10 top-24 h-40 w-40 rounded-full bg-success/20 blur-3xl" />
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-4">
            <DemoBanner />
          </div>
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div>
              <p className="font-display text-2xl font-bold text-navy">{t('app.name')}</p>
              <p className="text-sm text-muted">{t('app.tagline')}</p>
            </div>
            <button
              type="button"
              className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm"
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

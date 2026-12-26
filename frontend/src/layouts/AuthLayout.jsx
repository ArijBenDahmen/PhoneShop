import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'
import ProductArt from '../components/ProductArt'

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
      <aside className="hero m-4 hidden px-12 py-12 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary-soft">{t('app.location')}</p>
          <h1 className="font-display mt-4 max-w-lg text-6xl font-extrabold leading-[0.95]">{t('app.name')}</h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-white/85">{t('app.tagline')}</p>
        </div>
        <div className="space-y-3">
          <ProductArt product={{ category: 'smartphone' }} className="float mx-auto mb-6 h-56 w-56 drop-shadow-2xl" />
          <div className="max-w-md rounded-[28px] border border-white/10 bg-white/5 p-5 text-sm leading-6 text-white/80">
            {t('auth.multiHint')}
          </div>
        </div>
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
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

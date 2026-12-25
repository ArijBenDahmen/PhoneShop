import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'
import Button from '../components/ui/Button'
import DemoBanner from '../components/DemoBanner'

export default function SuperAdminLayout() {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen p-3 lg:p-6">
      <header className="mb-4 flex flex-col gap-3 rounded-[28px] border border-white/70 bg-surface/90 p-4 shadow-[0_16px_40px_rgba(28,20,16,0.05)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('superadmin.space')}</p>
          <h1 className="font-display text-2xl font-bold text-ink">{t('app.name')}</h1>
          <p className="text-sm text-muted">{user?.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NavLink
            to="/superadmin"
            end
            className={({ isActive }) =>
              `rounded-2xl px-3 py-2 text-sm ${isActive ? 'bg-navy text-white' : 'border border-line'}`
            }
          >
            {t('superadmin.dashboard')}
          </NavLink>
          <NavLink
            to="/superadmin/stores"
            className={({ isActive }) =>
              `rounded-2xl px-3 py-2 text-sm ${isActive ? 'bg-navy text-white' : 'border border-line'}`
            }
          >
            {t('superadmin.stores')}
          </NavLink>
          <button
            type="button"
            className="rounded-2xl border border-line px-3 py-2 text-sm"
            onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
          >
            {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
          </button>
          <Button variant="secondary" onClick={logout}>
            {t('header.logout')}
          </Button>
        </div>
      </header>
      <DemoBanner />
      <main className="mt-4">
        <Outlet />
      </main>
    </div>
  )
}

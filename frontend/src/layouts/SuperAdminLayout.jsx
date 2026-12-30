import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../app/AuthContext'
import Button from '../components/ui/Button'

export default function SuperAdminLayout() {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()

  return (
    <div className="mx-auto min-h-screen max-w-7xl p-3 lg:p-6">
      <header className="mb-4 flex flex-col gap-3 border border-line rounded-lg bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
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
              `rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${isActive ? 'accent' : 'bg-soft hover:bg-primary-soft hover:text-primary'}`
            }
          >
            {t('superadmin.dashboard')}
          </NavLink>
          <NavLink
            to="/superadmin/stores"
            className={({ isActive }) =>
              `rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${isActive ? 'accent' : 'bg-soft hover:bg-primary-soft hover:text-primary'}`
            }
          >
            {t('superadmin.stores')}
          </NavLink>
          <button
            type="button"
            className="rounded-full bg-soft px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-primary-soft hover:text-primary"
            onClick={() => i18n.changeLanguage(i18n.language === 'ar' ? 'fr' : 'ar')}
          >
            {i18n.language === 'ar' ? t('header.french') : t('header.arabic')}
          </button>
          <Button variant="secondary" onClick={logout}>
            {t('header.logout')}
          </Button>
        </div>
      </header>
      <main className="rise mt-5">
        <Outlet />
      </main>
    </div>
  )
}

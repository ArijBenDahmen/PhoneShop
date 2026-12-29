import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Smartphone, X } from 'lucide-react'
import { isMorePath, mainNavItems } from './navItems'
import { cn } from '../utils/cn'
import { useAuth } from '../app/AuthContext'

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pathname } = useLocation()

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-navy/40 transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onCloseMobile}
      />

      <aside
        className={cn(
          'fixed inset-y-3 start-3 z-40 flex w-72 flex-col rounded-[32px] bg-surface text-ink transition-transform duration-300 max-lg:!bg-surface',
          'lg:sticky lg:start-auto lg:top-4 lg:h-[calc(100vh-2rem)] lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'max-lg:ltr:-translate-x-[120%] max-lg:rtl:translate-x-[120%]',
        )}
      >
        <div className="flex items-start justify-between gap-2 px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center accent rounded-2xl">
              <Smartphone size={18} />
            </span>
            <div className="min-w-0">
              <p className="font-display truncate text-lg font-bold">{t('app.name')}</p>
              <p className="truncate text-xs text-muted">{user?.storeName || t('app.location')}</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-xl p-2 text-muted hover:bg-primary-soft lg:hidden"
            onClick={onCloseMobile}
            aria-label={t('nav.closeMenu')}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {mainNavItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300',
                    isActive || (item.to === '/more' && isMorePath(pathname))
                      ? 'accent'
                      : 'text-muted hover:bg-primary-soft hover:text-primary hover:ps-5',
                  )
                }
              >
                <Icon size={18} className="shrink-0" />
                <span>{t(`nav.${item.key}`)}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>
    </>
  )
}

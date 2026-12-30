import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Smartphone, X } from 'lucide-react'
import { mainNavItems, visibleMoreItems } from './navItems'
import { cn } from '../utils/cn'
import { useAuth } from '../app/AuthContext'

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const groups = [
    { key: 'main', items: mainNavItems.filter((item) => item.to !== '/more') },
    { key: 'shop', title: t('nav.shop'), items: visibleMoreItems(user) },
  ]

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
          'fixed inset-y-0 start-0 z-40 flex w-60 flex-col border-e border-line bg-side text-ink transition-transform duration-200',
          'lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'max-lg:ltr:-translate-x-[120%] max-lg:rtl:translate-x-[120%]',
        )}
      >
        <div className="flex items-start justify-between gap-2 px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="accent flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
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

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group.key}>
              {group.title ? <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase text-muted">{group.title}</p> : null}
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        'flex h-11 items-center gap-3 rounded-lg px-3 text-sm',
                        isActive ? 'bg-primary-soft font-bold text-ink' : 'text-muted hover:bg-soft hover:text-ink',
                      )
                    }
                  >
                    <Icon size={18} className="shrink-0" />
                    <span>{t(`nav.${item.key}`)}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}

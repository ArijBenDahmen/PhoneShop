import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronsLeft, ChevronsRight, Smartphone, X } from 'lucide-react'
import { navItems } from './navItems'
import { cn } from '../utils/cn'

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile, onToggleCollapse }) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.language === 'ar'
  const CollapseIcon = collapsed
    ? isRtl
      ? ChevronsLeft
      : ChevronsRight
    : isRtl
      ? ChevronsRight
      : ChevronsLeft

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-navy/40 transition-opacity md:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onCloseMobile}
      />

      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 flex w-72 flex-col bg-navy text-white transition-all duration-200',
          'md:static md:translate-x-0',
          collapsed ? 'md:w-20' : 'md:w-64',
          'lg:w-64',
          mobileOpen
            ? 'translate-x-0'
            : 'max-md:ltr:-translate-x-full max-md:rtl:translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
              <Smartphone size={18} />
            </span>
            <div className={cn('min-w-0', collapsed ? 'md:hidden lg:block' : '')}>
              <p className="truncate text-sm font-semibold">{t('app.name')}</p>
              <p className="truncate text-xs text-slate-300">{t('app.location')}</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-200 hover:bg-white/10 md:hidden"
            onClick={onCloseMobile}
            aria-label={t('nav.closeMenu')}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    isActive ? 'bg-primary text-white' : 'text-slate-200 hover:bg-white/10',
                    collapsed ? 'md:justify-center lg:justify-start' : '',
                  )
                }
                title={t(`nav.${item.key}`)}
              >
                <Icon size={18} className="shrink-0" />
                <span className={cn(collapsed ? 'md:hidden lg:inline' : '')}>{t(`nav.${item.key}`)}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="hidden border-t border-white/10 p-3 md:block lg:hidden">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
            onClick={onToggleCollapse}
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          >
            <CollapseIcon size={18} />
            {!collapsed ? <span>{t('nav.collapse')}</span> : null}
          </button>
        </div>
      </aside>
    </>
  )
}

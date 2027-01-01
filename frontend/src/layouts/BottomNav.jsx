import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isMorePath, mainNavItems } from './navItems'
import { cn } from '../utils/cn'

export default function BottomNav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid h-[var(--bottom-nav)] grid-cols-5 border-t border-line bg-surface px-1 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] text-ink lg:hidden">
      {mainNavItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-[clamp(10px,2.85vw,12px)] font-semibold',
                isActive || (item.to === '/more' && isMorePath(pathname)) ? 'bg-primary-soft text-ink' : 'text-muted',
              )
            }
          >
            <Icon size={20} />
            <span>{t(`nav.${item.key}`)}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

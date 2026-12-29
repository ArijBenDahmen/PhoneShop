import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isMorePath, mainNavItems } from './navItems'
import { cn } from '../utils/cn'

export default function BottomNav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-[28px] bg-surface p-2 text-ink lg:hidden">
      {mainNavItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[11px] font-semibold transition-all active:scale-95',
                isActive || (item.to === '/more' && isMorePath(pathname)) ? 'accent' : 'text-muted',
              )
            }
          >
            <Icon size={18} />
            <span>{t(`nav.${item.key}`)}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isMorePath, mainNavItems } from './navItems'
import { cn } from '../utils/cn'

export default function BottomNav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface p-1.5 text-ink lg:hidden">
      {mainNavItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[11px] font-semibold',
                isActive || (item.to === '/more' && isMorePath(pathname)) ? 'bg-primary-soft text-ink' : 'text-muted',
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

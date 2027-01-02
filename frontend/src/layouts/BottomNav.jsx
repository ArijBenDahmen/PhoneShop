import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isMorePath, mainNavItems } from './navItems'
import { cn } from '../utils/cn'

export default function BottomNav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid h-[var(--bottom-nav)] grid-cols-5 rounded-t-2xl bg-navy px-1 pt-1 shadow-[0_-10px_30px_-12px_rgb(0_49_83/.5)] pb-[calc(.25rem+env(safe-area-inset-bottom))] lg:hidden">
      {mainNavItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl transition-colors text-[clamp(10px,2.85vw,12px)] font-semibold',
                isActive || (item.to === '/more' && isMorePath(pathname)) ? 'bg-white text-primary shadow-[0_3px_0_#001d33]' : 'text-white/75',
              )
            }
          >
            <Icon size={20} className="text-[#e59a74] group-aria-[current=page]:text-bloom" />
            <span>{t(`nav.${item.key}`)}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutDashboard, Package, ScanLine, ShoppingCart } from 'lucide-react'
import { cn } from '../utils/cn'

const items = [
  { to: '/', key: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/pos', key: 'pos', icon: ScanLine },
  { to: '/products', key: 'products', icon: Package },
  { to: '/sales', key: 'sales', icon: ShoppingCart },
]

export default function BottomNav() {
  const { t } = useTranslation()

  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-[28px] border border-white/70 bg-navy p-2 text-white shadow-[0_18px_40px_rgba(28,20,16,0.28)] lg:hidden">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px]',
                isActive ? 'bg-primary text-white' : 'text-white/70',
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

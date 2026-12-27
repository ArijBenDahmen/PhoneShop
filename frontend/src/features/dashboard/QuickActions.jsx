import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PackagePlus, ShoppingCart, Wallet, Wrench } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

const actions = [
  { to: '/pos', key: 'newSale', icon: ShoppingCart },
  { to: '/products', key: 'addProduct', icon: PackagePlus },
  { to: '/repairs', key: 'newRepair', icon: Wrench },
  { to: '/expenses', key: 'recordExpense', icon: Wallet, ownerOnly: true },
]

export default function QuickActions() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const visible = actions.filter((action) => !action.ownerOnly || isOwner(user))

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-ink">{t('dashboard.quickActions')}</h2>
      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        {visible.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className="lift group flex items-center gap-3 rounded-3xl bg-surface px-4 py-4"
            >
              <span className="accent flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                <Icon size={18} />
              </span>
              <span className="text-sm font-semibold text-ink">{t(`dashboard.${action.key}`)}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

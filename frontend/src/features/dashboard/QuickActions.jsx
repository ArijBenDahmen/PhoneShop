import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PackagePlus, ShoppingCart, Wallet, Wrench } from 'lucide-react'

const actions = [
  { to: '/pos', key: 'newSale', icon: ShoppingCart },
  { to: '/products', key: 'addProduct', icon: PackagePlus },
  { to: '/repairs', key: 'newRepair', icon: Wrench },
  { to: '/expenses', key: 'recordExpense', icon: Wallet },
]

export default function QuickActions() {
  const { t } = useTranslation()

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-ink">{t('dashboard.quickActions')}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className="flex items-center gap-3 rounded-[24px] border border-white/70 bg-surface px-4 py-3 shadow-[0_12px_30px_rgba(28,20,16,0.05)] transition-colors hover:border-primary hover:bg-primary-soft"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon size={18} />
              </span>
              <span className="text-sm font-medium text-ink">{t(`dashboard.${action.key}`)}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

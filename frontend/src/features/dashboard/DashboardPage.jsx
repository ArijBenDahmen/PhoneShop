import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PackagePlus, ScanLine, Wrench } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import SalesReport from './SalesReport'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

const actions = [
  { to: '/pos', key: 'sell', icon: ScanLine },
  { to: '/repairs?new=1', key: 'repair', icon: Wrench },
  { to: '/products?new=1', key: 'newProduct', icon: PackagePlus },
]

export default function DashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <PageHeader title={t('nav.home')} />
      <div className="grid gap-4 lg:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className="lift flex min-h-24 items-center gap-5 rounded-[32px] bg-surface px-6 py-6"
            >
              <span className="accent flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl">
                <Icon size={28} />
              </span>
              <span className="font-display text-2xl font-extrabold text-ink">{t(`dashboard.${action.key}`)}</span>
            </Link>
          )
        })}
      </div>
      {isOwner(user) ? <SalesReport /> : null}
    </div>
  )
}

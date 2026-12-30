import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PackagePlus, ScanLine, Wrench } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import SalesReport from './SalesReport'
import TodayPanel from './TodayPanel'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

const actions = [
  { to: '/repairs?new=1', key: 'repair', icon: Wrench },
  { to: '/products?new=1', key: 'newProduct', icon: PackagePlus },
  { to: '/pos', key: 'sell', icon: ScanLine, main: true },
]

export default function DashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.home')}
        actions={actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${action.main ? 'accent border-ink max-lg:order-first' : 'border-line bg-white text-ink hover:bg-soft'}`}
            >
              <Icon size={16} />
              {t(`dashboard.${action.key}`)}
            </Link>
          )
        })}
      />
      <TodayPanel />
      {isOwner(user) ? <SalesReport /> : null}
    </div>
  )
}

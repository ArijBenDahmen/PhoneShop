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
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={t('nav.home')}
        actions={actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.key}
              to={action.to}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold max-xl:flex-1 max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:py-2 max-sm:text-center max-sm:text-xs ${action.main ? 'accent border-ink max-xl:order-first' : 'border-line bg-white text-ink hover:bg-soft'}`}
            >
              <Icon size={16} />
              {t(`dashboard.${action.key}`)}
            </Link>
          )
        })}
      />
      {isOwner(user) ? <SalesReport /> : null}
      <TodayPanel />
    </div>
  )
}

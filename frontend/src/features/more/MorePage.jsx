import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/ui/PageHeader'
import { useAuth } from '../../app/AuthContext'
import { visibleMoreItems } from '../../layouts/navItems'

export default function MorePage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <div>
      <PageHeader title={t('nav.more')} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMoreItems(user).map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.to}
              to={item.to}
              className="card lift flex items-center gap-4 px-5 py-5"
            >
              <span className="art accent flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-[0_4px_0_#002a48]">
                <Icon size={20} />
              </span>
              <span className="text-base font-semibold text-ink">{t(`nav.${item.key}`)}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

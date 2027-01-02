import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/ui/PageHeader'
import TodayPanel from './TodayPanel'

export default function DashboardPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t('nav.home')} />
      <TodayPanel />
    </div>
  )
}

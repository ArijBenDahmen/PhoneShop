import { useTranslation } from 'react-i18next'
import EmptyState from '../../components/ui/EmptyState'
import PageHeader from '../../components/ui/PageHeader'

export default function PlaceholderPage({ moduleKey, icon }) {
  const { t } = useTranslation()

  return (
    <div>
      <PageHeader title={t(`pages.${moduleKey}.title`)} />
      <EmptyState
        icon={icon}
        title={t(`pages.${moduleKey}.emptyTitle`)}
        description={t(`pages.${moduleKey}.emptyDescription`)}
      />
    </div>
  )
}

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <EmptyState
      title={t('common.notFoundTitle')}
      description={t('common.notFoundDescription')}
      action={
        <Link to="/">
          <Button>{t('common.backHome')}</Button>
        </Link>
      }
    />
  )
}

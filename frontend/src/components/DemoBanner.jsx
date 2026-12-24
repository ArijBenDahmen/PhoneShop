import { useTranslation } from 'react-i18next'

export default function DemoBanner() {
  const { t } = useTranslation()

  return (
    <p className="no-print rounded-2xl bg-warning-soft px-3 py-2 text-center text-xs font-semibold text-warning">
      {t('app.demoBanner')}
    </p>
  )
}

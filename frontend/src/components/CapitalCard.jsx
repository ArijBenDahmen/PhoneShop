import { useTranslation } from 'react-i18next'
import { Gem } from 'lucide-react'
import StatCard from './ui/StatCard'
import { stockCapital } from '../utils/capital'
import { formatCurrency } from '../utils/format'

export default function CapitalCard({ products }) {
  const { t, i18n } = useTranslation()
  const { total, missing } = stockCapital(products)

  return (
    <StatCard
      icon={Gem}
      tone="bloom"
      label={t('report.capital')}
      value={formatCurrency(total, i18n.language)}
      hint={missing ? t('report.capitalMissing', { total: missing }) : t('report.capitalHint')}
    />
  )
}

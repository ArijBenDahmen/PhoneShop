import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ScanLine, Wrench } from 'lucide-react'
import StatStrip from '../../components/ui/StatStrip'
import { useAsync } from '../../hooks/useAsync'
import { getSales } from '../../services/saleService'
import { getReadyRepairs } from '../../services/repairService'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import { repairAmount } from '../../utils/calculations'
import { formatCurrency, formatDate, formatNumber, getLocale, isSameDay } from '../../utils/format'

function Row({ to, icon: Icon, title, subtitle, when, amount }) {
  return (
    <Link to={to} className="flex items-center gap-3 border-b border-line py-3 hover:bg-side">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-soft text-muted">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-ink">{title}</span>
        <span className="block truncate text-xs text-muted">{subtitle}</span>
      </span>
      <span className="hidden border-s border-line ps-3 text-sm text-muted sm:block sm:w-28">{when}</span>
      <span className="border-s border-line ps-3 text-end text-sm font-bold text-ink sm:w-32">{amount}</span>
    </Link>
  )
}

function List({ title, empty, children }) {
  return (
    <section>
      <h2 className="text-[15px] font-bold text-ink">{title}</h2>
      {children.length ? children : <p className="border-b border-line py-4 text-sm text-muted">{empty}</p>}
    </section>
  )
}

export default function TodayPanel() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const sales = useAsync(() => getSales(), [])
  const repairs = useAsync(() => getReadyRepairs(), [])
  const money = (value) => formatCurrency(value, i18n.language)
  const now = new Date()
  const active = (sales.data || []).filter((sale) => !sale.cancelled)
  const today = active.filter((sale) => isSameDay(sale.date, now))
  const sum = (rows, getter) => rows.reduce((total, row) => total + (Number(getter(row)) || 0), 0)
  const value = (content) => (sales.data ? content : '…')
  const when = (date) =>
    isSameDay(date, now)
      ? new Intl.DateTimeFormat(getLocale(i18n.language), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(date))
      : formatDate(date, i18n.language, { year: undefined })

  return (
    <div className="space-y-6">
      <StatStrip
        title={t('home.today')}
        items={[
          { label: t('home.sold'), value: value(money(sum(today, (sale) => sale.total))) },
          ...(owner ? [{ label: t('home.profit'), value: value(money(sum(today, (sale) => sale.total - (sale.cost || 0)))) }] : []),
          { label: t('home.count'), value: value(formatNumber(today.length, i18n.language)) },
          { label: t('home.credit'), value: value(money(sum(active, (sale) => Math.max(0, sale.total - sale.paid)))) },
        ]}
      />
      <List title={t('home.lastSales')} empty={t('dashboard.noSales')}>
        {active.slice(0, 5).map((sale) => (
          <Row
            key={sale.id}
            to={`/sales/${sale.id}`}
            icon={ScanLine}
            title={(sale.items || []).map((item) => item.name).join(', ') || sale.reference}
            subtitle={sale.clientName || t('home.walkIn')}
            when={when(sale.date)}
            amount={money(sale.total)}
          />
        ))}
      </List>
      <List title={t('home.ready')} empty={t('home.noReady')}>
        {(repairs.data || []).slice(0, 5).map((repair) => (
          <Row
            key={repair.id}
            to="/repairs"
            icon={Wrench}
            title={[repair.device, repair.issue].filter(Boolean).join(' · ')}
            subtitle={[repair.clientName, repair.clientPhone].filter(Boolean).join(' · ')}
            when={when(repair.date)}
            amount={money(repairAmount(repair))}
          />
        ))}
      </List>
    </div>
  )
}

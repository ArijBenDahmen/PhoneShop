import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ScanLine, Wrench } from 'lucide-react'
import Phone3D from '../../components/three/Phone3D'
import { drawSales } from '../../components/three/screens'
import { useAsync } from '../../hooks/useAsync'
import { getSales } from '../../services/saleService'
import { getReadyRepairs } from '../../services/repairService'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import { repairAmount } from '../../utils/calculations'
import { addDays, formatCurrency, formatDate, formatNumber, getLocale, isSameDay } from '../../utils/format'

function Row({ to, icon: Icon, title, subtitle, when, amount }) {
  return (
    <Link to={to} className="flex items-center gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-side">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-ink">{title}</span>
        <span className="block truncate text-xs text-muted">{[when, subtitle].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="shrink-0 text-end text-sm font-bold text-ink">{amount}</span>
    </Link>
  )
}

function List({ title, empty, children }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="font-display px-4 py-3.5 text-lg font-semibold text-ink">{title}</h2>
      {children.length ? children : <p className="border-t border-line px-4 py-6 text-sm text-muted">{empty}</p>}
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

  const soldToday = sum(today, (sale) => sale.total)
  const stats = [
    ...(owner ? [{ label: t('home.profit'), value: value(money(sum(today, (sale) => sale.total - (sale.cost || 0)))) }] : []),
    { label: t('home.count'), value: value(formatNumber(today.length, i18n.language)) },
    { label: t('home.credit'), value: value(money(sum(active, (sale) => Math.max(0, sale.total - sale.paid)))), wide: owner },
  ]

  // l'écran du téléphone 3D affiche les ventes des sept derniers jours
  const screen = useMemo(() => {
    const date = new Date()
    const weekday = new Intl.DateTimeFormat(getLocale(i18n.language), { weekday: 'narrow' })
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = addDays(date, index - 6)
      const total = (sales.data || [])
        .filter((sale) => !sale.cancelled && isSameDay(sale.date, day))
        .reduce((amount, sale) => amount + (Number(sale.total) || 0), 0)
      return { label: weekday.format(day), total }
    })
    return drawSales({
      title: t('home.week'),
      value: formatCurrency(days.reduce((amount, day) => amount + day.total, 0), i18n.language),
      days,
      rtl: i18n.language === 'ar',
    })
  }, [sales.data, i18n.language, t])

  return (
    <div className="space-y-6">
      <section className="hero relative grid overflow-hidden md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col justify-between gap-8 p-5 max-md:pb-0 sm:p-8">
          <div>
            <h2 className="text-base text-white/85">{t('home.today')}</h2>
            <p className="font-display mt-1 text-4xl font-semibold break-words sm:text-5xl">{value(money(soldToday))}</p>
            <p className="mt-2 text-sm text-white/85">{t('home.sold')}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:flex sm:gap-x-8">
            {stats.map((item) => (
              <div key={item.label} className={item.wide ? 'max-sm:col-span-2' : ''}>
                <dt className="text-sm text-white/80">{item.label}</dt>
                <dd className="font-display mt-0.5 text-xl font-semibold">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="h-72 md:h-80">
          <Phone3D draw={screen} turn={-0.5} tilt={0.16} room={0.88} label={t('home.phoneLabel')} />
        </div>
      </section>
      <div className="grid items-start gap-6 xl:grid-cols-2">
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
    </div>
  )
}

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, HandCoins, PackageX, ScanLine, Wrench } from 'lucide-react'
import Phone3D from '../../components/three/Phone3D'
import ProductThumb from '../../components/ProductThumb'
import { drawSales } from '../../components/three/screens'
import { useAsync } from '../../hooks/useAsync'
import { getSales } from '../../services/saleService'
import { getProducts } from '../../services/productService'
import { getReadyRepairs } from '../../services/repairService'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import { stockStatus } from '../../utils/calculations'
import { addDays, formatCurrency, formatDate, formatNumber, getLocale, isSameDay } from '../../utils/format'

const rowClass = 'flex items-center gap-4 border-t border-line px-5 py-4 transition-colors hover:bg-side'

// une chose à suivre : un seul chiffre, et un lien vers la page qui la traite
function Todo({ to, icon: Icon, tone, title, subtitle, value }) {
  return (
    <Link to={to} className={`${rowClass} group`}>
      <span className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-xl text-white ${tone}`}>
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block truncate text-sm text-muted">{subtitle}</span>
      </span>
      <span className="font-display shrink-0 text-xl font-semibold text-ink">{value}</span>
      <ArrowRight size={18} className="shrink-0 text-bloom transition-transform ltr:group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </Link>
  )
}

export default function TodayPanel() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const sales = useAsync(() => getSales(), [])
  const products = useAsync(() => getProducts(), [])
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
  ]
  const unpaid = active.filter((sale) => sale.total > sale.paid)
  const lowStock = (products.data || []).filter((product) => product.active !== false && stockStatus(product) !== 'ok')
  const outCount = lowStock.filter((product) => stockStatus(product) === 'out').length
  const ready = repairs.data || []
  const number = (amount) => formatNumber(amount, i18n.language)
  const todo = [
    ready.length && {
      to: '/repairs', icon: Wrench, tone: 'bg-primary shadow-[0_4px_0_#002a48]', title: t('home.ready'),
      subtitle: ready.map((repair) => repair.clientName || repair.device).join(', '), value: number(ready.length),
    },
    lowStock.length && {
      to: '/stock', icon: PackageX, tone: 'bg-bloom shadow-[0_4px_0_#7a3210]', title: t('home.restock'),
      subtitle: t('home.outOfStock', { total: number(outCount) }), value: number(lowStock.length),
    },
    unpaid.length && {
      to: '/sales', icon: HandCoins, tone: 'bg-navy shadow-[0_4px_0_#001d33]', title: t('home.credit'),
      subtitle: [...new Set(unpaid.map((sale) => sale.clientName || sale.reference))].join(', '),
      value: money(sum(unpaid, (sale) => sale.total - sale.paid)),
    },
  ].filter(Boolean)
  const loaded = sales.data && products.data && repairs.data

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
            <h2 className="text-base text-white/85">{t('home.soldToday')}</h2>
            <p className="font-display mt-1 text-4xl font-semibold break-words sm:text-5xl">{value(money(soldToday))}</p>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6">
          <dl className="flex gap-x-8">
            {stats.map((item) => (
              <div key={item.label}>
                <dt className="text-sm text-white/80">{item.label}</dt>
                <dd className="font-display mt-0.5 text-xl font-semibold">{item.value}</dd>
              </div>
            ))}
          </dl>
          <Link to="/pos" className="key key-bloom inline-flex h-13 items-center justify-center gap-2.5 rounded-xl bg-[#a94819] px-7 font-semibold text-white max-sm:w-full">
            <ScanLine size={20} />
            {t('home.newSale')}
          </Link>
          </div>
        </div>
        <div className="h-72 md:h-80">
          <Phone3D draw={screen} turn={-0.5} tilt={0.16} room={0.88} label={t('home.phoneLabel')} />
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="font-display px-5 py-4 text-lg font-semibold text-ink">{t('home.todo')}</h2>
          {todo.map((item) => <Todo key={item.to} {...item} />)}
          {loaded && !todo.length ? <p className="border-t border-line px-5 py-8 text-sm text-muted">{t('home.allDone')}</p> : null}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-ink">{t('home.lastSales')}</h2>
            <Link to="/sales" className="text-sm font-semibold text-[#a94819] hover:underline">{t('dashboard.viewAll')}</Link>
          </div>
          {active.slice(0, 3).map((sale) => (
            <Link key={sale.id} to={`/sales/${sale.id}`} className={rowClass}>
              <ProductThumb product={{ name: sale.items?.[0]?.name || '' }} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold text-ink sm:line-clamp-1">{(sale.items || []).map((item) => item.name).join(', ') || sale.reference}</span>
                <span className="block truncate text-sm text-muted">{[when(sale.date), sale.clientName || t('home.walkIn')].join(' · ')}</span>
              </span>
              <span className="shrink-0 font-semibold text-ink">{money(sale.total)}</span>
            </Link>
          ))}
          {sales.data && !active.length ? <p className="border-t border-line px-5 py-8 text-sm text-muted">{t('dashboard.noSales')}</p> : null}
        </section>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import Button from '../../components/ui/Button'
import PeriodPicker from './PeriodPicker'
import StatCard from '../../components/ui/StatCard'
import Skeleton from '../../components/ui/Skeleton'
import CapitalCard from '../../components/CapitalCard'
import { useAsync } from '../../hooks/useAsync'
import { getSalesReport } from '../../services/dashboardService'
import { getProducts } from '../../services/productService'
import { formatCurrency, formatNumber, getLocale, toInputDate } from '../../utils/format'

const PERIODS = ['day', 'month', 'year']
const KEY_LENGTH = { day: 10, month: 7, year: 4 }

function periodLabel(key, period, language) {
  if (period === 'year') return key
  const [year, month, day = 1] = key.split('-').map(Number)
  const options = period === 'day'
    ? { day: '2-digit', month: 'long', year: 'numeric' }
    : { month: 'long', year: 'numeric' }
  return new Intl.DateTimeFormat(getLocale(language), options).format(new Date(year, month - 1, day))
}

export default function SalesReport() {
  const { t, i18n } = useTranslation()
  const [period, setPeriod] = useState('day')
  const [date, setDate] = useState(() => toInputDate(new Date()))
  const key = date.slice(0, KEY_LENGTH[period])
  const { data, loading, error, reload } = useAsync(() => getSalesReport({ period, key }), [period, key])
  const products = useAsync(() => getProducts(), [])
  const money = (value) => formatCurrency(value, i18n.language)
  const number = (value) => formatNumber(value, i18n.language)
  const label = (value) => periodLabel(value, period, i18n.language)
  const best = Math.max(1, ...(data?.rows || []).map((row) => row.total))

  const select = (value) => setDate(`${value}-01-01`.slice(0, 10))

  // fichier CSV qui s'ouvre dans Excel
  const download = () => {
    const lines = [
      [t('report.date'), t('report.salesCount'), t('report.units'), t('report.total'), t('report.profit')],
      ...data.rows.map((row) => [row.key, row.sales, row.units, row.total.toFixed(3), row.profit.toFixed(3)]),
    ]
    const csv = `\uFEFF${lines.map((line) => line.join(';')).join('\r\n')}`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = `ventes-${period}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl font-extrabold text-ink">{t('report.title')}</h2>
      {products.data ? <CapitalCard products={products.data} /> : null}
      <div className="grid grid-cols-3 gap-2">
        {PERIODS.map((item) => (
          <Button key={item} variant={period === item ? 'primary' : 'secondary'} onClick={() => setPeriod(item)}>
            {t(`report.${item}`)}
          </Button>
        ))}
      </div>
      {period !== 'year' ? <PeriodPicker key={period} mode={period} value={date} onChange={setDate} /> : null}

      {loading || (!error && data && data.period !== period) ? (
        <Skeleton className="h-40" />
      ) : error || !data?.summary ? (
        <div className="rounded-[28px] bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <>
          {period === 'year' ? <p className="font-semibold text-ink">{label(data.key)}</p> : null}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <StatCard label={t('report.total')} value={money(data.summary.total)} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <StatCard label={t('report.profit')} value={money(data.summary.profit)} />
            </div>
            <StatCard label={t('report.salesCount')} value={number(data.summary.sales)} />
            <StatCard label={t('report.units')} value={number(data.summary.units)} />
          </div>

          <div className="rounded-3xl bg-surface p-4">
            <h3 className="mb-2 font-bold text-ink">{t('report.products')}</h3>
            {data.products.length ? (
              <ul className="divide-y divide-line">
                {data.products.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 font-semibold">{product.name}</span>
                    <span className="text-muted">× {number(product.qty)}</span>
                    <span className="font-bold">{money(product.total)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-sm text-muted">{t('report.empty')}</p>
            )}
          </div>

          {data.rows.length ? (
            <div className="rounded-3xl bg-surface p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-bold text-ink">{t('report.history')}</h3>
                <Button size="sm" variant="secondary" onClick={download}>
                  <Download size={14} />
                  {t('report.download')}
                </Button>
              </div>
              <div className="space-y-2">
                {data.rows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => select(row.key)}
                    className={`block w-full rounded-2xl px-3 py-2 text-start ${row.key === data.key ? 'bg-primary-soft' : 'bg-white/70'}`}
                  >
                    <span className="flex flex-wrap justify-between gap-x-3 text-sm">
                      <span className="font-semibold">{label(row.key)}</span>
                      <span className="font-bold">{money(row.total)}</span>
                    </span>
                    <span className="mt-1 block h-2 rounded-full bg-line">
                      <span className="accent block h-2 rounded-full" style={{ width: `${Math.round((row.total / best) * 100)}%` }} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

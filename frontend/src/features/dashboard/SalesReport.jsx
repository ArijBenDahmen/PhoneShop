import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { toast } from 'sonner'
import PrintSheet from '../../components/PrintSheet'
import ReportDocument from './ReportDocument'
import { downloadReportExcel } from './reportExcel'
import { printSheet } from '../../utils/print'
import { getSettings } from '../../services/settingsService'
import Button from '../../components/ui/Button'
import PeriodPicker from './PeriodPicker'
import StatStrip from '../../components/ui/StatStrip'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { getSalesReport } from '../../services/dashboardService'
import ProductThumb from '../../components/ProductThumb'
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
  const shop = useAsync(() => getSettings(), [])
  const money = (value) => formatCurrency(value, i18n.language)
  const number = (value) => formatNumber(value, i18n.language)
  const label = (value) => periodLabel(value, period, i18n.language)
  const best = Math.max(1, ...(data?.rows || []).map((row) => row.total))

  const select = (value) => setDate(`${value}-01-01`.slice(0, 10))

  const ready = !loading && !error && data?.summary && data.period === period
  const print = () => printSheet('a4', { title: `rapport-${data.key}` })
  const download = () =>
    downloadReportExcel({ data, shop: shop.data, label, t, rtl: i18n.language === 'ar' })
      .catch(() => toast.error(t('common.error')))

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-ink">{t('report.title')}</h2>
        <div className="flex gap-2 max-sm:w-full max-sm:[&>button]:grow">
          <Button disabled={!ready} onClick={print}>
            <Printer size={16} />
            {t('report.pdf')}
          </Button>
          <Button variant="secondary" disabled={!ready} onClick={download}>
            <FileSpreadsheet size={16} />
            {t('report.download')}
          </Button>
        </div>
      </div>
      {ready ? <PrintSheet><ReportDocument data={data} shop={shop.data} label={label} /></PrintSheet> : null}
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
        <div className="rounded-lg bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t('common.error')}</p>
          <Button className="mt-3" onClick={reload}>{t('common.retry')}</Button>
        </div>
      ) : (
        <>
          {period === 'year' ? <p className="font-semibold text-ink">{label(data.key)}</p> : null}
          <StatStrip
            items={[
              { label: t('report.total'), value: money(data.summary.total) },
              { label: t('report.profit'), value: money(data.summary.profit) },
              { label: t('report.salesCount'), value: number(data.summary.sales) },
              { label: t('report.units'), value: number(data.summary.units) },
            ]}
          />

          <div className="card p-4">
            <h3 className="mb-2 font-bold text-ink">{t('report.products')}</h3>
            {data.products.length ? (
              <ul className="divide-y divide-line">
                {data.products.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 py-2 text-sm">
                    <ProductThumb product={product} />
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
            <div className="card p-4">
              <h3 className="mb-3 font-bold text-ink">{t('report.history')}</h3>
              <div className="space-y-2">
                {data.rows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => select(row.key)}
                    className={`block w-full rounded-xl px-3 py-2 text-start transition-colors ${row.key === data.key ? 'bg-primary-soft' : 'bg-side hover:bg-soft'}`}
                  >
                    <span className="flex flex-wrap justify-between gap-x-3 text-sm">
                      <span className="font-semibold">{label(row.key)}</span>
                      <span className="font-bold">{money(row.total)}</span>
                    </span>
                    <span className="mt-2 mb-1 block h-3 rounded-sm bg-white">
                      <span className={`block h-3 ${row.key === data.key ? 'bar3d bar3d-main' : 'bar3d'}`} style={{ width: `${Math.round((row.total / best) * 100)}%` }} />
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

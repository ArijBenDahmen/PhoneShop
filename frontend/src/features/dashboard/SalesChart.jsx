import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getSalesChart } from '../../services/dashboardService'
import { addDays, formatCurrency, formatDate, toInputDate } from '../../utils/format'
import Button from '../../components/ui/Button'
import Skeleton from '../../components/ui/Skeleton'
import EmptyState from '../../components/ui/EmptyState'

export default function SalesChart() {
  const { t, i18n } = useTranslation()
  const [period, setPeriod] = useState('day')
  const [from, setFrom] = useState(() => toInputDate(addDays(new Date(), -13)))
  const [to, setTo] = useState(() => toInputDate(new Date()))
  const [points, setPoints] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    getSalesChart({ period, from, to }).then((data) => {
      if (active) {
        setPoints(data)
        setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [period, from, to])

  const chartData = useMemo(
    () =>
      points.map((point) => ({
        ...point,
        label:
          period === 'month'
            ? point.key
            : formatDate(point.key, i18n.language, { day: '2-digit', month: 'short' }),
      })),
    [points, period, i18n.language],
  )

  const hasValues = chartData.some((point) => point.total > 0)

  return (
    <section className="rounded-[28px] border border-white/70 bg-surface/90 p-4 shadow-[0_16px_40px_rgba(28,20,16,0.05)] lg:p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="font-display text-lg font-bold text-ink">{t('dashboard.salesChart')}</h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex rounded-2xl border border-line bg-white/70 p-1">
            {['day', 'week', 'month'].map((value) => (
              <Button
                key={value}
                size="sm"
                variant={period === value ? 'primary' : 'ghost'}
                onClick={() => setPeriod(value)}
              >
                {t(`dashboard.period${value[0].toUpperCase()}${value.slice(1)}`)}
              </Button>
            ))}
          </div>
          <label className="text-xs text-muted">
            {t('dashboard.dateFrom')}
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1 block h-10 rounded-2xl border border-line bg-white/80 px-2 text-sm text-ink"
            />
          </label>
          <label className="text-xs text-muted">
            {t('dashboard.dateTo')}
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="mt-1 block h-10 rounded-2xl border border-line bg-white/80 px-2 text-sm text-ink"
            />
          </label>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : !hasValues ? (
        <EmptyState title={t('dashboard.chartEmpty')} />
      ) : (
        <div className="h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C4512C" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#C4512C" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2D3BF" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#7A6A5C' }} />
              <YAxis tick={{ fontSize: 12, fill: '#7A6A5C' }} width={70} />
              <Tooltip
                formatter={(value) => [formatCurrency(value, i18n.language), t('dashboard.salesChart')]}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#C4512C"
                fill="url(#salesFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

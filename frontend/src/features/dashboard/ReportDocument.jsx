import { useTranslation } from 'react-i18next'
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/format'

function Table({ heads, rows }) {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="border-b-2 border-navy text-navy">
          {heads.map((head, index) => <th key={head} className={`py-2 font-semibold ${index ? 'text-end' : 'text-start'}`}>{head}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, cells }) => (
          <tr key={key} className="break-inside-avoid border-b border-line">
            {cells.map((cell, index) => <td key={index} className={`py-1.5 ${index ? 'text-end' : ''}`}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// le rapport tel qu'il sort sur papier ou en PDF
export default function ReportDocument({ data, shop, label }) {
  const { t, i18n } = useTranslation()
  const money = (value) => formatCurrency(value, i18n.language)
  const number = (value) => formatNumber(value, i18n.language)
  const { summary } = data
  const figures = [
    [t('report.total'), money(summary.total)],
    [t('report.profit'), money(summary.profit)],
    [t('report.salesCount'), number(summary.sales)],
    [t('report.units'), number(summary.units)],
    [t('report.repairsTotal'), money(summary.repairsTotal)],
  ]

  return (
    <article className="text-ink">
      <header className="flex items-end justify-between gap-6 border-b-4 border-bloom pb-4">
        <div>
          <p className="font-display text-2xl font-semibold text-navy">{shop?.shopName || t('app.name')}</p>
          <p className="text-sm">{[shop?.city, shop?.phone].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="text-end">
          <h1 className="font-display text-xl font-semibold">{t('report.sheetTitle')}</h1>
          <p className="text-sm">{label(data.key)}</p>
        </div>
      </header>
      <dl className="my-5 grid grid-cols-5 gap-4">
        {figures.map(([name, value]) => (
          <div key={name}>
            <dt className="text-xs text-muted">{name}</dt>
            <dd className="mt-1 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="font-display mt-6 mb-1 text-lg font-semibold text-navy">{t('report.products')}</h2>
      {data.products.length ? (
        <Table
          heads={[t('crud.product'), t('crud.quantity'), t('table.amount')]}
          rows={data.products.map((product) => ({ key: product.id, cells: [product.name, number(product.qty), money(product.total)] }))}
        />
      ) : <p className="text-sm">{t('report.empty')}</p>}
      {data.rows.length ? (
        <>
          <h2 className="font-display mt-6 mb-1 text-lg font-semibold text-navy">{t('report.history')}</h2>
          <Table
            heads={[t('report.date'), t('report.salesCount'), t('report.units'), t('report.total'), t('report.profit')]}
            rows={data.rows.map((row) => ({ key: row.key, cells: [label(row.key), number(row.sales), number(row.units), money(row.total), money(row.profit)] }))}
          />
        </>
      ) : null}
      <footer className="mt-6 text-xs text-muted">{t('report.printedOn', { date: formatDateTime(new Date(), i18n.language) })}</footer>
    </article>
  )
}

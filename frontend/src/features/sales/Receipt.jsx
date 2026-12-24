import { useTranslation } from 'react-i18next'
import { formatCurrency, formatDateTime } from '../../utils/format'

export default function Receipt({ sale, shop, mode = 'a4' }) {
  const { t, i18n } = useTranslation()
  if (!sale) return null

  const clientLabel = sale.clientName || t('pos.walkIn')

  return (
    <article className={mode === 'ticket' ? 'receipt-ticket mx-auto w-[72mm] text-xs' : 'receipt-a4 text-sm'}>
      <header className="mb-4 border-b border-line pb-3 text-center">
        <h2 className="text-lg font-semibold">{shop?.shopName || t('app.name')}</h2>
        <p>{shop?.city}</p>
        <p>{shop?.phone}</p>
        <p className="mt-2 font-medium">{t('pos.receipt')}</p>
        <p>{sale.reference}</p>
        <p>{formatDateTime(sale.date, i18n.language)}</p>
      </header>
      <p className="mb-3">
        {t('crud.client')}: {clientLabel}
      </p>
      <table className="mb-3 w-full">
        <thead>
          <tr className="border-b border-line text-start">
            <th className="py-1 text-start font-medium">{t('crud.product')}</th>
            <th className="py-1 text-end font-medium">{t('crud.qty')}</th>
            <th className="py-1 text-end font-medium">{t('table.amount')}</th>
          </tr>
        </thead>
        <tbody>
          {(sale.items || []).map((item) => (
            <tr key={`${item.productId}-${item.name}`} className="border-b border-line">
              <td className="py-1">{item.name}</td>
              <td className="py-1 text-end">{item.qty}</td>
              <td className="py-1 text-end">{formatCurrency(item.lineTotal ?? item.qty * item.price, i18n.language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="space-y-1">
        <div className="flex justify-between gap-3">
          <dt>{t('pos.subtotal')}</dt>
          <dd>{formatCurrency(sale.subtotal ?? sale.total, i18n.language)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('pos.globalDiscount')}</dt>
          <dd>{formatCurrency(sale.discount || 0, i18n.language)}</dd>
        </div>
        <div className="flex justify-between gap-3 font-semibold">
          <dt>{t('pos.total')}</dt>
          <dd>{formatCurrency(sale.total, i18n.language)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('pos.paymentMethod')}</dt>
          <dd>{t(`pos.method.${sale.paymentMethod || 'cash'}`)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('pos.amountReceived')}</dt>
          <dd>{formatCurrency(sale.amountReceived ?? sale.paid, i18n.language)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('pos.remainingDue')}</dt>
          <dd>{formatCurrency(sale.remainingDue ?? sale.total - sale.paid, i18n.language)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('pos.changeDue')}</dt>
          <dd>{formatCurrency(sale.changeDue || 0, i18n.language)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-center text-xs">{t('pos.thanks')}</p>
    </article>
  )
}

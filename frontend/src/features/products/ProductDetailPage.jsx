import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Badge, { statusTone } from '../../components/ui/Badge'
import DataTable from '../../components/ui/DataTable'
import Skeleton from '../../components/ui/Skeleton'
import StatCard from '../../components/ui/StatCard'
import { useAsync } from '../../hooks/useAsync'
import { getProductSheet } from '../../services/productService'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format'
import { categoryLabel, movementReasonLabel, movementSourceLabel, stockStatusKey } from '../../utils/catalog'
import ProductArt from '../../components/ProductArt'
import { Package } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-sm text-ink">{value || '—'}</p>
    </div>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const { data, loading, error, reload } = useAsync(() => getProductSheet(id), [id])

  if (loading) return <Skeleton className="h-64 w-full" />
  if (error || !data?.product) {
    return (
      <div className="rounded-[28px] border border-white/70 bg-surface p-6 text-center">
        <p className="text-sm text-muted">{t('common.error')}</p>
        <Button className="mt-3" onClick={reload}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  const { product, sales, purchases, movements } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.name}
        subtitle={product.sku}
        actions={
          <Link to="/products">
            <Button variant="secondary">{t('catalog.backToList')}</Button>
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {owner ? <StatCard label={t('catalog.stockValue')} value={formatCurrency(product.stockValue, i18n.language)} icon={Package} /> : null}
        <StatCard label={t('crud.quantity')} value={product.quantity} icon={Package} />
        <StatCard
          label={t('table.status')}
          value={product.active ? t(`status.${stockStatusKey(product.stockStatus)}`) : t('status.inactive')}
          icon={Package}
        />
      </div>

      <section className="rounded-[28px] border border-white/70 bg-surface p-5">
        <div className="mb-4 flex items-start gap-4">
          <ProductArt product={product} className="h-24 w-24 shrink-0 rounded-2xl bg-primary-soft object-cover p-1" />
          <div className="flex flex-wrap gap-2">
          <Badge tone={statusTone[product.stockStatus]}>{t(`status.${stockStatusKey(product.stockStatus)}`)}</Badge>
          <Badge tone={product.active ? 'success' : 'inactive'}>
            {product.active ? t('status.active') : t('status.inactive')}
          </Badge>
          <Badge>{t(`catalog.${product.condition}`)}</Badge>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label={t('catalog.code')} value={product.sku} />
          <DetailItem label={t('catalog.reference')} value={product.reference} />
          <DetailItem label={t('catalog.barcode')} value={product.barcode} />
          <DetailItem label={t('catalog.imei')} value={product.imei} />
          <DetailItem label={t('crud.category')} value={categoryLabel(product.category, t)} />
          <DetailItem label={t('catalog.brandModel')} value={[product.brand, product.model].filter(Boolean).join(' / ')} />
          <DetailItem label={t('catalog.color')} value={product.color} />
          <DetailItem label={t('catalog.capacity')} value={product.capacity} />
          <DetailItem label={t('catalog.warranty')} value={product.warranty} />
          <DetailItem
            label={t('catalog.purchaseDate')}
            value={product.purchaseDate ? formatDate(product.purchaseDate, i18n.language) : ''}
          />
          {owner ? (
            <DetailItem
              label={t('crud.purchasePrice')}
              value={product.purchasePricePending ? t('catalog.purchasePricePending') : formatCurrency(product.purchasePrice, i18n.language)}
            />
          ) : null}
          <DetailItem label={t('crud.salePrice')} value={formatCurrency(product.salePrice, i18n.language)} />
          <DetailItem label={t('crud.minQuantity')} value={product.minQuantity} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">{t('catalog.relatedSales')}</h2>
        <DataTable
          columns={[
            { key: 'reference', label: t('table.reference') },
            { key: 'clientName', label: t('table.client') },
            { key: 'date', label: t('table.date'), render: (row) => formatDateTime(row.date, i18n.language) },
            { key: 'qty', label: t('crud.qty') },
            { key: 'lineTotal', label: t('table.amount'), render: (row) => formatCurrency(row.lineTotal, i18n.language) },
          ]}
          rows={sales}
          emptyTitle={t('catalog.noSales')}
          emptyDescription={t('catalog.noSalesHint')}
        />
      </section>

      {owner ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-ink">{t('catalog.relatedPurchases')}</h2>
          <DataTable
            columns={[
              { key: 'reference', label: t('table.reference') },
              { key: 'supplierName', label: t('crud.supplier') },
              { key: 'date', label: t('table.date'), render: (row) => formatDate(row.date, i18n.language) },
              { key: 'qty', label: t('crud.qty') },
              { key: 'lineTotal', label: t('table.amount'), render: (row) => formatCurrency(row.lineTotal, i18n.language) },
            ]}
            rows={purchases}
            emptyTitle={t('catalog.noPurchases')}
            emptyDescription={t('catalog.noPurchasesHint')}
          />
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">{t('catalog.movements')}</h2>
        <DataTable
          columns={[
            { key: 'date', label: t('catalog.date'), render: (row) => formatDate(row.date, i18n.language) },
            { key: 'type', label: t('catalog.movementType'), render: (row) => t(`catalog.type.${row.type}`) },
            { key: 'quantity', label: t('crud.quantity') },
            { key: 'reason', label: t('crud.reason'), render: (row) => movementReasonLabel(row.reason, t) },
            { key: 'source', label: t('catalog.source'), render: (row) => movementSourceLabel(row.source, t) },
            { key: 'documentRef', label: t('catalog.documentRef') },
            { key: 'note', label: t('catalog.note') },
          ]}
          rows={movements}
          emptyTitle={t('catalog.noMovements')}
          emptyDescription={t('catalog.noMovementsHint')}
        />
      </section>
    </div>
  )
}

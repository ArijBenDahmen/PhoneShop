import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, ScanLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductArt from '../../components/ProductArt'
import { createSale } from '../../services/saleService'
import { createClient, getClients } from '../../services/clientService'
import { getProductCategories, getProducts } from '../../services/productService'
import { categoryLabel } from '../../utils/catalog'
import { getSettings } from '../../services/settingsService'
import { formatCurrency } from '../../utils/format'
import { roundTnd } from '../../utils/calculations'
import { getApiErrorMessage } from '../../utils/apiError'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import Receipt from '../sales/Receipt'
import { printReceipt } from '../sales/printReceipt'

function lineTotal(item) {
  return roundTnd(item.qty * item.price - (Number(item.discount) || 0))
}

function matchesCode(product, code) {
  const value = code.trim().toLowerCase()
  return [product.barcode, product.sku, product.imei, product.reference]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase() === value)
}

export default function PosPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const owner = isOwner(user)
  const scanRef = useRef(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [shelfCategory, setShelfCategory] = useState('')
  const [clients, setClients] = useState([])
  const [shop, setShop] = useState(null)
  const [scan, setScan] = useState('')
  const [cart, setCart] = useState([])
  const [clientId, setClientId] = useState('')
  const [discount, setDiscount] = useState(0)
  const [amountReceived, setAmountReceived] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [clientOpen, setClientOpen] = useState(false)
  const [clientForm, setClientForm] = useState({ name: '', phone: '' })
  const [receiptSale, setReceiptSale] = useState(null)
  const [printMode, setPrintMode] = useState('a4')
  const [saving, setSaving] = useState(false)

  const loadCatalog = async () => {
    const [productList, clientList, settings, categoryList] = await Promise.all([
      getProducts(),
      getClients(),
      getSettings(),
      getProductCategories(),
    ])
    setProducts(productList.filter((product) => product.active !== false))
    setClients(clientList)
    setShop(settings)
    setCategories(categoryList)
  }

  useEffect(() => {
    loadCatalog().catch((err) => toast.error(getApiErrorMessage(err, t('common.error'))))
  }, [t])

  useEffect(() => {
    scanRef.current?.focus()
  }, [cart, receiptSale])

  const subtotal = useMemo(() => roundTnd(cart.reduce((sum, item) => sum + lineTotal(item), 0)), [cart])
  const total = roundTnd(Math.max(0, subtotal - (Number(discount) || 0)))
  const received = amountReceived === '' ? total : Number(amountReceived) || 0
  const paid = roundTnd(Math.min(received, total))
  const remainingDue = roundTnd(Math.max(0, total - paid))
  const changeDue = roundTnd(Math.max(0, received - paid))

  const searchHits = useMemo(() => {
    const query = scan.trim().toLowerCase()
    if (query.length < 1) return []
    return products
      .filter((product) =>
        [product.name, product.sku, product.reference, product.barcode, product.imei, product.brand, product.model]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(query)),
      )
      .slice(0, 8)
  }, [products, scan])

  const shelf = useMemo(() => {
    const query = scan.trim().toLowerCase()
    return products
      .filter((product) => !shelfCategory || product.category === shelfCategory)
      .filter(
        (product) =>
          !query ||
          [product.name, product.sku, product.reference, product.barcode, product.imei, product.brand, product.model]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(query)),
      )
      .slice(0, 24)
  }, [products, scan, shelfCategory])

  const addProduct = (product) => {
    if (!product) return
    if (product.quantity <= 0) {
      toast.error(t('pos.outOfStock'))
      return
    }
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id)
      if (existing) {
        if (product.imei) {
          toast.error(t('catalog.imeiQuantity'))
          return current
        }
        if (existing.qty + 1 > product.quantity) {
          toast.error(t('pos.insufficientStock'))
          return current
        }
        return current.map((item) => (item.productId === product.id ? { ...item, qty: item.qty + 1 } : item))
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          qty: 1,
          price: product.salePrice,
          discount: 0,
          stock: product.quantity,
          imei: product.imei,
        },
      ]
    })
    setScan('')
  }

  const onScanSubmit = (event) => {
    event.preventDefault()
    const code = scan.trim()
    if (!code) return
    const exact = products.find((product) => matchesCode(product, code))
    if (exact) {
      addProduct(exact)
      return
    }
    if (searchHits.length === 1) {
      addProduct(searchHits[0])
      return
    }
    toast.error(t('pos.productNotFound'))
  }

  const updateLine = (productId, patch) => {
    setCart((current) =>
      current.map((item) => {
        if (item.productId !== productId) return item
        const next = { ...item, ...patch }
        next.qty = Math.max(1, Number(next.qty) || 1)
        if (next.imei) next.qty = 1
        if (next.qty > next.stock) next.qty = next.stock
        next.price = Math.max(0, Number(next.price) || 0)
        next.discount = Math.max(0, Number(next.discount) || 0)
        return next
      }),
    )
  }

  const validateSale = async () => {
    if (!cart.length) {
      toast.error(t('pos.emptyCart'))
      return
    }
    if (remainingDue > 0 && !clientId) {
      toast.error(t('pos.clientRequired'))
      return
    }
    setSaving(true)
    try {
      const sale = await createSale({
        clientId: clientId || null,
        discount: owner ? Number(discount) || 0 : 0,
        amountReceived: received,
        paymentMethod,
        items: cart.map((item) => ({
          productId: item.productId,
          qty: item.qty,
          price: item.price,
          discount: owner ? Number(item.discount) || 0 : 0,
        })),
      })
      setReceiptSale(sale)
      setCart([])
      setDiscount(0)
      setAmountReceived('')
      setClientId('')
      await loadCatalog()
      toast.success(t('pos.saleSaved'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    } finally {
      setSaving(false)
    }
  }

  const createQuickClient = async () => {
    try {
      const client = await createClient(clientForm)
      setClients((current) => [...current, client])
      setClientId(client.id)
      setClientOpen(false)
      setClientForm({ name: '', phone: '' })
      toast.success(t('crud.created'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    }
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader title={t('pages.pos.title')} subtitle={t('pages.pos.subtitle')} />
        <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
          <section className="space-y-4">
            <form onSubmit={onScanSubmit} className="rounded-3xl bg-surface p-4">
              <Input
                ref={scanRef}
                label={t('pos.scanLabel')}
                hint={t('pos.scanHint')}
                value={scan}
                onChange={(event) => setScan(event.target.value)}
                placeholder={t('pos.scanPlaceholder')}
                autoComplete="off"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              {[
                ['', t('catalog.allCategories')],
                ...categories.map((item) => [item, categoryLabel(item, t)]),
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shelfCategory === value}
                  onClick={() => setShelfCategory(value)}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300 ${shelfCategory === value ? 'accent' : 'bg-white/70 hover:bg-primary-soft hover:text-primary'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
              {shelf.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addProduct(product)}
                  className="lift group flex flex-col rounded-3xl bg-surface p-2.5 text-start active:scale-95"
                >
                  <span className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-white to-primary-soft">
                    <ProductArt product={product} className="h-4/5 w-4/5 drop-shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3" />
                  </span>
                  <span className="mt-2 line-clamp-2 px-1 text-sm font-bold text-ink">{product.name}</span>
                  <span className={`px-1 text-xs font-semibold ${product.quantity > 0 ? 'text-success' : 'text-danger'}`}>
                    {product.quantity > 0 ? `${t('crud.qty')} : ${product.quantity}` : t('pos.outOfStock')}
                  </span>
                  <span className="mt-auto flex items-center justify-between gap-2 px-1 pt-2">
                    <span className="text-sm font-extrabold">{formatCurrency(product.salePrice, i18n.language)}</span>
                    <span className="accent flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-90">
                      <Plus size={18} />
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-3xl bg-surface">
              <table className="hidden w-full text-sm md:table">
                <thead className="bg-white/50 text-muted">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">{t('crud.product')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('crud.qty')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('crud.price')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('pos.lineDiscount')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('table.amount')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('crud.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.productId} className="border-t border-line">
                      <td className="px-3 py-2">{item.name}</td>
                      <td className="px-3 py-2">
                        <input
                          className="h-9 w-16 rounded-lg border border-line px-2"
                          type="number"
                          min="1"
                          max={item.imei ? 1 : item.stock}
                          value={item.qty}
                          onChange={(event) => updateLine(item.productId, { qty: event.target.value })}
                        />
                      </td>
                      <td className="px-3 py-2">
                        {owner ? (
                          <input
                            className="h-9 w-24 rounded-lg border border-line px-2"
                            type="number"
                            step="0.001"
                            value={item.price}
                            onChange={(event) => updateLine(item.productId, { price: event.target.value })}
                          />
                        ) : (
                          formatCurrency(item.price, i18n.language)
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {owner ? (
                          <input
                            className="h-9 w-24 rounded-lg border border-line px-2"
                            type="number"
                            step="0.001"
                            value={item.discount}
                            onChange={(event) => updateLine(item.productId, { discount: event.target.value })}
                          />
                        ) : (
                          formatCurrency(0, i18n.language)
                        )}
                      </td>
                      <td className="px-3 py-2">{formatCurrency(lineTotal(item), i18n.language)}</td>
                      <td className="px-3 py-2">
                        <Button size="sm" variant="ghost" onClick={() => setCart((current) => current.filter((row) => row.productId !== item.productId))}>
                          {t('pos.remove')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-3 p-3 md:hidden">
                {cart.map((item) => (
                  <article key={item.productId} className="rounded-xl border border-line p-3">
                    <p className="font-medium">{item.name}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Input label={t('crud.qty')} type="number" value={item.qty} onChange={(event) => updateLine(item.productId, { qty: event.target.value })} />
                      {owner ? (
                        <>
                          <Input label={t('crud.price')} type="number" step="0.001" value={item.price} onChange={(event) => updateLine(item.productId, { price: event.target.value })} />
                          <Input label={t('pos.lineDiscount')} type="number" step="0.001" value={item.discount} onChange={(event) => updateLine(item.productId, { discount: event.target.value })} />
                        </>
                      ) : (
                        <p className="col-span-2 text-sm">{t('crud.price')}: {formatCurrency(item.price, i18n.language)}</p>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span>{formatCurrency(lineTotal(item), i18n.language)}</span>
                      <Button size="sm" variant="ghost" onClick={() => setCart((current) => current.filter((row) => row.productId !== item.productId))}>
                        {t('pos.remove')}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
              {!cart.length ? (
                <p className="flex items-center justify-center gap-2 p-8 text-sm text-muted">
                  <ScanLine size={16} />
                  {t('pos.emptyCart')}
                </p>
              ) : null}
            </div>
          </section>

          <aside className="space-y-4 self-start rounded-3xl bg-surface p-5 xl:sticky xl:top-24">
            <Select label={t('crud.client')} value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">{t('pos.walkIn')}</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
            <Button variant="secondary" className="w-full" onClick={() => setClientOpen(true)}>
              {t('pos.quickClient')}
            </Button>
            {owner ? (
              <Input label={t('pos.globalDiscount')} type="number" step="0.001" value={discount} onChange={(event) => setDiscount(event.target.value)} />
            ) : null}
            <Select label={t('pos.paymentMethod')} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="cash">{t('pos.method.cash')}</option>
              <option value="card">{t('pos.method.card')}</option>
              <option value="transfer">{t('pos.method.transfer')}</option>
              <option value="other">{t('pos.method.other')}</option>
            </Select>
            <Input
              label={t('pos.amountReceived')}
              type="number"
              step="0.001"
              value={amountReceived}
              onChange={(event) => setAmountReceived(event.target.value)}
            />
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>{t('pos.subtotal')}</dt><dd>{formatCurrency(subtotal, i18n.language)}</dd></div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 border-y border-line py-3 text-xl font-extrabold"><dt>{t('pos.total')}</dt><dd>{formatCurrency(total, i18n.language)}</dd></div>
              <div className="flex justify-between"><dt>{t('pos.remainingDue')}</dt><dd>{formatCurrency(remainingDue, i18n.language)}</dd></div>
              <div className="flex justify-between"><dt>{t('pos.changeDue')}</dt><dd>{formatCurrency(changeDue, i18n.language)}</dd></div>
            </dl>
            <Button className="w-full" onClick={validateSale} disabled={saving}>
              {saving ? t('crud.saving') : t('pos.validate')}
            </Button>
          </aside>
        </div>
      </div>

      <Modal
        open={clientOpen}
        title={t('pos.quickClient')}
        onClose={() => setClientOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClientOpen(false)}>{t('header.cancel')}</Button>
            <Button onClick={createQuickClient}>{t('crud.save')}</Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Input label={t('crud.name')} value={clientForm.name} onChange={(event) => setClientForm({ ...clientForm, name: event.target.value })} />
          <Input label={t('crud.phone')} value={clientForm.phone} onChange={(event) => setClientForm({ ...clientForm, phone: event.target.value })} />
        </div>
      </Modal>

      <Modal
        open={Boolean(receiptSale)}
        title={t('pos.receipt')}
        onClose={() => setReceiptSale(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setPrintMode('a4'); printReceipt('a4') }}>{t('pos.printA4')}</Button>
            <Button variant="secondary" onClick={() => { setPrintMode('ticket'); printReceipt('ticket') }}>{t('pos.printTicket')}</Button>
            <Button onClick={() => setReceiptSale(null)}>{t('common.close')}</Button>
          </>
        }
      >
        <Receipt sale={receiptSale} shop={shop} mode={printMode} />
      </Modal>

      {receiptSale ? (
        <div id="receipt-print" className="hidden">
          <Receipt sale={receiptSale} shop={shop} mode={printMode} />
        </div>
      ) : null}
    </div>
  )
}

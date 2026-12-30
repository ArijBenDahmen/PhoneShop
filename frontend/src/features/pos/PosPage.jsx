import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, ScanLine } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductThumb from '../../components/ProductThumb'
import BarcodeScanner from '../../components/BarcodeScanner'
import { createSale } from '../../services/saleService'
import { createClient, getClients } from '../../services/clientService'
import { getProducts, lookupProductCode } from '../../services/productService'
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
  return [product.barcode, product.sku, product.imei, product.reference, ...(product.imeis || [])]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase() === value)
}

function looksLikeImei(code) {
  return /^\d{14,16}$/.test(code)
}

function samePhone(left, right) {
  return String(left || '').replace(/\D/g, '') === String(right || '').replace(/\D/g, '')
}

export default function PosPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const owner = isOwner(user)
  const scanRef = useRef(null)
  const [products, setProducts] = useState([])
  const [shelfCategory, setShelfCategory] = useState('')
  const [clients, setClients] = useState([])
  const [shop, setShop] = useState(null)
  const [scan, setScan] = useState('')
  const [cart, setCart] = useState([])
  const [discount, setDiscount] = useState(0)
  const [amountReceived, setAmountReceived] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [moreOpen, setMoreOpen] = useState(false)
  const [credit, setCredit] = useState(false)
  const [creditForm, setCreditForm] = useState({ name: '', phone: '' })
  const [receiptSale, setReceiptSale] = useState(null)
  const [printMode, setPrintMode] = useState('a4')
  const [saving, setSaving] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [unknownCode, setUnknownCode] = useState('')

  const loadCatalog = async () => {
    const [productList, clientList, settings] = await Promise.all([
      getProducts(),
      getClients(),
      getSettings(),
    ])
    setProducts(productList.filter((product) => product.active !== false))
    setClients(clientList)
    setShop(settings)
  }

  useEffect(() => {
    loadCatalog().catch((err) => toast.error(getApiErrorMessage(err, t('common.error'))))
  }, [t])

  useEffect(() => {
    scanRef.current?.focus()
  }, [cart, receiptSale])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))],
    [products],
  )
  const subtotal = useMemo(() => roundTnd(cart.reduce((sum, item) => sum + lineTotal(item), 0)), [cart])
  const total = roundTnd(Math.max(0, subtotal - (owner ? Number(discount) || 0 : 0)))
  const received = credit ? Number(amountReceived) || 0 : total
  const paid = roundTnd(Math.min(received, total))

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

  const addProduct = (product, scannedImei = '') => {
    if (!product) return
    if (product.quantity <= 0) {
      toast.error(t('pos.outOfStock'))
      return
    }
    setUnknownCode('')
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id)
      if (existing) {
        if (scannedImei && (existing.imeis || []).includes(scannedImei)) {
          toast.error(t('pos.imeiAlreadyInCart'))
          return current
        }
        if (product.imeiTracked && !scannedImei && existing.qty >= 1 && (product.imeis || []).length <= 1) {
          toast.error(t('catalog.imeiQuantity'))
          return current
        }
        if (existing.qty + 1 > product.quantity) {
          toast.error(t('pos.insufficientStock'))
          return current
        }
        return current.map((item) => (
          item.productId === product.id
            ? { ...item, qty: item.qty + 1, imeis: scannedImei ? [...(item.imeis || []), scannedImei] : item.imeis }
            : item
        ))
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
          imeis: scannedImei ? [scannedImei] : [],
        },
      ]
    })
    setScan('')
  }

  const applyCode = async (rawCode) => {
    const code = String(rawCode || '').trim()
    if (!code) return
    try {
      const result = await lookupProductCode(code)
      if (result.found) {
        addProduct(result.product, result.matchedImei || (looksLikeImei(code) ? code : ''))
        return
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
      return
    }
    const exact = products.find((product) => matchesCode(product, code))
    if (exact) {
      addProduct(exact)
      return
    }
    if (searchHits.length === 1 && scan.trim() === code) {
      addProduct(searchHits[0])
      return
    }
    setUnknownCode(code)
    toast.error(t('pos.unknownCode'))
  }

  const onScanSubmit = (event) => {
    event.preventDefault()
    applyCode(scan)
  }

  const updateLine = (productId, patch) => {
    setCart((current) =>
      current.map((item) => {
        if (item.productId !== productId) return item
        const next = { ...item, ...patch }
        next.qty = Math.max(1, Number(next.qty) || 1)
        if (next.imeis?.length) next.qty = next.imeis.length
        else if (next.imei) next.qty = 1
        if (next.qty > next.stock) next.qty = next.stock
        next.price = Math.max(0, Number(next.price) || 0)
        next.discount = Math.max(0, Number(next.discount) || 0)
        return next
      }),
    )
  }

  const resolveCreditClient = async () => {
    const name = creditForm.name.trim()
    const phone = creditForm.phone.trim()
    if (!name || !phone) {
      toast.error(t('pos.creditRequired'))
      return null
    }
    const existing = clients.find((client) => samePhone(client.phone, phone))
    if (existing) return existing
    const created = await createClient({ name, phone })
    setClients((current) => [...current, created])
    return created
  }

  const validateSale = async () => {
    if (!cart.length) {
      toast.error(t('pos.emptyCart'))
      return
    }
    setSaving(true)
    try {
      let clientId = null
      if (credit) {
        const client = await resolveCreditClient()
        if (!client) return
        clientId = client.id
      }
      const sale = await createSale({
        clientId,
        discount: owner ? Number(discount) || 0 : 0,
        amountReceived: credit ? paid : total,
        paymentMethod,
        items: cart.map((item) => ({
          productId: item.productId,
          qty: item.qty,
          price: item.price,
          discount: owner ? Number(item.discount) || 0 : 0,
          imeis: item.imeis?.length ? item.imeis : undefined,
        })),
      })
      setReceiptSale(sale)
      setCart([])
      setDiscount(0)
      setAmountReceived('')
      setCredit(false)
      setCreditForm({ name: '', phone: '' })
      setMoreOpen(false)
      await loadCatalog()
      toast.success(t('pos.saleSaved'))
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title={t('nav.sell')}
          actions={
            <Button onClick={() => setScanOpen(true)}>
              <ScanLine size={16} />
              {t('catalog.scan')}
            </Button>
          }
        />
        <div className="grid gap-6 lg:grid-cols-[1fr_330px]">
          <section className="space-y-4">
            <form onSubmit={onScanSubmit} className="">
              <div>
                <div className="min-w-0 flex-1">
                  <Input
                    ref={scanRef}
                    label={t('catalog.scan')}
                    value={scan}
                    onChange={(event) => setScan(event.target.value)}
                    placeholder={t('pos.scanPlaceholder')}
                    autoComplete="off"
                  />
                </div>
              </div>
            </form>

            {unknownCode ? (
              <div className="border border-line rounded-3xl bg-surface p-4">
                <p className="text-sm font-semibold text-ink">{t('pos.unknownCode')}</p>
                <Button
                  className="mt-3"
                  onClick={() => navigate(`/products?new=1&code=${encodeURIComponent(unknownCode)}`)}
                >
                  {t('pos.addThisProduct')}
                </Button>
              </div>
            ) : null}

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
                  className={`min-h-11 rounded-lg border px-4 text-sm font-semibold ${shelfCategory === value ? 'accent border-ink' : 'border-line bg-white hover:bg-soft'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <ul className="border-t border-line">
              {shelf.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => addProduct(product)}
                    className="flex w-full items-center gap-3 border-b border-line py-3 text-start hover:bg-side active:bg-soft"
                  >
                    <ProductThumb product={product} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-bold text-ink">{product.name}</span>
                      <span className={`block text-xs ${product.quantity > 0 ? 'text-muted' : 'text-danger'}`}>
                        {t('crud.quantity')} : {product.quantity}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-ink">{formatCurrency(product.salePrice, i18n.language)}</span>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line">
                      <Plus size={18} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <aside className="space-y-4 self-start border-line lg:sticky lg:top-24 lg:border-s lg:ps-5">
            {!cart.length ? (
              <p className="flex items-center justify-center gap-2 p-6 text-sm text-muted">
                <ScanLine size={16} />
                {t('pos.emptyCart')}
              </p>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <article key={item.productId} className="rounded-2xl bg-soft p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{item.name}</p>
                      <Button size="sm" variant="ghost" onClick={() => setCart((current) => current.filter((row) => row.productId !== item.productId))}>
                        {t('pos.remove')}
                      </Button>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => updateLine(item.productId, { qty: item.qty - 1 })} disabled={item.qty <= 1}>−</Button>
                      <span className="min-w-8 text-center font-bold">{item.qty}</span>
                      <Button size="sm" variant="secondary" onClick={() => updateLine(item.productId, { qty: item.qty + 1 })}>
                        <Plus size={14} />
                      </Button>
                      <span className="ms-auto font-bold">{formatCurrency(lineTotal(item), i18n.language)}</span>
                    </div>
                    {owner && moreOpen ? (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Input label={t('crud.price')} type="number" step="0.001" value={item.price} onChange={(event) => updateLine(item.productId, { price: event.target.value })} />
                        <Input label={t('pos.lineDiscount')} type="number" step="0.001" value={item.discount} onChange={(event) => updateLine(item.productId, { discount: event.target.value })} />
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}

            <p className="flex items-center justify-between border-y border-line py-3 text-xl font-extrabold">
              <span>{t('pos.total')}</span>
              <span>{formatCurrency(total, i18n.language)}</span>
            </p>

            <Button className="h-14 w-full text-lg" onClick={validateSale} disabled={saving || !cart.length}>
              {saving ? t('crud.saving') : t('pos.paid')}
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => setMoreOpen((value) => !value)}>
              {t('pos.more')}
            </Button>

            {moreOpen ? (
              <div className="space-y-3">
                {owner ? (
                  <Input label={t('pos.globalDiscount')} type="number" step="0.001" value={discount} onChange={(event) => setDiscount(event.target.value)} />
                ) : null}
                <Select label={t('pos.paymentMethod')} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  <option value="cash">{t('pos.method.cash')}</option>
                  <option value="card">{t('pos.method.card')}</option>
                  <option value="transfer">{t('pos.method.transfer')}</option>
                  <option value="other">{t('pos.method.other')}</option>
                </Select>
                <label className="flex items-center gap-3 rounded-2xl bg-soft px-4 py-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={credit}
                    onChange={(event) => {
                      setCredit(event.target.checked)
                      if (!event.target.checked) setAmountReceived('')
                    }}
                  />
                  {t('pos.credit')}
                </label>
                {credit ? (
                  <>
                    <Input label={t('pos.creditName')} value={creditForm.name} onChange={(event) => setCreditForm({ ...creditForm, name: event.target.value })} />
                    <Input label={t('pos.creditPhone')} value={creditForm.phone} onChange={(event) => setCreditForm({ ...creditForm, phone: event.target.value })} />
                    <Input
                      label={t('pos.amountReceived')}
                      type="number"
                      step="0.001"
                      value={amountReceived}
                      onChange={(event) => setAmountReceived(event.target.value)}
                    />
                  </>
                ) : null}
              </div>
            ) : null}
          </aside>
        </div>
      </div>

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

      <BarcodeScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onDetected={(code) => {
          setScanOpen(false)
          applyCode(code)
        }}
      />
    </div>
  )
}

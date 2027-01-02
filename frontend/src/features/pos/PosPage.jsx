import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Plus, ScanLine, ShoppingCart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Modal from '../../components/ui/Modal'
import ProductArt from '../../components/ProductArt'
import BarcodeScanner from '../../components/BarcodeScanner'
import Skeleton from '../../components/ui/Skeleton'
import { useAsync } from '../../hooks/useAsync'
import { useScanner } from '../../hooks/useScanner'
import { normalizeScan } from '../../utils/scanCode'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { createSale } from '../../services/saleService'
import { getProducts, lookupProductCode } from '../../services/productService'
import { categoryLabel } from '../../utils/catalog'
import { getSettings } from '../../services/settingsService'
import { formatCurrency } from '../../utils/format'
import { roundTnd } from '../../utils/calculations'
import { getApiErrorMessage } from '../../utils/apiError'
import { useAuth } from '../../app/AuthContext'
import { isOwner } from '../../utils/permissions'
import Receipt from '../sales/Receipt'
import PrintSheet from '../../components/PrintSheet'
import { printSheet } from '../../utils/print'
import { indexProducts, searchShelf } from './catalogSearch'

function lineTotal(item) {
  return roundTnd(item.qty * item.price - (Number(item.discount) || 0))
}

function matchesCode(product, code) {
  const value = code.trim().toLowerCase()
  return [product.barcode, product.sku, product.imei, product.reference, ...(product.imeis || [])]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase() === value)
}

export default function PosPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const owner = isOwner(user)
  const scanRef = useRef(null)
  const mobile = !useMediaQuery('(min-width: 64rem)')
  const [cartOpen, setCartOpen] = useState(false)
  const catalog = useAsync(getProducts, [])
  const { data: shop } = useAsync(getSettings, [])
  const products = useMemo(() => (catalog.data || []).filter((product) => product.active !== false), [catalog.data])
  const [shelfCategory, setShelfCategory] = useState('')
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
  const [pendingScans, setPendingScans] = useState(0)
  const [unknownCode, setUnknownCode] = useState('')

  useEffect(() => {
    if (!receiptSale && window.matchMedia('(pointer: fine) and (hover: hover)').matches) {
      scanRef.current?.focus({ preventScroll: true })
    }
  }, [receiptSale])

  const subtotal = useMemo(() => roundTnd(cart.reduce((sum, item) => sum + lineTotal(item), 0)), [cart])
  const total = roundTnd(Math.max(0, subtotal - (owner ? Number(discount) || 0 : 0)))
  const received = credit ? Number(amountReceived) || 0 : total
  const paid = roundTnd(Math.min(received, total))
  const needsContact = credit && paid < total

  const searchIndex = useMemo(() => indexProducts(products), [products])
  const categories = useMemo(
    () => [...new Set(searchIndex.map((entry) => entry.category).filter(Boolean))],
    [searchIndex],
  )
  const shelf = useMemo(() => searchShelf(searchIndex, scan, shelfCategory), [searchIndex, scan, shelfCategory])

  const addProduct = (product, scannedImei = '') => {
    if (!product || saving) return
    if (product.quantity <= 0 || product.active === false) {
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
        if (product.imeiTracked && (!scannedImei || !existing.imeis.length)) {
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
          imeiTracked: product.imeiTracked,
          imeis: scannedImei ? [scannedImei] : [],
        },
      ]
    })
    if (window.matchMedia('(pointer: fine) and (hover: hover)').matches) scanRef.current?.focus({ preventScroll: true })
    else scanRef.current?.blur()
  }

  const applyCode = async (rawCode) => {
    const code = normalizeScan(rawCode)
    if (!code || saving) return
    setScan('')
    setUnknownCode('')
    setPendingScans((count) => count + 1)
    try {
      const result = await lookupProductCode(code)
      if (result.found) {
        addProduct(result.product, result.matchedImei)
        return
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
      return
    } finally {
      setPendingScans((count) => count - 1)
    }
    const exact = products.find((product) => matchesCode(product, code))
    if (exact) {
      addProduct(exact, exact.imeis?.find((imei) => imei === code))
      return
    }
    if (shelf.length === 1 && scan.trim() === code && shelf[0].name.toLowerCase().includes(code.toLowerCase())) {
      addProduct(shelf[0])
      return
    }
    setUnknownCode(code)
    toast.error(t('pos.unknownCode'))
  }

  // le lecteur USB marche où que soit le curseur, même si le reçu précédent est encore ouvert
  useScanner((code) => {
    setReceiptSale(null)
    applyCode(code)
  }, !scanOpen)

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
        else if (next.imeiTracked) next.qty = 1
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
    if (needsContact && (!creditForm.name.trim() || !creditForm.phone.trim())) {
      toast.error(t('pos.creditRequired'))
      return
    }
    if (needsContact && creditForm.phone.replace(/\D/g, '').length < 8) {
      toast.error(t('crud.phoneInvalid'))
      return
    }
    setSaving(true)
    try {
      const sale = await createSale({
        ...(needsContact ? { clientName: creditForm.name.trim(), clientPhone: creditForm.phone.trim() } : {}),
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
      setCartOpen(false)
      setReceiptSale(sale)
      setCart([])
      setDiscount(0)
      setAmountReceived('')
      setCredit(false)
      setCreditForm({ name: '', phone: '' })
      setMoreOpen(false)
      setPaymentMethod('cash')
      toast.success(t('pos.saleSaved'))
      await catalog.reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
    } finally {
      setSaving(false)
    }
  }

  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  const checkout = (
    <Button className="min-h-12 grow" onClick={validateSale} disabled={saving || pendingScans > 0 || !cart.length || catalog.loading || !!catalog.error}>
      {saving ? t('crud.saving') : t(needsContact ? 'pos.validateCredit' : 'pos.paid')}
    </Button>
  )

  const renderCart = () => (
    <div className="space-y-4">
      {cart.map((item) => (
        <article key={item.productId} className="rounded-lg bg-soft p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 font-semibold [overflow-wrap:anywhere]">{item.name}</p>
            <Button size="sm" variant="ghost" onClick={() => {
              if (cart.length === 1) setCartOpen(false)
              setCart((current) => current.filter((row) => row.productId !== item.productId))
            }}>
              {t('pos.remove')}
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button variant="secondary" aria-label={t('pos.less')} onClick={() => updateLine(item.productId, { qty: item.qty - 1 })} disabled={item.qty <= 1 || !!item.imeis.length}>−</Button>
            <span className="min-w-6 text-center font-bold">{item.qty}</span>
            <Button variant="secondary" aria-label={t('pos.moreQty')} onClick={() => updateLine(item.productId, { qty: item.qty + 1 })} disabled={item.qty >= item.stock || item.imeiTracked}>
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
      <Button variant="secondary" className="w-full" aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}>
        {t(owner ? 'pos.options' : 'pos.paymentOptions')} <ChevronDown size={16} className={moreOpen ? 'rotate-180' : ''} />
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
          <label className="flex items-center gap-3 rounded-lg bg-soft px-4 py-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={credit}
              onChange={(event) => {
                setCredit(event.target.checked)
                if (!event.target.checked) setAmountReceived('')
              }}
            />
            {t('pos.credit')}
          </label>
        </div>
      ) : null}
      {credit ? (
        <div className="space-y-3">
          <Input label={t('pos.amountReceived')} type="number" step="0.001" placeholder="0" value={amountReceived} onChange={(event) => setAmountReceived(event.target.value)} />
          <p className="text-sm font-semibold">{t('pos.remainingDue')} : {formatCurrency(total - paid, i18n.language)}</p>
          {needsContact && (
            <>
              <Input label={t('pos.creditName')} aria-required value={creditForm.name} onChange={(event) => setCreditForm({ ...creditForm, name: event.target.value })} />
              <Input label={t('pos.creditPhone')} aria-required type="tel" dir="ltr" value={creditForm.phone} onChange={(event) => setCreditForm({ ...creditForm, phone: event.target.value })} />
            </>
          )}
        </div>
      ) : null}
    </div>
  )

  const totalLabel = (
    <div className="flex flex-col justify-center">
      <span className="text-xs text-muted">{t('pos.total')}</span>
      <strong className="font-display text-lg font-semibold">{formatCurrency(total, i18n.language)}</strong>
    </div>
  )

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
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          <section className="min-w-0 space-y-3 max-lg:pb-20">
            <form onSubmit={onScanSubmit}>
              <Input
                ref={scanRef}
                aria-label={t('pos.scanLabel')}
                value={scan}
                onChange={(event) => { setScan(event.target.value); setUnknownCode('') }}
                placeholder={t('pos.scanPlaceholder')}
                enterKeyHint="search"
                autoComplete="off"
              />
            </form>

            {unknownCode ? (
              <div className="card p-4">
                <p className="text-sm font-semibold text-ink">{t('pos.unknownCode')}</p>
                <Button
                  className="mt-3"
                  onClick={() => navigate(`/products?new=1&code=${encodeURIComponent(unknownCode)}`)}
                >
                  {t('pos.addThisProduct')}
                </Button>
              </div>
            ) : null}

            <div className="flex gap-2 overflow-x-auto pt-1 pb-2 lg:flex-wrap">
              {[
                ['', t('catalog.allCategories')],
                ...categories.map((item) => [item, categoryLabel(item, t)]),
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shelfCategory === value}
                  onClick={() => setShelfCategory(value)}
                  className={`min-h-11 shrink-0 rounded-lg border px-3 text-sm font-semibold ${shelfCategory === value ? 'key key-primary accent border-primary' : 'key border-line-strong bg-white text-ink hover:bg-side'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {catalog.error ? (
              <Button variant="secondary" onClick={catalog.reload}>{t('common.retry')}</Button>
            ) : catalog.loading ? <Skeleton className="h-40" /> : !shelf.length && !unknownCode ? (
              <p className="py-4 text-sm text-muted">{t('header.searchEmpty')}</p>
            ) : null}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {!catalog.error && !catalog.loading && shelf.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    disabled={saving || product.quantity <= 0}
                    onClick={() => { setScan(''); addProduct(product) }}
                    className="card lift group flex h-full w-full flex-col p-2.5 text-start disabled:opacity-60"
                  >
                    <span className="relative flex h-28 items-center justify-center rounded-xl bg-primary-soft sm:h-32">
                      <ProductArt product={product} className="h-24 w-24 sm:h-28 sm:w-28" />
                      <span className="absolute end-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white opacity-0 transition-opacity group-hover:opacity-100 group-disabled:hidden">
                        <Plus size={18} />
                      </span>
                    </span>
                    <span className="mt-2.5 line-clamp-2 px-1 text-sm font-semibold text-ink">{product.name}</span>
                    <span className={`block px-1 text-xs ${product.quantity > 0 ? 'text-muted' : 'text-danger'}`}>
                      {product.quantity > 0 ? `${t('crud.quantity')} : ${product.quantity}` : t('status.out')}
                    </span>
                    <span className="mt-auto px-1 pt-2 pb-1 font-semibold text-primary">{formatCurrency(product.salePrice, i18n.language)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {mobile ? (
            cart.length > 0 && (
              <div className="fixed inset-x-0 bottom-[var(--bottom-nav)] z-20 border-t border-line bg-surface px-4 py-2">
                <Button className="min-h-12 w-full" onClick={() => setCartOpen(true)}>
                  <ShoppingCart size={20} />
                  {t('pos.cart')} ({count}) · {formatCurrency(total, i18n.language)}
                </Button>
              </div>
            )
          ) : (
            <aside className="card sticky top-24 max-h-[calc(100dvh-7.5rem)] space-y-4 self-start overflow-y-auto p-4">
              {cart.length ? renderCart() : <p className="p-6 text-center text-sm text-muted">{t('pos.emptyCart')}</p>}
              <div className="flex gap-4">{totalLabel}{checkout}</div>
            </aside>
          )}
        </div>
      </div>

      {mobile && cartOpen && cart.length > 0 && (
        <Modal
          open
          title={`${t('pos.cart')} (${count})`}
          onClose={() => setCartOpen(false)}
          footer={<>{totalLabel}{checkout}</>}
        >
          {renderCart()}
        </Modal>
      )}

      <Modal
        open={Boolean(receiptSale)}
        title={t('pos.receipt')}
        onClose={() => setReceiptSale(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => { printSheet('a4', { prepare: () => setPrintMode('a4') }) }}>{t('pos.printA4')}</Button>
            <Button variant="secondary" onClick={() => { printSheet('ticket', { prepare: () => setPrintMode('ticket') }) }}>{t('pos.printTicket')}</Button>
            <Button onClick={() => setReceiptSale(null)}>{t('common.close')}</Button>
          </>
        }
      >
        <Receipt sale={receiptSale} shop={shop} mode={printMode} />
      </Modal>

      {receiptSale ? (
        <PrintSheet>
          <Receipt sale={receiptSale} shop={shop} mode={printMode} />
        </PrintSheet>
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

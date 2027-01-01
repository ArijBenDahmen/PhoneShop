import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import { addProductStock } from '../../services/stockService'
import { getApiErrorMessage } from '../../utils/apiError'
import { stockEntry } from './stockEntry'

export default function AddStockModal({ product, onClose, onSaved }) {
  const { t } = useTranslation()
  const [quantity, setQuantity] = useState('1')
  const [entries, setEntries] = useState([])
  const [saving, setSaving] = useState(false)
  const { valid, ready, visible, imeis } = stockEntry(quantity, product.imeiTracked, entries)

  const save = async () => {
    if (!ready || saving) return
    setSaving(true)
    try {
      await addProductStock({ productId: product.id, quantity: Number(quantity), imeis })
      toast.success(t('catalog.stockAdded'))
      onClose()
      onSaved()
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title={t('catalog.addStockTitle')}
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{t('header.cancel')}</Button>
          <Button disabled={saving || !ready} onClick={save}>
            {saving ? t('crud.saving') : t('crud.save')}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-sm font-semibold">{product.name}</p>
        <Input
          label={t('crud.quantity')}
          type="number"
          min="1"
          aria-required
          value={quantity}
          disabled={saving}
          error={!valid && t('catalog.stockQuantityInvalid')}
          onChange={(event) => setQuantity(event.target.value)}
        />
        {Array.from({ length: visible }, (_, index) => (
          <Input
            key={index}
            label={`${t('catalog.imeiUnit')} ${index + 1} / ${quantity}`}
            aria-required
            dir="ltr"
            autoComplete="off"
            value={entries[index] || ''}
            disabled={saving}
            onChange={(event) => {
              const next = entries.slice()
              next[index] = event.target.value
              setEntries(next)
            }}
          />
        ))}
      </div>
    </Modal>
  )
}

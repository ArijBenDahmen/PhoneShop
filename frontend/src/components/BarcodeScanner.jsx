import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { useTranslation } from 'react-i18next'
import Button from './ui/Button'
import Modal from './ui/Modal'

export default function BarcodeScanner({ open, onClose, onDetected }) {
  const { t } = useTranslation()
  const scannerRef = useRef(null)
  const handled = useRef(false)
  const onDetectedRef = useRef(onDetected)
  const [error, setError] = useState('')
  const regionId = 'phoneshop-barcode-reader'
  onDetectedRef.current = onDetected

  useEffect(() => {
    if (!open) return undefined
    handled.current = false
    setError('')
    const scanner = new Html5Qrcode(regionId)
    scannerRef.current = scanner

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: { width: 240, height: 160 } },
        (decoded) => {
          if (handled.current) return
          handled.current = true
          onDetectedRef.current(String(decoded || '').trim())
        },
        () => {},
      )
      .catch(() => {
        setError(t('catalog.scanCameraError'))
      })

    return () => {
      const current = scannerRef.current
      scannerRef.current = null
      if (!current) return
      current
        .stop()
        .then(() => current.clear())
        .catch(() => {})
    }
  }, [open, t])

  return (
    <Modal
      open={open}
      title={t('catalog.scan')}
      onClose={onClose}
      footer={<Button variant="secondary" onClick={onClose}>{t('common.close')}</Button>}
    >
      <p className="mb-3 text-sm text-muted">{t('catalog.scanHint')}</p>
      <div id={regionId} className="overflow-hidden rounded-2xl bg-black" />
      {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
    </Modal>
  )
}

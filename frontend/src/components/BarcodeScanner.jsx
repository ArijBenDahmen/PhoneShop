import { useEffect, useEffectEvent, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from './ui/Button'
import Modal from './ui/Modal'

function Camera({ onDetected }) {
  const { t } = useTranslation()
  const regionId = useId()
  const detect = useEffectEvent(onDetected)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let closed = false
    let handled = false
    let scanner
    const start = async () => {
      const { Html5Qrcode } = await import('html5-qrcode')
      if (closed) return
      scanner = new Html5Qrcode(regionId)
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: (width, height) => ({
          width: Math.min(240, Math.floor(width * 0.9)),
          height: Math.min(160, Math.floor(height * 0.8)),
        }) },
        (decoded) => {
          if (closed || handled) return
          handled = true
          detect(String(decoded || '').trim())
        },
        () => {},
      )
      if (!closed) setStatus('ready')
    }

    const started = start().catch(() => {
      if (!closed) setStatus('error')
    })
    return () => {
      closed = true
      // Permission may still be pending when the user closes the scanner.
      started.then(() => scanner?.isScanning && scanner.stop()).catch(() => {})
    }
  }, [regionId])

  return (
    <>
      <div id={regionId} className="overflow-hidden rounded-2xl bg-black" />
      {status === 'loading' ? <p role="status">{t('common.loading')}</p> : null}
      {status === 'error' ? <p role="alert" className="mt-3 text-sm text-danger">{t('catalog.scanCameraError')}</p> : null}
    </>
  )
}

export default function BarcodeScanner({ open, onClose, onDetected }) {
  const { t } = useTranslation()
  return (
    <Modal
      open={open}
      title={t('catalog.scan')}
      onClose={onClose}
      raised
      footer={<Button variant="secondary" onClick={onClose}>{t('common.close')}</Button>}
    >
      <p className="mb-3 text-sm text-muted">{t('catalog.scanHint')}</p>
      <Camera onDetected={onDetected} />
    </Modal>
  )
}

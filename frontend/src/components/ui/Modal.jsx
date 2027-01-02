import { useEffectEvent, useId, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from './Button'

const dialogs = []
let previousOverflow

export default function Modal({ open, title, onClose, children, footer, wide = false, raised = false }) {
  const { t } = useTranslation()
  const titleId = useId()
  const panel = useRef(null)
  const close = useEffectEvent(() => onClose?.())

  useLayoutEffect(() => {
    if (!open) return undefined
    const element = panel.current
    const opener = document.activeElement
    if (!dialogs.length) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    dialogs.push(element)
    element.focus({ preventScroll: true })
    const onKey = (event) => {
      if (dialogs.at(-1) !== element) return
      if (event.key === 'Escape') close()
      if (event.key !== 'Tab') return
      const controls = [...element.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex="0"]')]
        .filter((item) => !item.disabled && item.tabIndex >= 0 && item.getClientRects().length)
      const first = controls[0]
      const last = controls.at(-1)
      if (document.activeElement === element || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      dialogs.splice(dialogs.indexOf(element), 1)
      if (!dialogs.length) document.body.style.overflow = previousOverflow
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className={`fixed inset-0 flex items-end justify-center sm:items-center sm:p-4 ${raised ? 'z-[60]' : 'z-50'}`}>
      <button
        type="button"
        tabIndex={-1}
        className="fade absolute inset-0 bg-navy/60"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-labelledby={titleId}
        aria-modal="true"
        className={`tip-in relative z-10 flex max-h-[95dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-xl outline-none! sm:max-h-[90dvh] sm:rounded-3xl sm:border sm:border-line ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-5">
          <h2 id={titleId} className="font-display text-lg font-bold text-ink sm:text-xl">{title}</h2>
          <Button variant="ghost" size="icon" disabled={!onClose} onClick={onClose} aria-label={t('common.close')}>
            <X size={18} />
          </Button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 [overflow-wrap:anywhere] sm:p-5">{children}</div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line bg-surface px-4 pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] max-sm:[&>button]:grow sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

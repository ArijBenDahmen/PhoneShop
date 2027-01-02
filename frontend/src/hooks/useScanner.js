import { useEffect, useEffectEvent } from 'react'
import { createBurst } from '../utils/scanCode'

const IDLE = 150

function restore(field, value) {
  if (!field?.isConnected || field.value === value) return
  const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * Reçoit les codes du lecteur USB ou Bluetooth, où que soit le curseur.
 * Si le code a été tapé dans un champ (un prix par exemple), le champ reprend sa valeur d'avant.
 */
export function useScanner(onScan, enabled = true) {
  const scanned = useEffectEvent(onScan)

  useEffect(() => {
    if (!enabled) return undefined
    const burst = createBurst()
    let field = null
    let before = ''
    let timer

    const finish = (code) => {
      clearTimeout(timer)
      if (!code) return
      restore(field, before)
      scanned(code)
    }
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return
      const ending = event.key === 'Enter' || event.key === 'Tab'
      if (!ending && event.key.length !== 1) return
      const code = burst.push(event.key, event.timeStamp)
      clearTimeout(timer)
      if (code) {
        event.preventDefault()
        event.stopPropagation()
        finish(code)
        return
      }
      if (ending) return
      if (burst.text.length === 1) {
        field = event.target.matches?.('input, textarea') ? event.target : null
        before = field?.value ?? ''
      }
      timer = setTimeout(() => finish(burst.flush()), IDLE)
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [enabled])
}

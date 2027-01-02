import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// le titre et les boutons de la page s'affichent dans la barre du haut
export default function PageHeader({ title, subtitle, actions }) {
  const [slots, setSlots] = useState(undefined)

  useLayoutEffect(() => {
    const titleSlot = document.getElementById('page-title')
    const actionSlot = document.getElementById('page-actions')
    setSlots(titleSlot && actionSlot ? { titleSlot, actionSlot } : null)
  }, [])

  if (slots === undefined) return null

  if (slots) {
    return (
      <>
        {createPortal(<h1 className="font-display truncate py-1 text-xl font-semibold text-ink">{title}</h1>, slots.titleSlot)}
        {actions ? createPortal(actions, slots.actionSlot) : null}
      </>
    )
  }

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

import { cn } from '../../utils/cn'

// incline la carte vers le curseur, sans effet au toucher
function move(event) {
  if (event.pointerType !== 'mouse') return
  const card = event.currentTarget
  const box = card.getBoundingClientRect()
  // une carte large s'incline moins
  const angle = Math.min(12, 3200 / box.width)
  card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * angle}deg`)
  card.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * angle}deg`)
}

function leave(event) {
  event.currentTarget.style.removeProperty('--rx')
  event.currentTarget.style.removeProperty('--ry')
}

export default function Tilt({ as: Tag = 'div', className, ...props }) {
  return <Tag className={cn('tilt', className)} onPointerMove={move} onPointerLeave={leave} {...props} />
}

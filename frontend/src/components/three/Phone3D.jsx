import { useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn'
import { ProductShape } from '../ProductArt'

// three.js est chargé à part, seulement quand un téléphone 3D s'affiche
export default function Phone3D({ draw, color = '#e2367f', open = 0, turn, tilt, idle, room, label, className }) {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const latest = useRef(null)

  useEffect(() => {
    latest.current = { draw, color, open }
    sceneRef.current?.repaint(draw)
    sceneRef.current?.setColor(color)
    sceneRef.current?.setOpen(open)
  }, [draw, color, open])

  useEffect(() => {
    let active = true
    Promise.all([import('./phoneScene'), document.fonts?.load('600 40px "Readex Pro Variable"').catch(() => null)])
      .then(([{ createPhoneScene }]) => {
        if (!active) return
        sceneRef.current = createPhoneScene(canvasRef.current, { ...latest.current, turn, tilt, idle, room })
        setReady(true)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [turn, tilt, idle, room])

  // sans WebGL, un dessin simple remplace la 3D
  if (failed) {
    return (
      <div className={cn('flex items-center justify-center', className)}>
        <ProductShape kind="phone" color={color} className="h-4/5 max-h-72" />
      </div>
    )
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={cn('block h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing', ready ? 'opacity-100' : 'opacity-0', className)}
    />
  )
}

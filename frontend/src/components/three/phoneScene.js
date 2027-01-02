import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Path,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const W = 7.2
const H = 15
const SCREEN = { w: 6.7, h: 14.5, r: 0.95 }

function roundedRect(target, w, h, r) {
  const x = -w / 2
  const y = -h / 2
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y)
  target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0)
  target.lineTo(x + w, y + h - r)
  target.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  target.lineTo(x + r, y + h)
  target.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
  target.lineTo(x, y + r)
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5)
  return target
}

function plate(w, h, r, depth, material, bevel = 0) {
  const geometry = new ExtrudeGeometry(roundedRect(new Shape(), w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 20,
  })
  geometry.translate(0, 0, -depth / 2 + bevel)
  return new Mesh(geometry, material)
}

/**
 * Téléphone 3D en pièces : vitre, écran, carte, batterie, châssis, bobine, dos, appareil photo.
 * setOpen(0) : téléphone monté. setOpen(1) : vue éclatée.
 */
export function createPhoneScene(canvas, { color, draw, open = 0, turn = -0.5, tilt = 0.12, idle = false, room = 1 }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const environment = pmrem.fromScene(studio, 0.03)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.75
  const sun = new DirectionalLight('#ffffff', 2.4)
  sun.position.set(-8, 14, 16)
  const rim = new DirectionalLight('#ff8fbd', 1.6)
  rim.position.set(14, -4, -8)
  scene.add(sun, rim)

  const camera = new PerspectiveCamera(26, 1, 1, 200)
  const phone = new Group()
  scene.add(phone)

  const shell = new MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 })
  const frameMetal = new MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.24 })
  const dark = new MeshStandardMaterial({ color: '#0c1533', metalness: 0.4, roughness: 0.45 })
  const board = new MeshStandardMaterial({ color: '#17389f', metalness: 0.15, roughness: 0.6 })
  const cell = new MeshStandardMaterial({ color: '#eef2ff', metalness: 0.1, roughness: 0.5 })
  const pink = new MeshStandardMaterial({ color: '#e2367f', metalness: 0.35, roughness: 0.35 })
  const steel = new MeshStandardMaterial({ color: '#c9d3f2', metalness: 0.95, roughness: 0.22 })
  const lens = new MeshPhysicalMaterial({ color: '#060b1c', metalness: 0.2, roughness: 0.05, clearcoat: 1 })

  const layers = []
  const layer = (closed, opened, ...meshes) => {
    const group = new Group()
    group.add(...meshes)
    phone.add(group)
    layers.push({ group, closed, opened })
    return group
  }
  const at = (mesh, x, y, z = 0) => {
    mesh.position.set(x, y, z)
    return mesh
  }
  const box = (w, h, d, material) => new Mesh(new BoxGeometry(w, h, d), material)

  // vitre
  const glass = plate(W - 0.12, H - 0.12, 1.14, 0.06, new MeshPhysicalMaterial({
    color: '#dfe8ff', transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0, clearcoat: 1, depthWrite: false,
  }))
  glass.renderOrder = 2
  layer(0.43, 5.6, glass)

  // écran : dessiné dans un canvas 2D pour afficher de vraies données
  const face = document.createElement('canvas')
  face.width = 670
  face.height = 1450
  const texture = new CanvasTexture(face)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  const screenGeometry = new ShapeGeometry(roundedRect(new Shape(), SCREEN.w, SCREEN.h, SCREEN.r), 20)
  const uv = screenGeometry.attributes.uv
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) / SCREEN.w + 0.5, uv.getY(i) / SCREEN.h + 0.5)
  layer(
    0.34, 3.7,
    plate(W - 0.16, H - 0.16, 1.12, 0.1, dark),
    at(new Mesh(screenGeometry, new MeshBasicMaterial({ map: texture, toneMapped: false })), 0, 0, 0.055),
  )

  // carte mère et batterie
  const chips = [[-1.5, 5.6, 1.5, 1.3], [0.4, 5.9, 1.1, 0.8], [1.9, 5.4, 0.9, 1.6], [0.3, 4.6, 1.3, 0.9], [-1.7, 4, 0.8, 0.8]]
  layer(
    0.02, 1.7,
    at(plate(6, 4.3, 0.5, 0.14, board), 0, 5, 0),
    at(plate(6, 1.5, 0.4, 0.14, board), 0, -6.1, 0),
    ...chips.map(([x, y, w, h], index) => at(box(w, h, 0.16, index === 0 ? pink : index % 2 ? steel : dark), x, y, 0.13)),
    at(plate(4.5, 7.4, 0.5, 0.34, cell, 0.06), -0.7, -1.2, 0),
    at(box(4.5, 0.55, 0.36, pink), -0.7, 1.9, 0),
    at(box(0.5, 6.4, 0.1, board), 2.3, -1.4, 0),
    ...[-1.3, -0.65, 0, 0.65, 1.3].map((x) => at(box(0.32, 0.7, 0.14, steel), x, -6.1, 0.1)),
  )

  // châssis
  const ring = roundedRect(new Shape(), W - 0.1, H - 0.1, 1.15)
  ring.holes.push(roundedRect(new Path(), W - 0.5, H - 0.5, 0.95))
  const ringGeometry = new ExtrudeGeometry(ring, { depth: 0.56, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 4, curveSegments: 20 })
  ringGeometry.translate(0, 0, -0.28)
  layer(
    0, 0,
    new Mesh(ringGeometry, frameMetal),
    at(box(0.14, 1.9, 0.26, frameMetal), W / 2 + 0.03, 2.4),
    at(box(0.14, 1.1, 0.26, frameMetal), -W / 2 - 0.03, 3.8),
    at(box(0.14, 1.1, 0.26, frameMetal), -W / 2 - 0.03, 2.3),
  )

  // bobine de charge
  layer(-0.2, -1.7, ...[2.05, 1.78, 1.51, 1.24].map((radius) => at(new Mesh(new TorusGeometry(radius, 0.1, 10, 64), pink), 0, -0.6)))

  // dos et appareil photo
  layer(-0.37, -3.2, plate(W - 0.06, H - 0.06, 1.17, 0.2, shell, 0.08))
  const lensAt = [[-1.95, 5.75], [-1.95, 3.75], [-0.1, 4.75]]
  layer(
    -0.55, -4.6,
    at(plate(4.3, 4.5, 1, 0.24, shell, 0.08), -1.1, 4.75, 0),
    ...lensAt.flatMap(([x, y]) => {
      const rim3 = at(new Mesh(new CylinderGeometry(0.82, 0.86, 0.34, 40), steel), x, y, -0.2)
      const eye = at(new Mesh(new CylinderGeometry(0.64, 0.64, 0.38, 40), lens), x, y, -0.22)
      rim3.rotation.x = -Math.PI / 2
      eye.rotation.x = -Math.PI / 2
      return [rim3, eye]
    }),
    at(box(0.34, 0.34, 0.1, cell), -0.1, 6.2, -0.14),
  )

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const goal = { open, x: tilt, y: turn }
  const now = { open: still ? open : 0, x: tilt, y: still ? turn : turn + 1.6 }
  const pointer = { x: 0, y: 0 }
  let drag = null
  let frame = 0
  let visible = true
  let last = 0
  let clock = 0

  const place = () => {
    for (const { group, closed, opened } of layers) group.position.z = MathUtils.lerp(closed, opened, now.open)
    phone.rotation.set(now.x, now.y, 0)
  }

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const tall = (H + 2 + goal.open * 2.6) * room
    const wide = (W + 2.6 + goal.open * 5.4) * room
    camera.position.z = Math.max(tall / (2 * half), wide / (2 * half * camera.aspect)) + 4
    camera.updateProjectionMatrix()
    wake()
  }

  const tick = (time) => {
    frame = 0
    const delta = Math.min((time - last) / 1000 || 0.016, 0.05)
    last = time
    clock += delta
    const sway = idle && !still && !drag ? Math.sin(clock * 0.6) * 0.14 : 0
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.5)
    const ty = goal.y + sway + pointer.x * 0.35
    const tx = goal.x + pointer.y * 0.18
    now.y += (ty - now.y) * ease
    now.x += (tx - now.x) * ease
    now.open += (goal.open - now.open) * ease
    place()
    renderer.render(scene, camera)
    const moving = Math.abs(ty - now.y) + Math.abs(tx - now.x) + Math.abs(goal.open - now.open) > 0.0008
    if (visible && (moving || (idle && !still))) frame = requestAnimationFrame(tick)
  }
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(tick)
  }

  const onMove = (event) => {
    if (drag) {
      goal.y = drag.y + (event.clientX - drag.px) * 0.012
      wake()
      return
    }
    if (still || event.pointerType === 'touch') return
    const box2 = canvas.getBoundingClientRect()
    pointer.x = MathUtils.clamp((event.clientX - box2.left - box2.width / 2) / window.innerWidth, -1, 1)
    pointer.y = MathUtils.clamp((event.clientY - box2.top - box2.height / 2) / window.innerHeight, -1, 1)
    wake()
  }
  const onDown = (event) => {
    drag = { px: event.clientX, y: goal.y }
    pointer.x = 0
    pointer.y = 0
  }
  const onUp = () => {
    drag = null
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerdown', onDown)

  const resize = new ResizeObserver(fit)
  resize.observe(canvas)
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  sight.observe(canvas)

  const repaint = (paint) => {
    const context = face.getContext('2d')
    context.clearRect(0, 0, face.width, face.height)
    paint(context, face.width, face.height)
    texture.needsUpdate = true
    wake()
  }
  repaint(draw)
  fit()

  return {
    repaint,
    setOpen(value) {
      goal.open = value
      wake()
    },
    setColor(value) {
      shell.color.set(value)
      frameMetal.color.set(value)
      wake()
    },
    dispose() {
      cancelAnimationFrame(frame)
      visible = false
      resize.disconnect()
      sight.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerdown', onDown)
      scene.traverse((item) => {
        item.geometry?.dispose()
        item.material?.dispose?.()
      })
      texture.dispose()
      studio.dispose()
      environment.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}

import { productColor, productKind } from '../utils/productLook'
import { cn } from '../utils/cn'
import { CLAY, INK, Solid, stickers, upright } from './stickers'

function Lenses({ x = 30, y = 15 }) {
  return (
    <g>
      <rect x={x} y={y} width="17" height="18" rx="5" fill="#fff" opacity=".28" />
      {[[5, 5], [5, 13], [12, 9]].map(([dx, dy]) => (
        <g key={`${dx}-${dy}`}>
          <circle cx={x + dx} cy={y + dy} r="3.2" fill="#f6f1e7" />
          <circle cx={x + dx} cy={y + dy} r="2.2" fill="#0b1a26" />
        </g>
      ))}
    </g>
  )
}

const shapes = {
  ...stickers,
  phone: (color = '#1f6fa8') => (
    <>
      <Solid fill={color} depth={6}><rect x="26" y="10" width="44" height="82" rx="8" /></Solid>
      <path d="M26 62 70 22v14L26 78z" fill="#fff" opacity=".16" />
      <Lenses />
    </>
  ),
  case: (color = CLAY) => (
    <>
      <Solid fill={color} depth={9}>
        <path fillRule="evenodd" d="M34 9h28a9 9 0 0 1 9 9v66a9 9 0 0 1-9 9H34a9 9 0 0 1-9-9V18a9 9 0 0 1 9-9Zm0 6a5 5 0 0 0-5 5v11a5 5 0 0 0 5 5h9a5 5 0 0 0 5-5V20a5 5 0 0 0-5-5Z" />
      </Solid>
      <path d="M25 66 71 24v12L25 80z" fill="#fff" opacity=".18" />
    </>
  ),
  glass: () => (
    <>
      <g opacity=".95">
        <rect x="36" y="18" width="42" height="78" rx="8" fill="#dccfbc" />
        <rect x="20" y="8" width="42" height="78" rx="8" fill="#f6f1e7" stroke="#b5a58a" strokeWidth="1.5" />
        <rect x="34" y="13" width="14" height="4" rx="2" fill="#b5a58a" />
        <path d="M20 56 62 18v16L20 72z" fill="#fff" />
      </g>
    </>
  ),
  tablet: (color = '#93a0aa') => (
    <>
      <Solid fill={color} depth={5}><rect x="14" y="14" width="66" height="76" rx="7" /></Solid>
      <rect x="19" y="19" width="56" height="66" rx="3" fill={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
        <rect key={index} x={26 + (index % 3) * 15} y={27 + Math.floor(index / 3) * 15} width="11" height="11" rx="3" fill={index === 4 ? CLAY : '#dccfbc'} />
      ))}
      <path d="M19 62 75 26v16L19 78z" fill="#fff" opacity=".12" />
    </>
  ),
  charger: (color = '#fbf7ef') => (
    <>
      <g fill="#93a0aa"><rect x="36" y="8" width="6" height="20" rx="2" /><rect x="55" y="8" width="6" height="20" rx="2" /></g>
      <Solid fill={color} edge="#dccfbc" depth={10}><rect x="22" y="26" width="52" height="50" rx="11" /></Solid>
      <rect x="39" y="61" width="18" height="6" rx="3" fill={INK} />
      <path d="m50 34-8 13h6l-2 9 9-13h-6z" fill={CLAY} />
    </>
  ),
  cable: () => (
    <>
      <g fill="none" className="wire" strokeLinecap="round">
        <path d="M36 74c-22-6-20-44 12-44s34 36 12 42-26-20-10-22" stroke="#8fa3b2" strokeWidth="9" transform="translate(3 4)" />
        <path d="M36 74c-22-6-20-44 12-44s34 36 12 42-26-20-10-22" stroke="#1f6fa8" strokeWidth="8" />
      </g>
      <Solid fill="#fbf7ef" edge="#dccfbc" depth={5}><rect x="34" y="66" width="16" height="20" rx="4" /></Solid>
      <rect x="37" y="86" width="10" height="8" rx="2" fill="#93a0aa" />
    </>
  ),
  audio: (color = '#fbf7ef') => (
    <>
      <Solid fill={color} edge="#dccfbc" depth={9}><rect x="14" y="42" width="64" height="44" rx="18" /></Solid>
      <path d="M14 58h64" stroke="#dccfbc" strokeWidth="2" />
      <circle cx="46" cy="66" r="2.5" fill={CLAY} />
      {[28, 54].map((x) => (
        <g key={x}>
          <Solid fill={color} edge="#dccfbc" depth={4}><path d={`M${x} 14a9 9 0 0 1 13 8v15a3.5 3.5 0 0 1-7 0V31a9 9 0 0 1-6-17Z`} /></Solid>
          <ellipse cx={x + 1} cy="22" rx="3" ry="4.5" fill={INK} />
        </g>
      ))}
    </>
  ),
  battery: (color = '#26323d') => (
    <>
      <Solid fill={color} depth={11}><rect x="20" y="16" width="48" height="74" rx="9" /></Solid>
      <g fill={CLAY}>{[0, 1, 2, 3].map((index) => <circle key={index} cx={31 + index * 8} cy="78" r="2.3" />)}</g>
      <path d="m47 32-13 21h9l-3 14 15-21h-9z" fill="#fff" />
    </>
  ),
  watch: (color = '#26323d') => (
    <>
      <Solid fill={CLAY} depth={4}><path d="M35 6h26l3 26H32zM32 68h32l-3 27H35z" /></Solid>
      <Solid fill={color} depth={8}><rect x="24" y="26" width="48" height="48" rx="14" /></Solid>
      <rect x="30" y="32" width="36" height="36" rx="9" fill="#1f6fa8" />
      <path d="M48 40v10l7 5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  box: () => (
    <>
      <path d="M50 12 88 30 50 48 12 30z" fill="#dccfbc" />
      <path d="M12 30 50 48v42L12 71z" fill="#1f6fa8" />
      <path d="M88 30 50 48v42l38-19z" fill="#003153" />
      <path d="m27 23 38 18v13l9-4.5V36.5L36 18.7z" fill={CLAY} />
    </>
  ),
}

// le contour blanc est le même dessin, repeint en blanc et élargi, comme un sticker découpé
export function ProductShape({ kind = 'box', color, letter, className }) {
  const shape = (shapes[kind] || shapes.box)(color)
  const transform = upright.has(kind) ? 'matrix(.88 0 0 .88 5 6)' : 'matrix(.78 -.18 .18 .78 2.5 19)'
  return (
    <svg viewBox="0 0 100 100" className={cn('art overflow-visible', className)} aria-hidden="true">
      <g transform={transform} className="sticker-cut">{shape}</g>
      <g transform={transform}>
        {shape}
        {kind === 'box' && letter ? (
          <text x="0" y="0" transform="matrix(1 .47 0 1 30 69)" textAnchor="middle" fontSize="26" fontWeight="700" fill="#fff">{letter}</text>
        ) : null}
      </g>
    </svg>
  )
}

export default function ProductArt({ product, className }) {
  const letter = String(product?.name || '').trim().charAt(0).toUpperCase()
  return <ProductShape kind={productKind(product)} color={productColor(product)} letter={letter} className={className} />
}

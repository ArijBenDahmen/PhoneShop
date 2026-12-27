import { useId } from 'react'

function kindOf(product) {
  const name = String(product?.name || '').toLowerCase()
  if (/écouteur|ecouteur|casque|airpod|buds|سماع/.test(name)) return 'buds'
  if (/chargeur|câble|cable|adaptateur|batterie|شاحن/.test(name)) return 'charger'
  if (/coque|étui|etui|protection|verre|film|غلاف/.test(name)) return 'case'
  return product?.category === 'accessory' ? 'charger' : 'phone'
}

export default function ProductArt({ product, className }) {
  const id = useId().replace(/:/g, '')
  if (product?.photo) {
    return <img src={product.photo} alt="" className={className} />
  }
  const kind = kindOf(product)
  const fill = (name) => `url(#${id}-${name})`
  const gradient = (name, from, to) => (
    <linearGradient id={`${id}-${name}`} x2="1" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  )

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        {gradient('body', '#7d6590', '#34233f')}
        {gradient('screen', '#ffb38a', '#7a3f9a')}
        {gradient('white', '#ffffff', '#d8d3da')}
        {gradient('coral', '#f4a283', '#c2471f')}
      </defs>
      {kind === 'phone' && (
        <g>
          <rect x="17" y="11" width="40" height="78" rx="9" fill={fill('body')} />
          <circle cx="29" cy="23" r="5" fill="#1a1024" />
          <circle cx="29" cy="35" r="5" fill="#1a1024" />
          <rect x="42" y="6" width="42" height="88" rx="10" fill="#cfc9d4" />
          <rect x="44" y="8" width="38" height="84" rx="8" fill="#140d1c" />
          <rect x="46" y="10" width="34" height="80" rx="6" fill={fill('screen')} />
          <rect x="56" y="13" width="14" height="4.5" rx="2.2" fill="#140d1c" />
          <path d="M46 62C58 42 69 74 80 52v32q0 6-6 6H52q-6 0-6-6z" fill="#fff" opacity=".18" />
        </g>
      )}
      {kind === 'buds' && (
        <g fill={fill('white')} stroke="#c3bcc8" strokeWidth=".7">
          <rect x="18" y="49" width="64" height="39" rx="19" />
          <rect x="32" y="24" width="9" height="30" rx="4.5" />
          <ellipse cx="33" cy="24" rx="12" ry="11" />
          <rect x="59" y="24" width="9" height="30" rx="4.5" />
          <ellipse cx="67" cy="24" rx="12" ry="11" />
          <path d="M20 64h60" />
          <circle cx="50" cy="74" r="2" fill="#35b27f" stroke="none" />
        </g>
      )}
      {kind === 'charger' && (
        <g>
          <path d="M50 62c-2 30 34 34 38 8" fill="none" stroke="#b9b1bf" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 26V11M60 26V11" stroke="#9d95a6" strokeWidth="6" strokeLinecap="round" />
          <rect x="27" y="23" width="46" height="46" rx="13" fill={fill('white')} stroke="#c3bcc8" />
          <rect x="42" y="59" width="16" height="6" rx="3" fill="#34233f" />
        </g>
      )}
      {kind === 'case' && (
        <g>
          <rect x="27" y="7" width="46" height="86" rx="14" fill={fill('coral')} />
          <rect x="33" y="13" width="25" height="28" rx="9" fill="#8f3219" />
          <circle cx="42" cy="21" r="5.5" fill="#2b1f33" />
          <circle cx="42" cy="33" r="5.5" fill="#2b1f33" />
          <path d="M64 12q5 3 5 12v52" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".35" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}

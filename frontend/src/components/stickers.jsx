// stickers des produits vendus en boutique de téléphonie, dessinés dans un carré de 100 × 100
export const INK = '#003153'
export const SEA = '#1f6fa8'
export const CLAY = '#c16333'
const CREAM = '#fbf7ef'
const SAND = '#dccfbc'
const STEEL = '#93a0aa'
const COAL = '#26323d'

// une forme pleine avec son épaisseur : la même silhouette répétée, puis la face
export function Solid({ depth = 7, fill, edge, children }) {
  return (
    <>
      <g fill={`color-mix(in oklab, ${edge || fill} 68%, ${INK})`}>
        {Array.from({ length: depth }, (_, index) => (
          <g key={index} transform={`translate(${depth - index} ${(depth - index) * 0.55})`}>{children}</g>
        ))}
      </g>
      <g fill={fill}>{children}</g>
    </>
  )
}

// un trait épais (câble, tube, arceau) avec son ombre
function Wire({ d, w = 6, color = SEA }) {
  return (
    <g fill="none" className="wire" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={`color-mix(in oklab, ${color} 60%, ${INK})`} transform="translate(2.5 2.5)" />
      <path d={d} stroke={color} />
    </g>
  )
}

function Wheel({ x, y, r = 11 }) {
  return (
    <>
      <circle cx={x + 2} cy={y + 2} r={r} fill="#07131d" />
      <circle cx={x} cy={y} r={r} fill={COAL} />
      <circle cx={x} cy={y} r={r * 0.5} fill={SAND} />
      <circle cx={x} cy={y} r={r * 0.18} fill={INK} />
    </>
  )
}

const Bolt = ({ x = 0, y = 0, fill = CLAY }) => <path d="m50 34-8 13h6l-2 9 9-13h-6z" fill={fill} transform={`translate(${x} ${y})`} />
const keyGrid = (columns, rows, x, y, step, size, fill) =>
  Array.from({ length: columns * rows }, (_, index) => (
    <rect key={index} x={x + (index % columns) * step} y={y + Math.floor(index / columns) * step} width={size} height={size} rx="1.5" fill={fill} />
  ))

export const stickers = {
  // mobilité
  scooter: (color = CLAY) => (
    <>
      <Wire d="M64 18 75 74" w={7} color={COAL} />
      <Wire d="M52 20 76 15" w={6} color={color} />
      <circle cx="69" cy="30" r="4" fill={SAND} />
      <Solid fill={color} depth={5}><path d="M14 66h44l9-14 6 3-9 21H20a7 7 0 0 1-6-10Z" /></Solid>
      <path d="M22 69h32" className="wire" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
      <Wheel x={20} y={82} /><Wheel x={78} y={82} />
    </>
  ),
  hoverboard: (color = SEA) => (
    <>
      <Solid fill={color} depth={5}><path d="M20 46h22l6 6h6l6-6h20a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H60l-6-5h-6l-6 5H20a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6Z" /></Solid>
      <rect x="22" y="50" width="18" height="5" rx="2.5" fill={INK} /><rect x="62" y="50" width="18" height="5" rx="2.5" fill={INK} />
      <circle cx="51" cy="57" r="3" fill={CLAY} />
      <Wheel x={14} y={62} r={14} /><Wheel x={88} y={62} r={14} />
    </>
  ),
  bike: (color = SEA) => (
    <>
      <Wheel x={22} y={68} r={17} /><Wheel x={78} y={68} r={17} />
      <Wire d="M22 68 38 40H66L50 68H22M50 68 36 32M78 68 64 28H74" w={5} color={color} />
      <path d="M28 29h16a3 3 0 0 1 0 6H30z" fill={CLAY} />
    </>
  ),
  tire: () => (
    <>
      <Solid fill={COAL} depth={9}><path fillRule="evenodd" d="M46 14a35 35 0 1 1 0 70 35 35 0 0 1 0-70Zm0 17a18 18 0 1 0 0 36 18 18 0 0 0 0-36Z" /></Solid>
      <circle cx="46" cy="49" r="26" fill="none" className="wire" stroke={STEEL} strokeWidth="3" strokeDasharray="7 5" />
    </>
  ),
  helmet: (color = CLAY) => (
    <>
      <Solid fill={color} depth={6}><path d="M14 58C12 32 28 16 48 16s36 16 34 42v8H60l-6 12H30c-10 0-16-8-16-20Z" /></Solid>
      <path d="M46 40h34c2 8 2 14 2 20H56c-8 0-12-8-10-20Z" fill={INK} />
      <path d="m54 44 12 0-8 12z" fill="#fff" opacity=".35" />
    </>
  ),
  drone: (color = COAL) => (
    <>
      <Wire d="M24 30 74 70M74 30 24 70" w={6} color={STEEL} />
      {[[24, 30], [74, 30], [24, 70], [74, 70]].map(([x, y]) => (
        <g key={`${x}${y}`}><ellipse cx={x} cy={y} rx="19" ry="6" fill={SAND} /><circle cx={x} cy={y} r="4.5" fill={CLAY} /></g>
      ))}
      <Solid fill={color} depth={5}><rect x="34" y="36" width="30" height="27" rx="10" /></Solid>
      <circle cx="49" cy="52" r="7" fill={CREAM} /><circle cx="49" cy="52" r="4.5" fill={SEA} />
    </>
  ),

  // téléphones et informatique
  keypad: (color = COAL) => (
    <>
      <Solid fill={color} depth={7}><rect x="29" y="8" width="38" height="84" rx="9" /></Solid>
      <rect x="35" y="16" width="26" height="25" rx="3" fill="#a9cfe4" />
      <path d="M35 34 61 20v8L35 41z" fill="#fff" opacity=".35" />
      {keyGrid(3, 4, 35.5, 48, 9.5, 6.5, CREAM)}
    </>
  ),
  laptop: (color = STEEL) => (
    <>
      <Solid fill={color} depth={4}><rect x="18" y="18" width="62" height="44" rx="5" /></Solid>
      <rect x="23" y="23" width="52" height="34" rx="2" fill={SEA} />
      <path d="M23 50 75 26v12L39 57H23z" fill="#fff" opacity=".18" />
      <Solid fill={SAND} depth={4}><path d="M14 66h70l8 14a3 3 0 0 1-3 4H9a3 3 0 0 1-3-4Z" /></Solid>
      <rect x="39" y="76" width="20" height="5" rx="2" fill={STEEL} />
    </>
  ),
  keyboard: (color = COAL) => (
    <>
      <Solid fill={color} depth={7}><rect x="6" y="30" width="82" height="38" rx="7" /></Solid>
      {keyGrid(8, 2, 12, 36, 9, 6.5, CREAM)}
      <rect x="12" y="55" width="15" height="7" rx="2" fill={CREAM} /><rect x="30" y="55" width="34" height="7" rx="2" fill={CLAY} /><rect x="67" y="55" width="15" height="7" rx="2" fill={CREAM} />
    </>
  ),
  mouse: (color = CREAM) => (
    <>
      <Solid fill={color} edge={SAND} depth={9}><rect x="27" y="14" width="42" height="68" rx="21" /></Solid>
      <path d="M48 14v26M27 40h42" className="wire" stroke={STEEL} strokeWidth="2" />
      <rect x="44.5" y="21" width="7" height="14" rx="3.5" fill={CLAY} />
    </>
  ),
  usb: (color = CLAY) => (
    <>
      <rect x="37" y="8" width="24" height="26" rx="2" fill={STEEL} /><rect x="42" y="15" width="5" height="6" fill={INK} /><rect x="51" y="15" width="5" height="6" fill={INK} />
      <Solid fill={color} depth={8}><rect x="29" y="31" width="40" height="58" rx="8" /></Solid>
      <circle cx="49" cy="78" r="4" fill={CREAM} /><rect x="37" y="42" width="24" height="18" rx="3" fill={CREAM} />
    </>
  ),
  memory: (color = COAL) => (
    <>
      <Solid fill={color} depth={6}><path d="M28 10h30l14 14v60a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6Z" /></Solid>
      <g fill="#e3b866">{[30, 38, 46, 54].map((x) => <rect key={x} x={x} y="16" width="5" height="14" rx="1.5" />)}</g>
      <rect x="28" y="42" width="38" height="34" rx="4" fill={CLAY} /><rect x="34" y="50" width="26" height="5" rx="2.5" fill={CREAM} /><rect x="34" y="60" width="16" height="5" rx="2.5" fill={CREAM} />
    </>
  ),
  sim: (color = SEA) => (
    <>
      <Solid fill={color} depth={6}><path d="M28 10h28l18 18v56a7 7 0 0 1-7 7H28a7 7 0 0 1-7-7V17a7 7 0 0 1 7-7Z" /></Solid>
      <rect x="31" y="42" width="33" height="34" rx="6" fill="#e3b866" />
      <path d="M31 53h11v12H31M64 53H53v12h11M42 42v34M53 42v34" fill="none" className="wire" stroke="#8a6420" strokeWidth="2" />
    </>
  ),
  router: (color = CREAM) => (
    <>
      <Wire d="M26 52V14M72 52V14" w={6} color={COAL} />
      <Solid fill={color} edge={SAND} depth={7}><rect x="10" y="48" width="76" height="30" rx="8" /></Solid>
      <g fill={CLAY}>{[22, 32, 42].map((x) => <circle key={x} cx={x} cy="63" r="2.8" />)}</g>
      <rect x="56" y="60" width="20" height="6" rx="3" fill={INK} />
      <path d="M38 34a16 16 0 0 1 22 0M43 40a9 9 0 0 1 12 0" fill="none" className="wire" stroke={SEA} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  tv: (color = COAL) => (
    <>
      <path d="M30 76h38l6 10H24z" fill={STEEL} />
      <Solid fill={color} depth={5}><rect x="7" y="18" width="82" height="56" rx="6" /></Solid>
      <rect x="12" y="23" width="72" height="46" rx="2" fill={SEA} />
      <path d="M12 56 84 26v16L36 69H12z" fill="#fff" opacity=".18" /><path d="m42 36 16 10-16 10z" fill={CREAM} />
    </>
  ),
  tvbox: (color = COAL) => (
    <>
      <Solid fill={color} depth={9}><rect x="8" y="42" width="56" height="34" rx="8" /></Solid>
      <circle cx="18" cy="66" r="2.5" fill={CLAY} /><path d="m31 51 12 8-12 8z" fill={CREAM} />
      <Solid fill={CREAM} edge={SAND} depth={4}><rect x="74" y="18" width="15" height="58" rx="6" /></Solid>
      <circle cx="81.5" cy="29" r="4" fill={CLAY} />{[42, 51, 60].map((y) => <circle key={y} cx="81.5" cy={y} r="2.5" fill={INK} />)}
    </>
  ),
  printer: (color = CREAM) => (
    <>
      <rect x="28" y="10" width="42" height="34" rx="2" fill="#fff" stroke={SAND} strokeWidth="1.5" />
      <Solid fill={color} edge={SAND} depth={7}><rect x="12" y="36" width="72" height="36" rx="7" /></Solid>
      <circle cx="74" cy="46" r="3" fill={CLAY} /><rect x="22" y="54" width="52" height="5" rx="2.5" fill={INK} />
      <path d="M27 57h42v32H27z" fill="#fff" stroke={SAND} strokeWidth="1.5" /><path d="M34 67h28M34 76h18" className="wire" stroke={SEA} strokeWidth="3" />
    </>
  ),

  // son et image
  headphones: (color = COAL) => (
    <>
      <Wire d="M21 60V48a28 28 0 0 1 56 0v12" w={8} color={color} />
      <Solid fill={CLAY} depth={5}><rect x="11" y="52" width="19" height="32" rx="9" /><rect x="67" y="52" width="19" height="32" rx="9" /></Solid>
      <rect x="27" y="56" width="7" height="24" rx="3.5" fill={SAND} /><rect x="63" y="56" width="7" height="24" rx="3.5" fill={SAND} />
    </>
  ),
  wired: (color = CREAM) => (
    <>
      <Wire d="M26 32C26 62 48 50 48 74M70 32C70 62 48 50 48 74V90" w={4} color={SEA} />
      <Solid fill={color} edge={SAND} depth={5}><path d="M16 16a12 12 0 0 1 17 11v10a4 4 0 0 1-8 0v-4a12 12 0 0 1-9-17ZM79 16a12 12 0 0 0-17 11v10a4 4 0 0 0 8 0v-4a12 12 0 0 0 9-17Z" /></Solid>
      <circle cx="20" cy="22" r="4" fill={INK} /><circle cx="75" cy="22" r="4" fill={INK} /><rect x="44" y="64" width="9" height="15" rx="4" fill={CLAY} />
    </>
  ),
  speaker: (color = SEA) => (
    <>
      <Solid fill={color} depth={10}><rect x="23" y="10" width="46" height="80" rx="13" /></Solid>
      <circle cx="46" cy="28" r="9" fill={INK} /><circle cx="46" cy="28" r="4" fill={SAND} />
      <circle cx="46" cy="61" r="17" fill={INK} /><circle cx="46" cy="61" r="11" fill={COAL} /><circle cx="46" cy="61" r="5" fill={CLAY} />
    </>
  ),
  mic: (color = COAL) => (
    <>
      <Wire d="M24 44a24 24 0 0 0 48 0M48 68V84M32 86H64" w={5} color={STEEL} />
      <Solid fill={color} depth={6}><rect x="34" y="8" width="28" height="48" rx="14" /></Solid>
      <path d="M34 24h28M34 32h28" className="wire" stroke={SAND} strokeWidth="2" /><rect x="34" y="40" width="28" height="6" fill={CLAY} />
    </>
  ),
  camera: (color = CREAM) => (
    <>
      <Wire d="M46 62V84M28 86H66" w={7} color={STEEL} />
      <Solid fill={color} edge={SAND} depth={8}><circle cx="46" cy="38" r="28" /></Solid>
      <circle cx="46" cy="38" r="18" fill={INK} /><circle cx="46" cy="38" r="11" fill={SEA} /><circle cx="42" cy="34" r="4" fill="#fff" opacity=".8" /><circle cx="46" cy="60" r="2.2" fill={CLAY} />
    </>
  ),
  lens: (color = COAL) => (
    <>
      <Solid fill={color} depth={6}><rect x="14" y="26" width="66" height="46" rx="12" /></Solid>
      {[[33, 49, 14], [62, 49, 11]].map(([x, y, r]) => (
        <g key={x}><circle cx={x} cy={y} r={r} fill={STEEL} /><circle cx={x} cy={y} r={r * 0.72} fill="#07131d" /><circle cx={x} cy={y} r={r * 0.4} fill={SEA} /><circle cx={x - 3} cy={y - 3} r="2.2" fill="#fff" /></g>
      ))}
      <path d="M40 76v14h14V76" fill="#e3b866" />
    </>
  ),
  projector: (color = CREAM) => (
    <>
      <path d="M62 42 96 20v56L62 62z" fill="#e3b866" opacity=".75" />
      <Solid fill={color} edge={SAND} depth={7}><rect x="8" y="32" width="58" height="40" rx="9" /></Solid>
      <circle cx="53" cy="52" r="12" fill={INK} /><circle cx="53" cy="52" r="7" fill={SEA} /><path d="M17 44h16M17 52h16M17 60h16" className="wire" stroke={STEEL} strokeWidth="3" strokeLinecap="round" />
    </>
  ),

  // énergie
  wireless: (color = COAL) => (
    <>
      <Solid fill={color} depth={9}><ellipse cx="46" cy="54" rx="38" ry="30" /></Solid>
      <ellipse cx="46" cy="54" rx="29" ry="22" fill="none" className="wire" stroke={SAND} strokeWidth="2" />
      <Bolt x={-3} y={9} />
      <path d="M32 18a20 20 0 0 1 28 0M38 25a11 11 0 0 1 16 0" fill="none" className="wire" stroke={SEA} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  carcharger: (color = COAL) => (
    <>
      <path d="M40 68h16v14l-8 9-8-9z" fill={STEEL} />
      <Solid fill={color} depth={8}><path d="M27 12h42a5 5 0 0 1 5 5v21l-9 7v19a6 6 0 0 1-6 6H37a6 6 0 0 1-6-6V45l-9-7V17a5 5 0 0 1 5-5Z" /></Solid>
      <rect x="30" y="21" width="15" height="9" rx="2" fill={CLAY} /><rect x="51" y="21" width="15" height="9" rx="2" fill={SEA} /><Bolt x={0} y={9} fill={CREAM} />
    </>
  ),
  cell: (color = CREAM) => (
    <>
      <Wire d="M62 14C78 10 84 20 76 30" w={5} color={CLAY} />
      <Solid fill={color} edge={SAND} depth={5}><rect x="22" y="16" width="46" height="74" rx="5" /></Solid>
      <rect x="22" y="16" width="46" height="14" rx="5" fill={COAL} /><path d="M39 45h12M45 39v12" className="wire" stroke={CLAY} strokeWidth="4" strokeLinecap="round" /><rect x="30" y="62" width="30" height="5" rx="2.5" fill={STEEL} /><rect x="30" y="73" width="20" height="5" rx="2.5" fill={STEEL} />
    </>
  ),
  adapter: (color = CREAM) => (
    <>
      <rect x="8" y="41" width="18" height="14" rx="3" fill={STEEL} /><Wire d="M28 48H42" w={9} color={COAL} />
      <Solid fill={color} edge={SAND} depth={8}><rect x="40" y="28" width="44" height="40" rx="8" /></Solid>
      <rect x="48" y="36" width="28" height="9" rx="2" fill={INK} /><rect x="52" y="53" width="20" height="7" rx="3.5" fill={CLAY} />
    </>
  ),
  plug: (color = CREAM) => (
    <>
      <Solid fill={color} edge={SAND} depth={7}><rect x="12" y="32" width="72" height="34" rx="9" /></Solid>
      {[30, 50, 70].map((x) => <g key={x}><circle cx={x - 2} cy="49" r="8.5" fill={SAND} /><circle cx={x - 5} cy="49" r="1.8" fill={INK} /><circle cx={x + 1} cy="49" r="1.8" fill={INK} /></g>)}
      <circle cx="78" cy="38" r="2.5" fill={CLAY} />
    </>
  ),

  // pièces et atelier
  screen: () => (
    <>
      <path d="M38 80h20v14H38z" fill="#e3b866" />
      <Solid fill={COAL} depth={4}><rect x="25" y="8" width="46" height="76" rx="8" /></Solid>
      <rect x="29" y="12" width="38" height="68" rx="5" fill={SEA} />
      <path d="M29 52 67 20v18L29 70z" fill="#fff" opacity=".22" /><rect x="41" y="16" width="14" height="4.5" rx="2.2" fill="#07131d" />
    </>
  ),
  flex: () => (
    <>
      <Wire d="M22 24H50V54H76V78" w={11} color="#d08b3c" />
      <path d="M22 24H50V54H76V78" fill="none" className="wire" stroke="#f0c98a" strokeWidth="2" />
      <Solid fill={COAL} depth={4}><rect x="10" y="13" width="22" height="22" rx="4" /><rect x="62" y="72" width="28" height="15" rx="4" /></Solid>
      <rect x="15" y="18" width="12" height="12" rx="2" fill={STEEL} /><rect x="68" y="76" width="16" height="6" rx="2" fill="#e3b866" />
    </>
  ),
  tools: () => (
    <>
      <Wire d="M26 76 62 32" w={7} color={STEEL} />
      <path d="M58 12a17 17 0 0 1 14-3L62 20l3 9 9 3 11-10a17 17 0 0 1-24 20L50 32a17 17 0 0 1 8-20Z" fill={STEEL} /><circle cx="26" cy="77" r="9" fill={STEEL} /><circle cx="26" cy="77" r="3.5" fill={INK} />
      <Wire d="M44 48 68 74" w={5} color={SAND} />
      <Solid fill={CLAY} depth={4}><path d="m16 20 8-8 26 26-8 8z" /></Solid>
    </>
  ),
  glue: (color = CLAY) => (
    <>
      <path d="M43 8h10l3 16H40z" fill={COAL} /><Solid fill={color} depth={6}><path d="M36 24h24l10 56a8 8 0 0 1-8 9H34a8 8 0 0 1-8-9Z" /></Solid>
      <rect x="33" y="46" width="30" height="22" rx="4" fill={CREAM} /><path d="M48 50c5 6 6 8 6 10a6 6 0 0 1-12 0c0-2 1-4 6-10Z" fill={SEA} />
    </>
  ),

  // accessoires
  strap: (color = CLAY) => (
    <>
      <Solid fill={color} depth={6}><path d="M34 6h28v34a14 14 0 0 1-28 0ZM34 94h28V66a14 14 0 0 0-28 0Z" /></Solid>
      <g fill={INK}>{[14, 23, 32].map((y) => <circle key={y} cx="48" cy={y} r="2.5" />)}</g><rect x="31" y="82" width="34" height="8" rx="3" fill={STEEL} />
    </>
  ),
  holder: (color = COAL) => (
    <>
      <Wire d="M48 62V80M28 86H68" w={8} color={STEEL} />
      <Solid fill={SEA} depth={4}><rect x="32" y="8" width="32" height="54" rx="6" /></Solid><path d="M32 44 64 18v12L32 56z" fill="#fff" opacity=".2" />
      <Solid fill={color} depth={4}><path d="M22 26h10v24h32V26h10v28a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8Z" /></Solid>
    </>
  ),
  tripod: (color = COAL) => (
    <>
      <Wire d="M48 46 24 90M48 46 72 90M48 46V86" w={6} color={color} />
      <Solid fill={SEA} depth={4}><rect x="20" y="12" width="56" height="30" rx="6" /></Solid><path d="m20 34 40-22h12L32 42H20z" fill="#fff" opacity=".2" />
      <circle cx="48" cy="48" r="6" fill={CLAY} />
    </>
  ),
  ringlight: () => (
    <>
      <Wire d="M48 70V90M30 90H66" w={6} color={COAL} />
      <circle cx="50" cy="42" r="29" fill="none" className="wire" stroke={INK} strokeWidth="11" /><circle cx="48" cy="40" r="29" fill="none" className="wire" stroke="#f6d98f" strokeWidth="11" /><circle cx="48" cy="40" r="29" fill="none" className="wire" stroke="#fff8e0" strokeWidth="4" />
      <rect x="40" y="27" width="16" height="27" rx="3" fill={SEA} />
    </>
  ),
  lamp: (color = CREAM) => (
    <>
      <Solid fill="#f2cf78" depth={6}><path d="M48 8a29 29 0 0 1 17 52c-3 3-4 6-4 9H35c0-3-1-6-4-9A29 29 0 0 1 48 8Z" /></Solid>
      <path d="M33 30a17 17 0 0 1 13-12" fill="none" className="wire" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <Solid fill={color} edge={STEEL} depth={4}><path d="M36 71h24v11l-6 8H42l-6-8Z" /></Solid><path d="M36 78h24" className="wire" stroke={STEEL} strokeWidth="2" />
    </>
  ),
  torch: (color = COAL) => (
    <>
      <path d="M62 26 96 8v62L62 52z" fill="#f2cf78" opacity=".8" />
      <Solid fill={color} depth={6}><path d="M8 32h36l12-10h8v34h-8L44 46H8a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4Z" /></Solid><rect x="22" y="34" width="12" height="7" rx="3" fill={CLAY} />
    </>
  ),
  fan: (color = SEA) => (
    <>
      <Wire d="M48 66V84M30 88H66" w={7} color={STEEL} />
      <circle cx="50" cy="42" r="32" fill={INK} /><circle cx="48" cy="40" r="32" fill={CREAM} />
      <g fill={color}>{[0, 90, 180, 270].map((angle) => <path key={angle} d="M48 40c-12-6-12-20-2-27 10 2 12 16 2 27Z" transform={`rotate(${angle} 48 40)`} />)}</g><circle cx="48" cy="40" r="6" fill={CLAY} />
    </>
  ),
  gamepad: (color = COAL) => (
    <>
      <Solid fill={color} depth={7}><path d="M26 30h42c14 0 20 18 21 34 1 13-13 17-20 6l-5-8H30l-5 8C18 81 4 77 5 64c1-16 7-34 21-34Z" /></Solid>
      <path d="M27 40v14M20 47h14" className="wire" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
      <circle cx="66" cy="41" r="3.5" fill={CLAY} /><circle cx="73" cy="48" r="3.5" fill="#e3b866" /><circle cx="59" cy="48" r="3.5" fill={SEA} /><circle cx="66" cy="55" r="3.5" fill={CREAM} />
    </>
  ),
  console: (color = CREAM) => (
    <>
      <Solid fill={color} edge={SAND} depth={8}><path d="M30 8h12c4 24 4 50 0 78H30c-5-28-5-54 0-78ZM52 8h12c5 24 5 50 0 78H52c4-28 4-54 0-78Z" /></Solid>
      <path d="M43 12h8c3 22 3 46 0 70h-8c3-24 3-48 0-70Z" fill={COAL} /><rect x="45" y="58" width="5" height="12" rx="2" fill={SEA} />
    </>
  ),
  bag: (color = CLAY) => (
    <>
      <Wire d="M34 30V22a14 14 0 0 1 28 0v8" w={6} color={COAL} />
      <Solid fill={color} depth={8}><path d="M20 28h56l6 52a8 8 0 0 1-8 9H22a8 8 0 0 1-8-9Z" /></Solid><path d="M18 50h60" className="wire" stroke="#fff" strokeWidth="2" opacity=".5" /><rect x="41" y="45" width="14" height="11" rx="3" fill="#e3b866" />
    </>
  ),
  pen: (color = CREAM) => (
    <>
      <Solid fill={color} edge={SAND} depth={5}><path d="M66 10a7 7 0 0 1 12 8L38 78 24 88l3-17Z" /></Solid><path d="m27 71 11 7-14 10z" fill={COAL} /><path d="m58 22 12 8-4 6-12-8z" fill={CLAY} />
    </>
  ),
  sticker: (color = CLAY) => (
    <>
      <Solid fill={color} depth={4}><path d="M22 14h52a8 8 0 0 1 8 8v36L56 84H22a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z" /></Solid><path d="M82 58H64a8 8 0 0 0-8 8v18z" fill={SAND} />
      <path d="m44 26 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill={CREAM} />
    </>
  ),
  vr: (color = CREAM) => (
    <>
      <Wire d="M16 44C20 16 76 16 82 44" w={8} color={COAL} />
      <Solid fill={color} edge={SAND} depth={7}><path d="M18 36h58a9 9 0 0 1 9 9v22a9 9 0 0 1-9 9H62l-9-9h-12l-9 9H18a9 9 0 0 1-9-9V45a9 9 0 0 1 9-9Z" /></Solid>
      <circle cx="29" cy="54" r="9" fill={INK} /><circle cx="65" cy="54" r="9" fill={INK} /><circle cx="26" cy="51" r="2.5" fill={SEA} /><circle cx="62" cy="51" r="2.5" fill={SEA} />
    </>
  ),
  remote: (color = COAL) => (
    <>
      <Solid fill={color} depth={7}><rect x="33" y="6" width="30" height="86" rx="10" /></Solid>
      <circle cx="42" cy="16" r="3.5" fill={CLAY} /><circle cx="48" cy="34" r="9" fill={CREAM} /><circle cx="48" cy="34" r="3.5" fill={INK} />{keyGrid(3, 4, 38, 50, 8, 5, CREAM)}
    </>
  ),
  card: (color = SEA) => (
    <>
      <Solid fill={color} depth={5}><rect x="8" y="24" width="78" height="52" rx="8" /></Solid><path d="M8 62 70 24h12L18 76H16a8 8 0 0 1-8-8z" fill="#fff" opacity=".15" />
      <rect x="17" y="35" width="15" height="12" rx="3" fill="#e3b866" /><rect x="17" y="59" width="34" height="6" rx="3" fill={CREAM} /><Bolt x={21} y={4} fill={CREAM} />
    </>
  ),
}

// dessinés de profil ou de face : ils ne sont pas inclinés
export const upright = new Set(['box', 'scooter', 'hoverboard', 'bike', 'drone', 'helmet', 'laptop', 'tv', 'tvbox', 'printer', 'router', 'camera', 'holder', 'tripod', 'ringlight', 'fan', 'projector', 'torch', 'mic', 'headphones', 'flex', 'vr'])

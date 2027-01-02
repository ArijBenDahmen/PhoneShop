// Choisit le sticker d'un produit à partir de son nom, puis de sa catégorie.
// Le texte est simplifié avant la recherche : minuscules, sans accents, lettres doublées réduites
// (« Trottinette » et « trotinette » donnent « trotinete »). Les mots ci-dessous suivent cette écriture.
// Le premier mot reconnu dans le nom l'emporte : « Câble chargeur » est un câble,
// « Chargeur trottinette » est un chargeur. À égalité, l'ordre de la liste décide.
const kinds = [
  ['carcharger', /charg\w*.*(voiture|alume|\bauto\b|\bcar\b)|alume.?cigar|شاحن سيارة/],
  ['wireless', /charg\w*.*(sans fil|induction|wireles|magsafe|\bqi\b)|magsafe|شاحن لاسلكي/],
  ['charger', /charg|charj|\bchaj|\badaptateur secteur|\btete\b.*(usb|w\b)|شاحن/],
  ['cable', /cable|kabel|\bkable|\bcabl|(?<!sans )\bfil\b|cordon|كابل|سلك/],
  ['adapter', /adaptateur|adapter|\botg\b|\bhub\b|convertis|dongle|محول/],
  ['plug', /multiprise|ralonge|\bprise|مقبس/],
  ['glass', /vere|tremp|protec|film|glas|antichoc ecran|incasable|حماية|زجاج/],
  ['strap', /bracelet|strap|سوار/],
  ['case', /coque|etui|house|\bcase\b|cover|kover|silicone|pochet.*(iphone|samsung|tel)|غطاء|كوفر|جراب/],
  ['bag', /sacoche|\bsac\b|cartable|pochet|valise|حقيبة/],
  ['sticker', /sticker|stiker|autocolant|\bskin\b|ملصق/],
  ['helmet', /casque.*(moto|trotin|velo|scot|protec)|خوذة/],
  ['vr', /casque.*\bvr\b|lunete.*(vr|3d)|\bvr\b/],
  ['headphones', /casque|headphone|headset|سماعة راس/],
  ['wired', /ecouteur.*(filaire|jack|avec fil|type.?c)|kit.?main|kit.?men|earphone|سماعات سلكية/],
  ['audio', /ecouteur|airpod|\w*buds|earbud|oreilet|\btws\b|سماع/],
  ['speaker', /enceinte|bafle|haut.?parleur|speaker|\bjbl\b|\bradio\b|مكبر/],
  ['memory', /micro.?sd|carte.?memoire|\bsd\b|memory|بطاقة ذاكرة/],
  ['sim', /(carte )?\bsim\b|\bpuce\b|\besim\b|شريحة/],
  ['card', /carte|recharge|ticket|voucher|بطاقة/],
  ['usb', /cle.?usb|flash.?(disk|disque|usb)|flashdisk|disque|\bssd\b|\bhd\b|فلاش/],
  ['mic', /microphone|\bmicro\b|\bmic\b|ميكرو/],
  ['battery', /power.?bank|baterie.*(externe|portable|secour|\d{4,} ?mah)|بنك طاقة/],
  ['cell', /baterie|batery|\bpile|بطارية/],
  ['tire', /pneu|chambre.?a.?air|\broue\b|عجلة/],
  ['scooter', /trotin|trontin|scoter|patinete|e.?scoter|تروتينات|تروتينيت|سكوتر/],
  ['hoverboard', /hoverboard|overboard|gyropode|هوفر/],
  ['bike', /\bvelo|bicyclet|\bbike|دراجة/],
  ['drone', /drone|درون/],
  ['tvbox', /\bbox\b|tv.?box|android.?tv|chromecast|recepteur|demo.?rec|firestick|جهاز استقبال/],
  ['remote', /telecomande|remote|ريموت/],
  ['tv', /\btv\b|televi|televiseur|moniteur|تلفاز|تلفزيون/],
  ['watch', /watch|montre|\bbip\b|\bband\b|ساعة/],
  ['camera', /camera.*(surveil|wifi|ip\b|exterieur|securit)|webcam|كاميرا مراقبة/],
  ['lens', /camera|objectif|apareil photo|lentile|كاميرا/],
  ['screen', /\becran|\blcd\b|aficheur|\bvitre|شاشة/],
  ['flex', /nape|conecteur|\bflex\b|bouton|port de charge|carte mere|ecouteur interne|فلات/],
  ['glue', /\bcole\b|\bglue\b|b70+|t70+|pate thermique|غراء/],
  ['tools', /outil|tournevis|pince|fer a souder|\bkit repar|souda|multimetre|ادوات|مفك/],
  ['tripod', /trepied|tripod|perche|selfie|حامل ثلاثي/],
  ['ringlight', /ring.?light|aneau lumin/],
  ['holder', /suport|holder|\bstand\b|popsocket|pop.?socket|\bbague\b|حامل/],
  ['torch', /torche|lampe de poche|flashlight|كشاف/],
  ['lamp', /lampe|ampoule|\bleds?\b|veileuse|guirlande|مصباح/],
  ['fan', /ventil|\bfan\b|cooler|refroidis|مروحة/],
  ['gamepad', /manete|joystick|gamepad|controler|gachete|يد تحكم/],
  ['console', /console|playstation|\bps ?[2-5]\b|xbox|nintendo|بلايستيشن/],
  ['keyboard', /clavier|keyboard|لوحة مفاتيح/],
  ['mouse', /souris|mouse|فارة/],
  ['laptop', /ordinateur|laptop|macbok|\bpc\b|notebok|حاسوب/],
  ['printer', /impriman|printer|طابعة/],
  ['projector', /projecteur|projector|عارض/],
  ['router', /routeur|router|modem|wi.?fi|repeteur|4g box|راوتر|مودم/],
  ['pen', /stylet|stylus|pencil|\bs.?pen\b|قلم/],
  ['keypad', /touches|\bnokia\b|clape|\b(105|106|110|3310)\b/],
  ['tablet', /tablet|\bipad|لوحة/],
]
// mots de marque : ils ne comptent que si rien de plus précis n'est reconnu (« Galaxy Buds »)
const fallback = [
  ['tablet', /\btab\b|\bpad\b/],
  ['phone', /smart.?phone|telepho?n|mobile|\bgsm\b|iphone|galaxy|redmi|\bpoco\b|\bopo\b|\bvivo\b|realme|infinix|tecno|itel|honor|huawei|pixel|هاتف|جوال|بورتابل/],
]

function simplify(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/([a-z])\1+/g, '$1')
}

function first(text, list) {
  let best = null
  for (const [kind, pattern] of list) {
    const at = text.search(pattern)
    if (at >= 0 && (!best || at < best.at)) best = { kind, at }
  }
  return best?.kind
}

function brand(text) {
  return fallback.find(([, pattern]) => pattern.test(text))?.[0]
}

export function productKind(product) {
  if (product?.category === 'smartphone') return 'phone'
  const name = simplify(product?.name)
  const category = simplify(product?.category)
  return first(name, kinds) || first(category, kinds) || brand(name) || brand(category) || 'box'
}

const colors = [
  [/noir|black|أسود|اسود/, '#26323d'],
  [/blanc|white|أبيض|ابيض/, '#f6f2ea'],
  [/gris|gray|grey|silver|argent|graphite|titane|رمادي|فضي/, '#93a0aa'],
  [/bleu|\bblue\b|أزرق|ازرق/, '#1f6fa8'],
  [/vert|green|menthe|أخضر|اخضر/, '#3f9f86'],
  [/violet|purple|mauve|lavande|بنفسجي/, '#8272dc'],
  [/rose|pink|وردي/, '#ee7fac'],
  [/rouge|\bred\b|أحمر|احمر/, '#cf2f55'],
  [/dor[ée]|gold|\bor\b|jaune|beige|ذهبي|أصفر/, '#e3b866'],
]

export function productColor(product = {}) {
  const text = `${product.color || ''} ${product.name || ''}`.toLowerCase()
  return colors.find(([pattern]) => pattern.test(text))?.[1]
}

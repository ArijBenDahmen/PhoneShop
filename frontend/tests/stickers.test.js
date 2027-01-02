import { test } from 'node:test'
import assert from 'node:assert/strict'
import { productKind } from '../src/utils/productLook.js'

const expected = {
  scooter: ['Trottinette électrique Xiaomi', 'trotinette', 'TROTTINETTE', 'تروتينات كهربائية'],
  cable: ['Câble USB-C 1 m', 'cable chargeur iPhone', 'Câble micro USB', 'كابل شحن'],
  charger: ['Chargeur USB-C 25W', 'Chargeur trottinette', 'chargeur micro usb', 'شاحن سامسونج'],
  carcharger: ['Chargeur voiture 2 ports'],
  wireless: ['Chargeur sans fil 15W'],
  case: ['Coque transparente iPhone 15', 'Étui AirPods', 'Housse iPad', 'Coque silicone Galaxy S24'],
  glass: ['Verre trempé universel', 'Protection écran iPhone 13', 'Film caméra'],
  audio: ['Écouteurs Bluetooth Pro', 'AirPods Pro 2', 'Galaxy Buds 3', 'Redmi Buds 5', 'Freebuds SE'],
  wired: ['Écouteurs filaires jack', 'Kit main libre'],
  headphones: ['Casque Bluetooth P9'],
  helmet: ['Casque trottinette'],
  battery: ['Batterie externe 20000 mAh', 'Power bank 10000'],
  cell: ['Batterie iPhone 12'],
  screen: ['Écran iPhone 11', 'Afficheur Samsung A12', 'LCD Redmi 9'],
  flex: ['Connecteur de charge A51', 'Nappe power'],
  watch: ['Montre connectée Fit 3', 'Galaxy Watch 6', 'Apple Watch SE'],
  strap: ['Bracelet montre 22 mm', 'Bracelet Apple Watch'],
  holder: ['Support téléphone voiture', 'Support MagSafe'],
  tripod: ['Perche selfie', 'Trépied 1,7 m'],
  memory: ['Carte mémoire 64 Go', 'Micro SD 128 Go'],
  sim: ['Carte SIM Ooredoo', 'Puce Ooredoo'],
  usb: ['Clé USB 32 Go', 'Disque dur 1 To'],
  adapter: ['Adaptateur OTG', 'Adaptateur micro USB'],
  speaker: ['Enceinte JBL', 'Baffle Bluetooth'],
  gamepad: ['Manette PS5'],
  console: ['PS5 Slim', 'Console Nintendo Switch'],
  camera: ['Caméra surveillance WiFi'],
  lens: ['Caméra arrière iPhone X'],
  router: ['Routeur 4G', 'Répéteur WiFi'],
  tools: ['Kit outils réparation', 'Tournevis précision'],
  tablet: ['Tablette Galaxy Tab A9 Bleu', 'Galaxy Tab S9', 'iPad 10'],
  laptop: ['PC portable HP', 'MacBook Air'],
  mouse: ['Souris sans fil'],
  tv: ['Smart TV 43'],
  tvbox: ['Box Android 4K'],
  keypad: ['Nokia 105'],
  phone: ['iPhone 15 128 Go Noir', 'Redmi Note 14 Pro 256 Go', 'Samsung Galaxy A55', 'Oppo A78', 'Infinix Hot 40'],
  box: ['Parfum', '', undefined],
}

for (const [kind, names] of Object.entries(expected)) {
  test(`sticker ${kind}`, () => {
    for (const name of names) assert.equal(productKind({ name }), kind, String(name))
  })
}

test('le nom passe avant la catégorie, et la catégorie aide si le nom ne dit rien', () => {
  assert.equal(productKind({ name: 'Modèle X200', category: 'Trottinettes' }), 'scooter')
  assert.equal(productKind({ name: 'Câble 2 m', category: 'Chargeurs' }), 'cable')
  assert.equal(productKind({ name: 'Galaxy A55', category: 'smartphone' }), 'phone')
  assert.equal(productKind(undefined), 'box')
})

export const seedUsers = [
  {
    id: 'u1',
    username: 'admin',
    password: 'admin123',
    name: 'Karim Ben Salah',
    role: 'admin',
    email: 'karim@phoneshop.tn',
  },
]

export const seedProducts = [
  { id: 'p1', sku: 'IP15-128-BLK', name: 'iPhone 15 128 Go Noir', category: 'smartphone', brand: 'Apple', purchasePrice: 2450, salePrice: 2899, quantity: 6, minQuantity: 3 },
  { id: 'p2', sku: 'SGA55-256-BLU', name: 'Samsung Galaxy A55 256 Go Bleu', category: 'smartphone', brand: 'Samsung', purchasePrice: 980, salePrice: 1299, quantity: 4, minQuantity: 3 },
  { id: 'p3', sku: 'RN13-256-GRN', name: 'Xiaomi Redmi Note 13 256 Go Vert', category: 'smartphone', brand: 'Xiaomi', purchasePrice: 560, salePrice: 749, quantity: 11, minQuantity: 4 },
  { id: 'p4', sku: 'OPA78-128-GLD', name: 'Oppo A78 128 Go Doré', category: 'smartphone', brand: 'Oppo', purchasePrice: 520, salePrice: 699, quantity: 2, minQuantity: 3 },
  { id: 'p5', sku: 'SGS24-256-GRY', name: 'Samsung Galaxy S24 256 Go Gris', category: 'smartphone', brand: 'Samsung', purchasePrice: 2680, salePrice: 3199, quantity: 3, minQuantity: 2 },
  { id: 'p6', sku: 'IP13-128-WHT', name: 'iPhone 13 128 Go Blanc', category: 'smartphone', brand: 'Apple', purchasePrice: 1680, salePrice: 1999, quantity: 0, minQuantity: 2 },
  { id: 'p7', sku: 'CHG-USB-C-25W', name: 'Chargeur USB-C 25W', category: 'accessory', brand: 'Generic', purchasePrice: 18, salePrice: 45, quantity: 24, minQuantity: 8 },
  { id: 'p8', sku: 'EAR-BT-PRO', name: 'Écouteurs Bluetooth Pro', category: 'accessory', brand: 'Anker', purchasePrice: 42, salePrice: 89, quantity: 7, minQuantity: 5 },
  { id: 'p9', sku: 'CASE-IP15-CLR', name: 'Coque transparente iPhone 15', category: 'accessory', brand: 'Generic', purchasePrice: 6, salePrice: 25, quantity: 1, minQuantity: 6 },
  { id: 'p10', sku: 'GLASS-UNIV', name: 'Verre trempé universel', category: 'accessory', brand: 'Generic', purchasePrice: 3.5, salePrice: 15, quantity: 38, minQuantity: 10 },
  { id: 'p11', sku: 'PB-20K', name: 'Batterie externe 20000 mAh', category: 'accessory', brand: 'Xiaomi', purchasePrice: 55, salePrice: 99, quantity: 5, minQuantity: 4 },
  { id: 'p12', sku: 'CABLE-C-1M', name: 'Câble USB-C 1 m', category: 'accessory', brand: 'Generic', purchasePrice: 4, salePrice: 18, quantity: 0, minQuantity: 8 },
]

export const seedClients = [
  { id: 'c1', name: 'Amira Trabelsi', phone: '22 145 678', city: 'Tunis' },
  { id: 'c2', name: 'Mohamed Gharbi', phone: '98 332 110', city: 'Sfax' },
  { id: 'c3', name: 'Sonia Mansouri', phone: '55 901 234', city: 'Sousse' },
  { id: 'c4', name: 'Youssef Khelifi', phone: '27 448 901', city: 'Ariana' },
  { id: 'c5', name: 'Ines Bouazizi', phone: '50 776 321', city: 'Nabeul' },
  { id: 'c6', name: 'Hatem Jebali', phone: '23 654 987', city: 'Bizerte' },
  { id: 'c7', name: 'Rania Cherif', phone: '92 118 445', city: 'Monastir' },
  { id: 'c8', name: 'Walid Hamdi', phone: '29 330 812', city: 'Gabès' },
]

export const seedSuppliers = [
  { id: 's1', name: 'Tunisie Telecom Distribution', city: 'Tunis', phone: '71 800 100' },
  { id: 's2', name: 'Maghreb Mobile Import', city: 'Sfax', phone: '74 220 450' },
  { id: 's3', name: 'Accessoires Plus', city: 'Sousse', phone: '73 210 880' },
  { id: 's4', name: 'Electro Medina', city: 'Tunis', phone: '71 345 670' },
]

export const seedSales = [
  { id: 'v1', reference: 'VT-2026-0148', clientId: 'c1', clientName: 'Amira Trabelsi', date: '2026-12-23T10:15:00', total: 2944, cost: 2468, paid: 2944, status: 'paid', items: [{ productId: 'p1', name: 'iPhone 15 128 Go Noir', qty: 1, price: 2899 }, { productId: 'p7', name: 'Chargeur USB-C 25W', qty: 1, price: 45 }] },
  { id: 'v2', reference: 'VT-2026-0147', clientId: 'c4', clientName: 'Youssef Khelifi', date: '2026-12-23T09:40:00', total: 764, cost: 563.5, paid: 400, status: 'partial', items: [{ productId: 'p3', name: 'Xiaomi Redmi Note 13 256 Go Vert', qty: 1, price: 749 }, { productId: 'p10', name: 'Verre trempé universel', qty: 1, price: 15 }] },
  { id: 'v3', reference: 'VT-2026-0146', clientId: 'c2', clientName: 'Mohamed Gharbi', date: '2026-12-22T16:20:00', total: 1299, cost: 980, paid: 1299, status: 'paid', items: [{ productId: 'p2', name: 'Samsung Galaxy A55 256 Go Bleu', qty: 1, price: 1299 }] },
  { id: 'v4', reference: 'VT-2026-0145', clientId: 'c3', clientName: 'Sonia Mansouri', date: '2026-12-22T11:05:00', total: 114, cost: 48, paid: 114, status: 'paid', items: [{ productId: 'p8', name: 'Écouteurs Bluetooth Pro', qty: 1, price: 89 }, { productId: 'p9', name: 'Coque transparente iPhone 15', qty: 1, price: 25 }] },
  { id: 'v5', reference: 'VT-2026-0144', clientId: 'c5', clientName: 'Ines Bouazizi', date: '2026-12-21T18:30:00', total: 3199, cost: 2680, paid: 0, status: 'unpaid', items: [{ productId: 'p5', name: 'Samsung Galaxy S24 256 Go Gris', qty: 1, price: 3199 }] },
  { id: 'v6', reference: 'VT-2026-0143', clientId: 'c6', clientName: 'Hatem Jebali', date: '2026-12-20T14:12:00', total: 699, cost: 520, paid: 699, status: 'paid', items: [{ productId: 'p4', name: 'Oppo A78 128 Go Doré', qty: 1, price: 699 }] },
  { id: 'v7', reference: 'VT-2026-0142', clientId: 'c7', clientName: 'Rania Cherif', date: '2026-12-19T10:50:00', total: 1999, cost: 1680, paid: 1999, status: 'paid', items: [{ productId: 'p6', name: 'iPhone 13 128 Go Blanc', qty: 1, price: 1999 }] },
  { id: 'v8', reference: 'VT-2026-0141', clientId: 'c8', clientName: 'Walid Hamdi', date: '2026-12-18T17:05:00', total: 188, cost: 97, paid: 188, status: 'paid', items: [{ productId: 'p11', name: 'Batterie externe 20000 mAh', qty: 1, price: 99 }, { productId: 'p8', name: 'Écouteurs Bluetooth Pro', qty: 1, price: 89 }] },
  { id: 'v9', reference: 'VT-2026-0140', clientId: 'c1', clientName: 'Amira Trabelsi', date: '2026-12-16T12:22:00', total: 2899, cost: 2450, paid: 2899, status: 'paid', items: [{ productId: 'p1', name: 'iPhone 15 128 Go Noir', qty: 1, price: 2899 }] },
  { id: 'v10', reference: 'VT-2026-0139', clientId: 'c2', clientName: 'Mohamed Gharbi', date: '2026-12-14T15:40:00', total: 749, cost: 560, paid: 749, status: 'paid', items: [{ productId: 'p3', name: 'Xiaomi Redmi Note 13 256 Go Vert', qty: 1, price: 749 }] },
  { id: 'v11', reference: 'VT-2026-0138', clientId: 'c4', clientName: 'Youssef Khelifi', date: '2026-12-12T09:18:00', total: 1344, cost: 998, paid: 1344, status: 'paid', items: [{ productId: 'p2', name: 'Samsung Galaxy A55 256 Go Bleu', qty: 1, price: 1299 }, { productId: 'p7', name: 'Chargeur USB-C 25W', qty: 1, price: 45 }] },
  { id: 'v12', reference: 'VT-2026-0137', clientId: 'c3', clientName: 'Sonia Mansouri', date: '2026-12-10T13:55:00', total: 99, cost: 55, paid: 99, status: 'paid', items: [{ productId: 'p11', name: 'Batterie externe 20000 mAh', qty: 1, price: 99 }] },
  { id: 'v13', reference: 'VT-2026-0136', clientId: 'c5', clientName: 'Ines Bouazizi', date: '2026-12-08T11:10:00', total: 3199, cost: 2680, paid: 3199, status: 'paid', items: [{ productId: 'p5', name: 'Samsung Galaxy S24 256 Go Gris', qty: 1, price: 3199 }] },
  { id: 'v14', reference: 'VT-2026-0135', clientId: 'c6', clientName: 'Hatem Jebali', date: '2026-12-05T16:45:00', total: 45, cost: 18, paid: 45, status: 'paid', items: [{ productId: 'p7', name: 'Chargeur USB-C 25W', qty: 1, price: 45 }] },
  { id: 'v15', reference: 'VT-2026-0134', clientId: 'c7', clientName: 'Rania Cherif', date: '2026-12-03T10:05:00', total: 1299, cost: 980, paid: 800, status: 'partial', items: [{ productId: 'p2', name: 'Samsung Galaxy A55 256 Go Bleu', qty: 1, price: 1299 }] },
  { id: 'v16', reference: 'VT-2026-0133', clientId: 'c8', clientName: 'Walid Hamdi', date: '2026-12-01T18:00:00', total: 749, cost: 560, paid: 749, status: 'paid', items: [{ productId: 'p3', name: 'Xiaomi Redmi Note 13 256 Go Vert', qty: 1, price: 749 }] },
  { id: 'v17', reference: 'VT-2026-0120', clientId: 'c1', clientName: 'Amira Trabelsi', date: '2026-11-22T14:30:00', total: 2899, cost: 2450, paid: 2899, status: 'paid', items: [{ productId: 'p1', name: 'iPhone 15 128 Go Noir', qty: 1, price: 2899 }] },
  { id: 'v18', reference: 'VT-2026-0112', clientId: 'c2', clientName: 'Mohamed Gharbi', date: '2026-11-10T11:20:00', total: 1999, cost: 1680, paid: 1999, status: 'paid', items: [{ productId: 'p6', name: 'iPhone 13 128 Go Blanc', qty: 1, price: 1999 }] },
  { id: 'v19', reference: 'VT-2026-0104', clientId: 'c4', clientName: 'Youssef Khelifi', date: '2026-10-28T16:10:00', total: 1299, cost: 980, paid: 1299, status: 'paid', items: [{ productId: 'p2', name: 'Samsung Galaxy A55 256 Go Bleu', qty: 1, price: 1299 }] },
  { id: 'v20', reference: 'VT-2026-0098', clientId: 'c3', clientName: 'Sonia Mansouri', date: '2026-10-15T09:45:00', total: 699, cost: 520, paid: 699, status: 'paid', items: [{ productId: 'p4', name: 'Oppo A78 128 Go Doré', qty: 1, price: 699 }] },
]

export const seedRepairs = [
  { id: 'r1', reference: 'RP-2026-0088', clientId: 'c1', clientName: 'Amira Trabelsi', device: 'iPhone 14 Pro', issue: 'Écran fissuré', status: 'in_progress', date: '2026-12-22T09:30:00', estimatedCost: 420 },
  { id: 'r2', reference: 'RP-2026-0087', clientId: 'c4', clientName: 'Youssef Khelifi', device: 'Samsung Galaxy A34', issue: 'Batterie gonflée', status: 'ready', date: '2026-12-21T15:10:00', estimatedCost: 95 },
  { id: 'r3', reference: 'RP-2026-0086', clientId: 'c2', clientName: 'Mohamed Gharbi', device: 'Xiaomi Redmi 12', issue: 'Connecteur de charge', status: 'pending', date: '2026-12-23T08:50:00', estimatedCost: 60 },
  { id: 'r4', reference: 'RP-2026-0085', clientId: 'c5', clientName: 'Ines Bouazizi', device: 'iPhone 12', issue: 'Caméra arrière', status: 'in_progress', date: '2026-12-20T11:40:00', estimatedCost: 280 },
  { id: 'r5', reference: 'RP-2026-0084', clientId: 'c3', clientName: 'Sonia Mansouri', device: 'Oppo Reno 8', issue: 'Haut-parleur', status: 'ready', date: '2026-12-19T17:25:00', estimatedCost: 70 },
  { id: 'r6', reference: 'RP-2026-0083', clientId: 'c6', clientName: 'Hatem Jebali', device: 'Samsung Galaxy S21', issue: 'Écran tactile', status: 'delivered', date: '2026-12-18T10:00:00', estimatedCost: 350 },
  { id: 'r7', reference: 'RP-2026-0082', clientId: 'c7', clientName: 'Rania Cherif', device: 'iPhone 13 mini', issue: "Ne s'allume plus", status: 'in_progress', date: '2026-12-17T14:15:00', estimatedCost: 180 },
]

export const seedExpenses = [
  { id: 'e1', label: 'Loyer boutique Lac 2', category: 'rent', amount: 1800, date: '2026-12-01' },
  { id: 'e2', label: 'Facture STEG', category: 'utilities', amount: 246.75, date: '2026-12-08' },
  { id: 'e3', label: 'Internet fibre Topnet', category: 'utilities', amount: 79.9, date: '2026-12-05' },
  { id: 'e4', label: 'Salaire vendeur', category: 'salary', amount: 1200, date: '2026-12-20' },
  { id: 'e5', label: 'Fournitures caisse', category: 'supplies', amount: 64.5, date: '2026-12-12' },
  { id: 'e6', label: 'Publicité Facebook', category: 'marketing', amount: 150, date: '2026-12-15' },
  { id: 'e7', label: 'Loyer boutique Lac 2', category: 'rent', amount: 1800, date: '2026-11-01' },
]

export const seedPurchases = [
  { id: 'a1', reference: 'AC-2026-0041', supplierId: 's1', supplierName: 'Tunisie Telecom Distribution', date: '2026-12-10', amount: 8450, paid: 4000, dueDate: '2026-12-28', status: 'partial' },
  { id: 'a2', reference: 'AC-2026-0040', supplierId: 's2', supplierName: 'Maghreb Mobile Import', date: '2026-12-04', amount: 6120, paid: 6120, dueDate: '2026-12-18', status: 'paid' },
  { id: 'a3', reference: 'AC-2026-0039', supplierId: 's3', supplierName: 'Accessoires Plus', date: '2026-11-26', amount: 980.5, paid: 0, dueDate: '2026-12-26', status: 'unpaid' },
  { id: 'a4', reference: 'AC-2026-0038', supplierId: 's4', supplierName: 'Electro Medina', date: '2026-11-18', amount: 2340, paid: 1000, dueDate: '2026-12-20', status: 'partial' },
]

export const seedInvoices = [
  { id: 'f1', reference: 'FA-2026-0041', purchaseId: 'a1', supplierId: 's1', supplierName: 'Tunisie Telecom Distribution', amount: 8450, paid: 4000, dueDate: '2026-12-28', status: 'partial' },
  { id: 'f2', reference: 'FA-2026-0039', purchaseId: 'a3', supplierId: 's3', supplierName: 'Accessoires Plus', amount: 980.5, paid: 0, dueDate: '2026-12-26', status: 'unpaid' },
  { id: 'f3', reference: 'FA-2026-0038', purchaseId: 'a4', supplierId: 's4', supplierName: 'Electro Medina', amount: 2340, paid: 1000, dueDate: '2026-12-20', status: 'partial' },
]

export const seedNotifications = [
  { id: 'n1', type: 'lowStock', read: false, createdAt: '2026-12-23T08:10:00', payload: { name: 'Coque transparente iPhone 15' }, href: '/stock' },
  { id: 'n2', type: 'repairReady', read: false, createdAt: '2026-12-22T16:40:00', payload: { device: 'Samsung Galaxy A34' }, href: '/repairs' },
  { id: 'n3', type: 'invoiceDue', read: true, createdAt: '2026-12-21T09:00:00', payload: { ref: 'FA-2026-0039' }, href: '/purchases' },
]

export const seedSettings = {
  shopName: 'PhoneShop Lac 2',
  city: 'Tunis',
  phone: '71 000 111',
  currency: 'TND',
  language: 'fr',
}

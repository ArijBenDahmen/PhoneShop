import bcrypt from 'bcryptjs'
import { connectDb, disconnectDb } from './connection.js'
import {
  Client,
  Expense,
  Invoice,
  Notification,
  Product,
  Purchase,
  Repair,
  Sale,
  Setting,
  StockMovement,
  Store,
  Supplier,
  User,
} from './models.js'
import {
  seedClients,
  seedExpenses,
  seedInvoices,
  seedNotifications,
  seedProducts,
  seedPurchases,
  seedRepairs,
  seedSales,
  seedSettings,
  seedSuppliers,
  seedUsers,
} from './seedData.js'

export async function seedIfEmpty() {
  const users = await User.countDocuments()
  if (users > 0) return false
  await seedAll()
  return true
}

export async function seedAll() {
  await Promise.all([
    User.deleteMany({}),
    Store.deleteMany({}),
    Product.deleteMany({}),
    StockMovement.deleteMany({}),
    Client.deleteMany({}),
    Supplier.deleteMany({}),
    Sale.deleteMany({}),
    Repair.deleteMany({}),
    Purchase.deleteMany({}),
    Invoice.deleteMany({}),
    Expense.deleteMany({}),
    Notification.deleteMany({}),
    Setting.deleteMany({}),
  ])

  const storeId = 'store_demo'
  await Store.create({
    _id: storeId,
    name: seedSettings.shopName,
    city: seedSettings.city,
    phone: seedSettings.phone,
  })

  await User.insertMany(
    seedUsers.map((user) => ({
      _id: user.id,
      storeId,
      username: user.username,
      passwordHash: bcrypt.hashSync(user.password, 10),
      name: user.name,
      role: 'owner',
      email: user.email,
    })),
  )

  await Product.insertMany(
    seedProducts.map((product) => ({
      _id: product.id,
      storeId,
      ...product,
    })),
  )

  await StockMovement.insertMany(
    seedProducts
      .filter((product) => product.quantity > 0)
      .map((product) => ({
        _id: `mv_${product.id}`,
        productId: product.id,
        productName: product.name,
        type: 'in',
        quantity: product.quantity,
        quantityAfter: product.quantity,
        date: product.purchaseDate || '2026-12-01',
        reason: 'opening',
        source: 'product',
        documentRef: product.sku,
        storeId,
      })),
  )

  await Client.insertMany(seedClients.map((client) => ({ _id: client.id, storeId, ...client })))
  await Supplier.insertMany(seedSuppliers.map((supplier) => ({ _id: supplier.id, storeId, ...supplier })))

  await Sale.insertMany(
    seedSales.map((sale) => ({
      _id: sale.id,
      storeId,
      reference: sale.reference,
      clientId: sale.clientId,
      clientName: sale.clientName,
      date: sale.date,
      total: sale.total,
      cost: sale.cost,
      paid: sale.paid,
      status: sale.status,
      items: sale.items.map((item) => {
        const product = seedProducts.find((entry) => entry.id === item.productId)
        return { ...item, cost: product?.purchasePrice || 0 }
      }),
    })),
  )

  await Repair.insertMany(seedRepairs.map((repair) => ({ _id: repair.id, storeId, ...repair })))
  await Purchase.insertMany(
    seedPurchases.map((purchase) => ({
      _id: purchase.id,
      storeId,
      ...purchase,
      items: purchase.items || [],
    })),
  )
  await Invoice.insertMany(seedInvoices.map((invoice) => ({ _id: invoice.id, storeId, ...invoice })))
  await Expense.insertMany(seedExpenses.map((expense) => ({ _id: expense.id, storeId, ...expense })))
  await Notification.insertMany(
    seedNotifications.map((notification) => ({
      _id: notification.id,
      storeId,
      type: notification.type,
      read: notification.read,
      payload: notification.payload,
      href: notification.href,
      createdAt: notification.createdAt,
    })),
  )
  await Setting.create({ _id: storeId, ...seedSettings })
}

const DEMO_STORE_ID = 'store_demo'

async function dropIndexIfExists(model, name) {
  try {
    await model.collection.dropIndex(name)
  } catch (error) {
    if (error.code !== 27 && error.codeName !== 'IndexNotFound') throw error
  }
}

async function unsetEmptyProductFields() {
  for (const field of ['reference', 'barcode', 'imei']) {
    await Product.updateMany(
      { $or: [{ [field]: null }, { [field]: '' }] },
      { $unset: { [field]: 1 } },
    )
  }
}

export async function ensureStores() {
  const users = await User.find().lean()
  if (!users.length) return

  let demo = await Store.findById(DEMO_STORE_ID).lean()
  if (!demo) {
    demo = await Store.create({
      _id: DEMO_STORE_ID,
      name: seedSettings.shopName,
      city: seedSettings.city,
      phone: seedSettings.phone,
    })
  }

  const collections = [User, Product, StockMovement, Client, Supplier, Sale, Repair, Purchase, Invoice, Expense, Notification]
  for (const model of collections) {
    await model.updateMany({ storeId: { $exists: false } }, { $set: { storeId: DEMO_STORE_ID } })
    await model.updateMany({ storeId: null }, { $set: { storeId: DEMO_STORE_ID } })
  }

  const legacySettings = await Setting.findById('app').lean()
  const demoSettings = await Setting.findById(DEMO_STORE_ID).lean()
  if (legacySettings && !demoSettings) {
    await Setting.create({ ...legacySettings, _id: DEMO_STORE_ID })
  } else if (!demoSettings) {
    await Setting.create({ _id: DEMO_STORE_ID, ...seedSettings })
  }

  await User.updateMany({ role: 'admin' }, { $set: { role: 'owner' } })
  await unsetEmptyProductFields()
  for (const name of ['sku_1', 'reference_1', 'barcode_1', 'imei_1', 'storeId_1_reference_1', 'storeId_1_barcode_1', 'storeId_1_imei_1']) {
    await dropIndexIfExists(Product, name)
  }
  await dropIndexIfExists(Sale, 'reference_1')
  await Product.syncIndexes()
  await Sale.syncIndexes()
}

export async function ensureCatalogData() {
  await ensureStores()
  await Product.syncIndexes()
  await Product.updateMany({ active: { $exists: false } }, { $set: { active: true } })
  await Product.updateMany({ condition: { $exists: false } }, { $set: { condition: 'new' } })

  for (const product of seedProducts) {
    const current = await Product.findById(product.id).lean()
    if (!current) {
      await Product.create({ _id: product.id, storeId: DEMO_STORE_ID, ...product })
      continue
    }
    const patch = {}
    for (const field of ['reference', 'barcode', 'imei', 'model', 'condition', 'color', 'capacity', 'warranty', 'purchaseDate']) {
      if (!current[field] && product[field]) patch[field] = product[field]
    }
    if (Object.keys(patch).length) {
      await Product.updateOne({ _id: product.id }, { $set: patch })
    }
  }

  for (const purchase of seedPurchases) {
    const current = await Purchase.findById(purchase.id).lean()
    if (current && (!current.items || current.items.length === 0) && purchase.items?.length) {
      await Purchase.updateOne({ _id: purchase.id }, { $set: { items: purchase.items } })
    }
  }

  const movementCount = await StockMovement.countDocuments()
  if (movementCount === 0) {
    const products = await Product.find().lean()
    const openings = products
      .filter((product) => product.quantity > 0)
      .map((product) => ({
        _id: `mv_${product._id}`,
        productId: product._id,
        productName: product.name,
        type: 'in',
        quantity: product.quantity,
        quantityAfter: product.quantity,
        date: product.purchaseDate || '2026-12-01',
        reason: 'opening',
        source: 'product',
        documentRef: product.sku,
        storeId: product.storeId || DEMO_STORE_ID,
      }))
    if (openings.length) await StockMovement.insertMany(openings)
  }
}

const isDirectRun = process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('src/db/seed.js')
if (isDirectRun) {
  await connectDb()
  await seedAll()
  await disconnectDb()
  console.log('Base MongoDB réinitialisée avec les données de démonstration.')
}

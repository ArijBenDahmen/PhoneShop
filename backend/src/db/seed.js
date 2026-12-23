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

  await User.insertMany(
    seedUsers.map((user) => ({
      _id: user.id,
      username: user.username,
      passwordHash: bcrypt.hashSync(user.password, 10),
      name: user.name,
      role: user.role,
      email: user.email,
    })),
  )

  await Product.insertMany(
    seedProducts.map((product) => ({
      _id: product.id,
      ...product,
    })),
  )

  await Client.insertMany(seedClients.map((client) => ({ _id: client.id, ...client })))
  await Supplier.insertMany(seedSuppliers.map((supplier) => ({ _id: supplier.id, ...supplier })))

  await Sale.insertMany(
    seedSales.map((sale) => ({
      _id: sale.id,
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

  await Repair.insertMany(seedRepairs.map((repair) => ({ _id: repair.id, ...repair })))
  await Purchase.insertMany(
    seedPurchases.map((purchase) => ({
      _id: purchase.id,
      ...purchase,
      items: [],
    })),
  )
  await Invoice.insertMany(seedInvoices.map((invoice) => ({ _id: invoice.id, ...invoice })))
  await Expense.insertMany(seedExpenses.map((expense) => ({ _id: expense.id, ...expense })))
  await Notification.insertMany(
    seedNotifications.map((notification) => ({
      _id: notification.id,
      type: notification.type,
      read: notification.read,
      payload: notification.payload,
      href: notification.href,
      createdAt: notification.createdAt,
    })),
  )
  await Setting.create({ _id: 'app', ...seedSettings })
}

const isDirectRun = process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('src/db/seed.js')
if (isDirectRun) {
  await connectDb()
  await seedAll()
  await disconnectDb()
  console.log('Base MongoDB réinitialisée avec les données de démonstration.')
}

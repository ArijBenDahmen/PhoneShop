import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { config } from './config.js'
import { rejectSuperAdmin, requireAuth, requireOwner, requireSuperAdmin } from './middleware/auth.js'
import { attachTenant } from './middleware/tenant.js'
import { errorHandler } from './middleware/errorHandler.js'
import authRoutes from './modules/auth.routes.js'
import productRoutes from './modules/products.routes.js'
import stockRoutes from './modules/stock.routes.js'
import clientRoutes from './modules/clients.routes.js'
import supplierRoutes from './modules/suppliers.routes.js'
import saleRoutes from './modules/sales.routes.js'
import repairRoutes from './modules/repairs.routes.js'
import purchaseRoutes from './modules/purchases.routes.js'
import invoiceRoutes from './modules/invoices.routes.js'
import expenseRoutes from './modules/expenses.routes.js'
import notificationRoutes from './modules/notifications.routes.js'
import searchRoutes from './modules/search.routes.js'
import dashboardRoutes from './modules/dashboard.routes.js'
import reportRoutes from './modules/reports.routes.js'
import settingRoutes from './modules/settings.routes.js'
import userRoutes from './modules/users.routes.js'
import superadminRoutes from './modules/superadmin.routes.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(
    cors({
      origin: [config.frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '200kb' }))
  app.use(morgan('dev'))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'phoneshop-backend' })
  })

  app.use('/api', (req, res, next) => {
    if (req.method === 'OPTIONS') {
      next()
      return
    }
    if (req.method === 'POST' && (req.path === '/auth/login' || req.path === '/auth/login/')) {
      next()
      return
    }
    requireAuth(req, res, next)
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/superadmin', requireAuth, requireSuperAdmin, superadminRoutes)
  app.use('/api/products', requireAuth, rejectSuperAdmin, attachTenant, productRoutes)
  app.use('/api/stock', requireAuth, rejectSuperAdmin, attachTenant, stockRoutes)
  app.use('/api/clients', requireAuth, rejectSuperAdmin, attachTenant, clientRoutes)
  app.use('/api/suppliers', requireAuth, rejectSuperAdmin, attachTenant, requireOwner, supplierRoutes)
  app.use('/api/sales', requireAuth, rejectSuperAdmin, attachTenant, saleRoutes)
  app.use('/api/repairs', requireAuth, rejectSuperAdmin, attachTenant, repairRoutes)
  app.use('/api/purchases', requireAuth, rejectSuperAdmin, attachTenant, requireOwner, purchaseRoutes)
  app.use('/api/invoices', requireAuth, rejectSuperAdmin, attachTenant, requireOwner, invoiceRoutes)
  app.use('/api/expenses', requireAuth, rejectSuperAdmin, attachTenant, requireOwner, expenseRoutes)
  app.use('/api/notifications', requireAuth, rejectSuperAdmin, attachTenant, notificationRoutes)
  app.use('/api/search', requireAuth, rejectSuperAdmin, attachTenant, searchRoutes)
  app.use('/api/dashboard', requireAuth, rejectSuperAdmin, attachTenant, dashboardRoutes)
  app.use('/api/reports', requireAuth, rejectSuperAdmin, attachTenant, requireOwner, reportRoutes)
  app.use('/api/settings', requireAuth, rejectSuperAdmin, attachTenant, settingRoutes)
  app.use('/api/users', requireAuth, rejectSuperAdmin, attachTenant, userRoutes)

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route introuvable', code: 'NOT_FOUND' })
  })
  app.use(errorHandler)

  return app
}

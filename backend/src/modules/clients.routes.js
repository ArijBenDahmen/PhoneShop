import { Router } from 'express'
import { z } from 'zod'
import { Client, Repair, Sale } from '../db/models.js'
import { mapClient, mapRepair, mapSale } from '../db/mappers.js'
import { getClientRow, listClients } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { roundTnd } from '../utils/money.js'
import { tenantFilter, withStore } from '../tenant.js'
import { requireOwner } from '../middleware/auth.js'
import { publicRepair, publicSale } from '../utils/permissions.js'

const router = Router()

const clientSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

async function clientStats() {
  const [sales, repairs] = await Promise.all([Sale.find(tenantFilter()).lean(), Repair.find(tenantFilter()).lean()])
  return { sales, repairs }
}

function summarizeClient(client, sales, repairs) {
  const clientSales = sales.filter((sale) => sale.clientId === client.id && !sale.cancelled)
  const clientRepairs = repairs.filter((repair) => repair.clientId === client.id)
  const total = roundTnd(
    clientSales.reduce((sum, sale) => sum + (sale.total || 0), 0) +
      clientRepairs.reduce((sum, repair) => sum + (repair.finalCost ?? repair.estimatedCost ?? 0), 0),
  )
  const balance = roundTnd(clientSales.reduce((sum, sale) => sum + ((sale.total || 0) - (sale.paid || 0)), 0))
  return {
    ...client,
    operations: clientSales.length + clientRepairs.length,
    total,
    balance,
  }
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [clients, stats] = await Promise.all([listClients(), clientStats()])
    res.json(clients.map((client) => summarizeClient(client, stats.sales, stats.repairs)))
  }),
)

router.get(
  '/:id/sheet',
  asyncHandler(async (req, res) => {
    const client = mapClient(await getClientRow(req.params.id))
    if (!client) throw notFound('Client introuvable')
    const [sales, repairs] = await Promise.all([
      Sale.find(tenantFilter({ clientId: client.id })).sort({ date: -1 }).lean(),
      Repair.find(tenantFilter({ clientId: client.id })).sort({ date: -1 }).lean(),
    ])
    const mappedSales = sales.map((sale) => publicSale(mapSale(sale), req.user))
    const payments = mappedSales.flatMap((sale) =>
      (sale.payments || []).map((payment) => ({
        ...payment,
        saleId: sale.id,
        reference: sale.reference,
        cancelled: sale.cancelled,
      })),
    )
    res.json({
      client: summarizeClient(client, sales, repairs),
      sales: mappedSales,
      repairs: repairs.map((repair) => publicRepair(mapRepair(repair), req.user)),
      payments,
    })
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const client = mapClient(await getClientRow(req.params.id))
    if (!client) throw notFound('Client introuvable')
    res.json(client)
  }),
)

router.post(
  '/',
  validate(clientSchema),
  asyncHandler(async (req, res) => {
    const client = await Client.create(withStore({
      _id: createId('c'),
      name: req.body.name,
      phone: req.body.phone || null,
      city: req.body.city || null,
      email: req.body.email || null,
      notes: req.body.notes || null,
    }))
    res.status(201).json(mapClient(client.toObject()))
  }),
)

router.put(
  '/:id',
  validate(clientSchema.partial()),
  asyncHandler(async (req, res) => {
    const current = await getClientRow(req.params.id)
    if (!current) throw notFound('Client introuvable')
    const updated = await Client.findOneAndUpdate(
      tenantFilter({ _id: current._id }),
      {
        name: req.body.name ?? current.name,
        phone: req.body.phone ?? current.phone,
        city: req.body.city ?? current.city,
        email: req.body.email ?? current.email,
        notes: req.body.notes ?? current.notes,
      },
      { new: true },
    ).lean()
    res.json(mapClient(updated))
  }),
)

router.delete(
  '/:id',
  requireOwner,
  asyncHandler(async (req, res) => {
    const current = await getClientRow(req.params.id)
    if (!current) throw notFound('Client introuvable')
    await Client.findOneAndDelete(tenantFilter({ _id: current._id }))
    res.json({ ok: true })
  }),
)

export default router

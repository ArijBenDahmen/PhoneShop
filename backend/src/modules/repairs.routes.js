import { Router } from 'express'
import { z } from 'zod'
import { Client, Repair } from '../db/models.js'
import { getClientRow, getRepairById, listRepairs, nextStoreReference } from '../db/queries.js'
import { inTransaction } from '../db/transaction.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { tenantFilter, withStore } from '../tenant.js'

const router = Router()

const statuses = ['pending', 'in_progress', 'ready', 'delivered', 'cancelled']

const repairSchema = z.object({
  clientId: z.string().optional().nullable(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
  device: z.string().min(1),
  issue: z.string().min(1),
  status: z.enum(statuses).optional(),
  estimatedCost: z.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
})

// "22 123 456", "+216 22123456" et "0021622123456" désignent le même numéro
function phoneKey(value) {
  const digits = String(value || '').replace(/\D/g, '')
  const match = digits.match(/^(?:00)?216(\d{8})$/)
  return match ? match[1] : digits
}

async function withClientPhones(repairs) {
  const ids = [...new Set(repairs.map((repair) => repair.clientId).filter(Boolean))]
  const clients = ids.length ? await Client.find(tenantFilter({ _id: { $in: ids } })).select('phone').lean() : []
  const phones = new Map(clients.map((client) => [client._id, client.phone || '']))
  return repairs.map((repair) => ({ ...repair, clientPhone: phones.get(repair.clientId) || '' }))
}

async function repairWithPhone(id) {
  const repair = await getRepairById(id)
  return repair ? (await withClientPhones([repair]))[0] : null
}

// retrouve le client de la boutique par son numéro, sinon le crée
async function resolveClient(body, current = null) {
  const name = String(body.clientName || '').trim()
  const phone = String(body.clientPhone || '').trim()
  const key = phoneKey(phone)
  if (!name) throw badRequest('Le nom du client est obligatoire', 'CLIENT_REQUIRED')
  if (key.length < 8) throw badRequest('Numéro de téléphone invalide', 'PHONE_INVALID')

  const clients = await Client.find(tenantFilter()).sort({ createdAt: 1 }).lean()
  const linked = current?.clientId ? clients.find((client) => client._id === current.clientId) : null
  if (linked && phoneKey(linked.phone) === key) return { clientId: linked._id, clientName: name }

  const existing = clients.find((client) => phoneKey(client.phone) === key)
  if (existing) return { clientId: existing._id, clientName: name }

  if (linked && !phoneKey(linked.phone)) {
    await Client.updateOne(tenantFilter({ _id: linked._id }), { phone })
    return { clientId: linked._id, clientName: name }
  }

  const created = await Client.create(withStore({ _id: createId('c'), name, phone }))
  return { clientId: created._id, clientName: name }
}

router.get('/', asyncHandler(async (_req, res) => res.json(await withClientPhones(await listRepairs()))))

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 6, 50)
    res.json((await listRepairs()).slice(0, limit))
  }),
)

router.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    res.json((await listRepairs()).filter((repair) => repair.status === 'ready'))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const repair = await repairWithPhone(req.params.id)
    if (!repair) throw notFound('Réparation introuvable')
    res.json(repair)
  }),
)

router.post(
  '/',
  validate(repairSchema),
  asyncHandler(async (req, res) => {
    const id = createId('r')
    await inTransaction(async () => {
      let contact
      if (!req.body.clientId && req.body.clientPhone !== undefined) {
        contact = await resolveClient(req.body)
      } else {
        const client = req.body.clientId ? await getClientRow(req.body.clientId) : null
        const clientName = client?.name || req.body.clientName
        if (!clientName) throw badRequest('Le client est obligatoire')
        contact = { clientId: client?._id || null, clientName }
      }
      await Repair.create(withStore({
        _id: id,
        reference: await nextStoreReference(Repair, 'RP'),
        ...contact,
        device: req.body.device,
        issue: req.body.issue,
        status: req.body.status || 'pending',
        date: nowIso(),
        estimatedCost: req.body.estimatedCost ?? 0,
        notes: req.body.notes || null,
      }))
    })
    res.status(201).json(await repairWithPhone(id))
  }),
)

router.put(
  '/:id',
  validate(repairSchema.partial().extend({ finalCost: z.number().nonnegative().optional() })),
  asyncHandler(async (req, res) => {
    const current = await getRepairById(req.params.id)
    if (!current) throw notFound('Réparation introuvable')
    if (req.body.clientId) {
      const client = await getClientRow(req.body.clientId)
      if (!client) throw notFound('Client introuvable')
    }
    await inTransaction(async () => {
      const contact = !req.body.clientId && req.body.clientPhone !== undefined
        ? await resolveClient(req.body, current)
        : {
            clientId: req.body.clientId ?? current.clientId,
            clientName: req.body.clientName ?? current.clientName,
          }
      await Repair.findOneAndUpdate(tenantFilter({ _id: current.id }), {
        ...contact,
        device: req.body.device ?? current.device,
        issue: req.body.issue ?? current.issue,
        status: req.body.status ?? current.status,
        estimatedCost: req.body.estimatedCost ?? current.estimatedCost,
        finalCost: req.body.finalCost ?? current.finalCost,
        notes: req.body.notes ?? current.notes,
      })
    })
    res.json(await repairWithPhone(current.id))
  }),
)

router.patch(
  '/:id/status',
  validate(z.object({ status: z.enum(statuses) })),
  asyncHandler(async (req, res) => {
    const current = await getRepairById(req.params.id)
    if (!current) throw notFound('Réparation introuvable')
    await Repair.findOneAndUpdate(tenantFilter({ _id: current.id }), { status: req.body.status })
    res.json(await getRepairById(current.id))
  }),
)

export default router

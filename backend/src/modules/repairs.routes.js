import { Router } from 'express'
import { z } from 'zod'
import { Client, Repair } from '../db/models.js'
import { getClientRow, getRepairById, listRepairs, nextStoreReference } from '../db/queries.js'
import { inTransaction } from '../db/transaction.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, forbidden, notFound } from '../utils/http.js'
import { isOwner, publicRepair } from '../utils/permissions.js'
import { deliveryDate } from '../utils/money.js'
import { createId } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { resolveClient } from '../utils/clientContact.js'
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
  finalCost: z.number().nonnegative().optional(),
  partsCost: z.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
})

function checkPartsCost(req) {
  if (req.body.partsCost !== undefined && !isOwner(req.user)) {
    throw forbidden('Seul le propriétaire peut renseigner le coût des pièces.', 'OWNER_REQUIRED')
  }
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

router.get('/', asyncHandler(async (req, res) => {
  const repairs = await withClientPhones(await listRepairs())
  res.json(repairs.map((repair) => publicRepair(repair, req.user)))
}))

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 6, 50)
    res.json((await listRepairs()).slice(0, limit).map((repair) => publicRepair(repair, req.user)))
  }),
)

router.get(
  '/ready',
  asyncHandler(async (req, res) => {
    const ready = (await listRepairs()).filter((repair) => repair.status === 'ready')
    res.json(ready.map((repair) => publicRepair(repair, req.user)))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const repair = await repairWithPhone(req.params.id)
    if (!repair) throw notFound('Réparation introuvable')
    res.json(publicRepair(repair, req.user))
  }),
)

router.post(
  '/',
  validate(repairSchema),
  asyncHandler(async (req, res) => {
    checkPartsCost(req)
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
      const date = nowIso()
      await Repair.create(withStore({
        _id: id,
        reference: await nextStoreReference(Repair, 'RP'),
        ...contact,
        device: req.body.device,
        issue: req.body.issue,
        status: req.body.status || 'pending',
        date,
        deliveredAt: req.body.status === 'delivered' ? date : null,
        estimatedCost: req.body.estimatedCost ?? 0,
        finalCost: req.body.finalCost,
        partsCost: req.body.partsCost ?? 0,
        notes: req.body.notes || null,
      }))
    })
    res.status(201).json(publicRepair(await repairWithPhone(id), req.user))
  }),
)

const updateRepair = asyncHandler(async (req, res) => {
  checkPartsCost(req)
  await inTransaction(async () => {
    const current = await getRepairById(req.params.id)
    if (!current) throw notFound('Réparation introuvable')
    if (req.body.clientId) {
      const client = await getClientRow(req.body.clientId)
      if (!client) throw notFound('Client introuvable')
    }
    const contact = !req.body.clientId && req.body.clientPhone !== undefined
      ? await resolveClient(req.body, current)
      : {
          clientId: req.body.clientId ?? current.clientId,
          clientName: req.body.clientName ?? current.clientName,
        }
    const status = req.body.status ?? current.status
    await Repair.updateOne(tenantFilter({ _id: current.id }), {
      ...contact,
      device: req.body.device ?? current.device,
      issue: req.body.issue ?? current.issue,
      status,
      deliveredAt: status === 'delivered' ? deliveryDate(current) || nowIso() : null,
      estimatedCost: req.body.estimatedCost ?? current.estimatedCost,
      finalCost: req.body.finalCost ?? current.finalCost,
      partsCost: req.body.partsCost ?? current.partsCost,
      notes: req.body.notes ?? current.notes,
    })
  })
  res.json(publicRepair(await repairWithPhone(req.params.id), req.user))
})

router.put('/:id', validate(repairSchema.partial()), updateRepair)
router.patch('/:id/status', validate(z.object({ status: z.enum(statuses) })), updateRepair)

export default router

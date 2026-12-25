import { Router } from 'express'
import { z } from 'zod'
import { Repair } from '../db/models.js'
import { getClientRow, getRepairById, listRepairs, nextStoreReference } from '../db/queries.js'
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
  device: z.string().min(1),
  issue: z.string().min(1),
  status: z.enum(statuses).optional(),
  estimatedCost: z.number().nonnegative().optional(),
  notes: z.string().optional().nullable(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listRepairs())))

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
    const repair = await getRepairById(req.params.id)
    if (!repair) throw notFound('Réparation introuvable')
    res.json(repair)
  }),
)

router.post(
  '/',
  validate(repairSchema),
  asyncHandler(async (req, res) => {
    const client = req.body.clientId ? await getClientRow(req.body.clientId) : null
    const clientName = client?.name || req.body.clientName
    if (!clientName) throw badRequest('Le client est obligatoire')

    const id = createId('r')
    await Repair.create(withStore({
      _id: id,
      reference: await nextStoreReference(Repair, 'RP'),
      clientId: client?._id || null,
      clientName,
      device: req.body.device,
      issue: req.body.issue,
      status: req.body.status || 'pending',
      date: nowIso(),
      estimatedCost: req.body.estimatedCost ?? 0,
      notes: req.body.notes || null,
    }))
    res.status(201).json(await getRepairById(id))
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
    await Repair.findOneAndUpdate(tenantFilter({ _id: current.id }), {
      clientId: req.body.clientId ?? current.clientId,
      clientName: req.body.clientName ?? current.clientName,
      device: req.body.device ?? current.device,
      issue: req.body.issue ?? current.issue,
      status: req.body.status ?? current.status,
      estimatedCost: req.body.estimatedCost ?? current.estimatedCost,
      finalCost: req.body.finalCost ?? current.finalCost,
      notes: req.body.notes ?? current.notes,
    })
    res.json(await getRepairById(current.id))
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

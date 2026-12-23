import { Router } from 'express'
import { z } from 'zod'
import { Client } from '../db/models.js'
import { mapClient } from '../db/mappers.js'
import { getClientRow, listClients } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'

const router = Router()

const clientSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listClients())))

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
    const client = await Client.create({
      _id: createId('c'),
      name: req.body.name,
      phone: req.body.phone || null,
      city: req.body.city || null,
      email: req.body.email || null,
      notes: req.body.notes || null,
    })
    res.status(201).json(mapClient(client.toObject()))
  }),
)

router.put(
  '/:id',
  validate(clientSchema.partial()),
  asyncHandler(async (req, res) => {
    const current = await getClientRow(req.params.id)
    if (!current) throw notFound('Client introuvable')
    const updated = await Client.findByIdAndUpdate(
      current._id,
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
  asyncHandler(async (req, res) => {
    const current = await getClientRow(req.params.id)
    if (!current) throw notFound('Client introuvable')
    await Client.findByIdAndDelete(current._id)
    res.json({ ok: true })
  }),
)

export default router

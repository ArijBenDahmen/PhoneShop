import { Router } from 'express'
import { z } from 'zod'
import { Supplier } from '../db/models.js'
import { mapSupplier } from '../db/mappers.js'
import { getSupplierRow, listSuppliers } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { tenantFilter, withStore } from '../tenant.js'

const router = Router()

const supplierSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listSuppliers())))

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const supplier = mapSupplier(await getSupplierRow(req.params.id))
    if (!supplier) throw notFound('Fournisseur introuvable')
    res.json(supplier)
  }),
)

router.post(
  '/',
  validate(supplierSchema),
  asyncHandler(async (req, res) => {
    const supplier = await Supplier.create(withStore({
      _id: createId('s'),
      name: req.body.name,
      phone: req.body.phone || null,
      city: req.body.city || null,
      email: req.body.email || null,
      notes: req.body.notes || null,
    }))
    res.status(201).json(mapSupplier(supplier.toObject()))
  }),
)

router.put(
  '/:id',
  validate(supplierSchema.partial()),
  asyncHandler(async (req, res) => {
    const current = await getSupplierRow(req.params.id)
    if (!current) throw notFound('Fournisseur introuvable')
    const updated = await Supplier.findOneAndUpdate(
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
    res.json(mapSupplier(updated))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const current = await getSupplierRow(req.params.id)
    if (!current) throw notFound('Fournisseur introuvable')
    await Supplier.findOneAndDelete(tenantFilter({ _id: current._id }))
    res.json({ ok: true })
  }),
)

export default router

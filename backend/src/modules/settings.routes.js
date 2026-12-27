import { Router } from 'express'
import { z } from 'zod'
import { Setting, Store } from '../db/models.js'
import { getSettings } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler } from '../utils/http.js'
import { currentStoreId, tenantFilter } from '../tenant.js'
import { requireOwner } from '../middleware/auth.js'

const router = Router()

router.get('/', asyncHandler(async (_req, res) => res.json(await getSettings())))

router.put(
  '/',
  requireOwner,
  validate(
    z.object({
      shopName: z.string().min(1).optional(),
      city: z.string().optional(),
      phone: z.string().optional(),
      currency: z.string().optional(),
      language: z.enum(['fr', 'ar']).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const storeId = currentStoreId()
    await Setting.findOneAndUpdate(
      tenantFilter({ _id: storeId }),
      { ...req.body, storeId },
      { upsert: true, new: true },
    )
    if (req.body.shopName || req.body.city || req.body.phone) {
      await Store.findByIdAndUpdate(storeId, {
        name: req.body.shopName,
        city: req.body.city,
        phone: req.body.phone,
      })
    }
    res.json(await getSettings())
  }),
)

export default router

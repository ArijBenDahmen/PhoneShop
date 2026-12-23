import { Router } from 'express'
import { z } from 'zod'
import { Setting } from '../db/models.js'
import { getSettings } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler } from '../utils/http.js'

const router = Router()

router.get('/', asyncHandler(async (_req, res) => res.json(await getSettings())))

router.put(
  '/',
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
    await Setting.findByIdAndUpdate('app', req.body, { upsert: true, new: true })
    res.json(await getSettings())
  }),
)

export default router

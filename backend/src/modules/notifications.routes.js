import { Router } from 'express'
import { Notification } from '../db/models.js'
import { listNotifications } from '../db/queries.js'
import { asyncHandler } from '../utils/http.js'

const router = Router()

router.get('/', asyncHandler(async (_req, res) => res.json(await listNotifications())))

router.patch(
  '/read-all',
  asyncHandler(async (_req, res) => {
    await Notification.updateMany({}, { read: true })
    res.json(await listNotifications())
  }),
)

export default router

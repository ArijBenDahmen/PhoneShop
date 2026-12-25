import { Router } from 'express'
import { z } from 'zod'
import { Invoice, Purchase } from '../db/models.js'
import { getInvoiceById, listInvoices } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { addDays } from '../utils/dates.js'
import { paymentStatus, remainingDebt, roundTnd } from '../utils/money.js'
import { tenantFilter } from '../tenant.js'

const router = Router()

router.get('/', asyncHandler(async (_req, res) => res.json(await listInvoices())))

router.get(
  '/due',
  asyncHandler(async (req, res) => {
    const referenceDate = req.query.date ? new Date(req.query.date) : new Date()
    const limit = addDays(referenceDate, 7)
    const due = (await listInvoices()).filter(
      (invoice) => remainingDebt(invoice) > 0 && new Date(invoice.dueDate) <= limit,
    )
    res.json(due)
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const invoice = await getInvoiceById(req.params.id)
    if (!invoice) throw notFound('Facture introuvable')
    res.json(invoice)
  }),
)

router.patch(
  '/:id/payment',
  validate(z.object({ paid: z.number().nonnegative() })),
  asyncHandler(async (req, res) => {
    const invoice = await getInvoiceById(req.params.id)
    if (!invoice) throw notFound('Facture introuvable')
    const paid = roundTnd(req.body.paid)
    const status = paymentStatus(invoice.amount, paid)
    await Invoice.findOneAndUpdate(tenantFilter({ _id: invoice.id }), { paid, status })
    if (invoice.purchaseId) {
      await Purchase.findOneAndUpdate(tenantFilter({ _id: invoice.purchaseId }), { paid, status })
    }
    res.json(await getInvoiceById(invoice.id))
  }),
)

export default router

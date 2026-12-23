import { Router } from 'express'
import { z } from 'zod'
import { Invoice, Product, Purchase, StockMovement } from '../db/models.js'
import { getProductRow, getPurchaseById, getSupplierRow, listPurchases } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, badRequest, notFound } from '../utils/http.js'
import { createId, nextReference } from '../utils/ids.js'
import { nowIso } from '../utils/dates.js'
import { paymentStatus, roundTnd } from '../utils/money.js'

const router = Router()

const purchaseSchema = z.object({
  supplierId: z.string().optional().nullable(),
  supplierName: z.string().optional(),
  paid: z.number().nonnegative().optional(),
  dueDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
        price: z.number().nonnegative().optional(),
      }),
    )
    .min(1),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listPurchases())))

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const purchase = await getPurchaseById(req.params.id)
    if (!purchase) throw notFound('Achat introuvable')
    res.json(purchase)
  }),
)

router.post(
  '/',
  validate(purchaseSchema),
  asyncHandler(async (req, res) => {
    const supplier = req.body.supplierId ? await getSupplierRow(req.body.supplierId) : null
    const supplierName = supplier?.name || req.body.supplierName
    if (!supplierName) throw badRequest('Le fournisseur est obligatoire')

    const preparedItems = []
    for (const item of req.body.items) {
      const product = await getProductRow(item.productId)
      if (!product) throw notFound(`Produit introuvable: ${item.productId}`)
      preparedItems.push({
        product,
        qty: item.qty,
        price: item.price ?? product.purchasePrice,
      })
    }

    const amount = roundTnd(preparedItems.reduce((sum, item) => sum + item.price * item.qty, 0))
    const paid = roundTnd(req.body.paid ?? 0)
    const id = createId('a')
    const invoiceId = createId('f')
    const reference = nextReference('AC', await Purchase.countDocuments())
    const invoiceRef = nextReference('FA', await Invoice.countDocuments())
    const stamp = nowIso()
    const status = paymentStatus(amount, paid)

    await Purchase.create({
      _id: id,
      reference,
      supplierId: supplier?._id || null,
      supplierName,
      date: stamp.slice(0, 10),
      amount,
      paid,
      dueDate: req.body.dueDate || null,
      status,
      notes: req.body.notes || null,
      items: preparedItems.map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        qty: item.qty,
        price: item.price,
      })),
    })

    for (const item of preparedItems) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { quantity: item.qty },
        purchasePrice: item.price,
      })
      await StockMovement.create({
        _id: createId('mv'),
        productId: item.product._id,
        type: 'in',
        quantity: item.qty,
        reason: 'purchase',
        reference,
      })
    }

    await Invoice.create({
      _id: invoiceId,
      reference: invoiceRef,
      purchaseId: id,
      supplierId: supplier?._id || null,
      supplierName,
      amount,
      paid,
      dueDate: req.body.dueDate || null,
      status,
    })

    res.status(201).json(await getPurchaseById(id))
  }),
)

router.patch(
  '/:id/payment',
  validate(z.object({ paid: z.number().nonnegative() })),
  asyncHandler(async (req, res) => {
    const purchase = await getPurchaseById(req.params.id)
    if (!purchase) throw notFound('Achat introuvable')
    const paid = roundTnd(req.body.paid)
    const status = paymentStatus(purchase.amount, paid)
    await Purchase.findByIdAndUpdate(purchase.id, { paid, status })
    await Invoice.updateMany({ purchaseId: purchase.id }, { paid, status })
    res.json(await getPurchaseById(purchase.id))
  }),
)

export default router

import { Router } from 'express'
import { z } from 'zod'
import { Expense } from '../db/models.js'
import { mapExpense } from '../db/mappers.js'
import { getExpenseById, listExpenses } from '../db/queries.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, notFound } from '../utils/http.js'
import { createId } from '../utils/ids.js'
import { tenantFilter, withStore } from '../tenant.js'

const router = Router()

const expenseSchema = z.object({
  label: z.string().min(1),
  category: z.string().min(1),
  amount: z.number().positive(),
  date: z.string().min(1),
  notes: z.string().optional().nullable(),
})

router.get('/', asyncHandler(async (_req, res) => res.json(await listExpenses())))

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const expense = await getExpenseById(req.params.id)
    if (!expense) throw notFound('Dépense introuvable')
    res.json(expense)
  }),
)

router.post(
  '/',
  validate(expenseSchema),
  asyncHandler(async (req, res) => {
    const expense = await Expense.create(withStore({
      _id: createId('e'),
      label: req.body.label,
      category: req.body.category,
      amount: req.body.amount,
      date: req.body.date,
      notes: req.body.notes || null,
    }))
    res.status(201).json(mapExpense(expense.toObject()))
  }),
)

router.put(
  '/:id',
  validate(expenseSchema.partial()),
  asyncHandler(async (req, res) => {
    const current = await getExpenseById(req.params.id)
    if (!current) throw notFound('Dépense introuvable')
    const updated = await Expense.findOneAndUpdate(
      tenantFilter({ _id: current.id }),
      {
        label: req.body.label ?? current.label,
        category: req.body.category ?? current.category,
        amount: req.body.amount ?? current.amount,
        date: req.body.date ?? current.date,
        notes: req.body.notes ?? current.notes,
      },
      { new: true },
    ).lean()
    res.json(mapExpense(updated))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const current = await getExpenseById(req.params.id)
    if (!current) throw notFound('Dépense introuvable')
    await Expense.findOneAndDelete(tenantFilter({ _id: current.id }))
    res.json({ ok: true })
  }),
)

export default router

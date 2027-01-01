import { Router } from 'express'
import { listProducts, listRepairs, listSales } from '../db/queries.js'
import { asyncHandler } from '../utils/http.js'

const router = Router()

function matches(value, query) {
  return String(value || '')
    .toLowerCase()
    .includes(query)
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = String(req.query.q || '')
      .trim()
      .toLowerCase()
    if (query.length < 2) {
      res.json([])
      return
    }

    const [products, sales, repairs] = await Promise.all([
      listProducts(),
      listSales(),
      listRepairs(),
    ])

    const results = [
      ...products
        .filter(
          (item) =>
            matches(item.name, query) ||
            matches(item.sku, query) ||
            matches(item.reference, query) ||
            matches(item.barcode, query) ||
            matches(item.imei, query) ||
            (item.imeis || []).some((imei) => matches(imei, query)) ||
            matches(item.brand, query) ||
            matches(item.model, query),
        )
        .slice(0, 4)
        .map((item) => ({
          id: item.id,
          type: 'product',
          title: item.name,
          subtitle: item.sku,
          href: `/products/${item.id}`,
        })),
      ...sales
        .filter((item) => matches(item.reference, query) || matches(item.clientName, query))
        .slice(0, 4)
        .map((item) => ({
          id: item.id,
          type: 'sale',
          title: item.reference,
          subtitle: item.clientName,
          href: `/sales/${item.id}`,
        })),
      ...repairs
        .filter((item) => matches(item.reference, query) || matches(item.device, query) || matches(item.clientName, query))
        .slice(0, 4)
        .map((item) => ({
          id: item.id,
          type: 'repair',
          title: item.reference,
          subtitle: item.device,
          href: '/repairs',
        })),
    ]

    res.json(results.slice(0, 8))
  }),
)

export default router

import { Client } from '../db/models.js'
import { tenantFilter, withStore } from '../tenant.js'
import { badRequest } from './http.js'
import { createId } from './ids.js'

// "22 123 456", "+216 22123456" et "0021622123456" désignent le même numéro.
function phoneKey(value) {
  const digits = String(value || '').replace(/\D/g, '')
  const match = digits.match(/^(?:00)?216(\d{8})$/)
  return match ? match[1] : digits
}

export async function resolveClient(body, current = null) {
  const name = String(body.clientName || '').trim()
  const phone = String(body.clientPhone || '').trim()
  const key = phoneKey(phone)
  if (!name) throw badRequest('Le nom du client est obligatoire', 'CLIENT_REQUIRED')
  if (key.length < 8) throw badRequest('Numéro de téléphone invalide', 'PHONE_INVALID')

  const clients = await Client.find(tenantFilter()).select('phone').sort({ createdAt: 1 }).lean()
  const linked = current?.clientId ? clients.find((client) => client._id === current.clientId) : null
  if (linked && phoneKey(linked.phone) === key) return { clientId: linked._id, clientName: name }

  const existing = clients.find((client) => phoneKey(client.phone) === key)
  if (existing) return { clientId: existing._id, clientName: name }

  if (linked && !phoneKey(linked.phone)) {
    await Client.updateOne(tenantFilter({ _id: linked._id }), { phone })
    return { clientId: linked._id, clientName: name }
  }

  const created = await Client.create(withStore({ _id: createId('c'), name, phone }))
  return { clientId: created._id, clientName: name }
}

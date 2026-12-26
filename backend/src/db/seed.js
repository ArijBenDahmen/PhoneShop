import { Product, User } from './models.js'
import { attachExistingData, resolveCurrentStoreId } from './attachStore.js'

// Rattache les anciens documents à une boutique. Ne crée aucun produit, aucune boutique de démo, et ne supprime rien.
export async function ensureStores() {
  const users = await User.find().lean()
  if (!users.length) return

  const storeId = await resolveCurrentStoreId()
  if (storeId) await attachExistingData(storeId)
  await User.updateMany({ role: 'admin' }, { $set: { role: 'owner' } })
}

export async function ensureCatalogData() {
  await ensureStores()
  await Product.syncIndexes()
  await Product.updateMany({ active: { $exists: false } }, { $set: { active: true } })
  await Product.updateMany({ condition: { $exists: false } }, { $set: { condition: 'new' } })
}

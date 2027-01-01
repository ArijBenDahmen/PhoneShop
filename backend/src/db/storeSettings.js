import { Setting } from './models.js'
import { requireStoreId } from '../tenant.js'
import { HttpError } from '../utils/http.js'

export function storeSettingsFilter() {
  const storeId = requireStoreId()
  // Les anciennes fiches ont parfois seulement l'identifiant de boutique en _id.
  // null couvre aussi un champ absent. Ne jamais reprendre la fiche d'une autre boutique.
  return { _id: storeId, storeId: { $in: [storeId, null, ''] } }
}

export async function updateStoreSettings(update, { upsert = false } = {}) {
  const filter = storeSettingsFilter()
  const changes = { ...update, $set: { ...update.$set, storeId: filter._id } }
  try {
    await Setting.updateOne(filter, changes, { upsert })
  } catch (error) {
    if (!upsert || error.code !== 11000 || !error.keyPattern?._id) throw error

    // Une autre requête peut avoir initialisé la fiche entre-temps.
    const retry = await Setting.updateOne(filter, changes)
    if (!retry.matchedCount) {
      throw new HttpError(409, 'Les paramètres de cette boutique sont incohérents.', 'SETTINGS_CONFLICT')
    }
  }
}

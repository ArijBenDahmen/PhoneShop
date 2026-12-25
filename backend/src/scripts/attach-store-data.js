import '../config.js'
import { connectDb, disconnectDb } from '../db/connection.js'
import { attachExistingData, resolveCurrentStoreId } from '../db/attachStore.js'

await connectDb()

try {
  const storeId = await resolveCurrentStoreId()
  if (!storeId) {
    console.error('Aucun point de vente actuel trouvé.')
    process.exitCode = 1
  } else {
    const result = await attachExistingData(storeId)
    console.log(`Données rattachées au point de vente actuel. Documents mis à jour : ${result.attached}`)
  }
} finally {
  await disconnectDb()
}

import { createApp } from './app.js'
import { config } from './config.js'
import { connectDb } from './db/connection.js'
import { ensureCatalogData, ensureStores, seedIfEmpty } from './db/seed.js'

await connectDb()
const seeded = await seedIfEmpty()
if (!seeded) await ensureCatalogData()
else await ensureStores()
const app = createApp()

app.listen(config.port, () => {
  console.log(`API PhoneShop disponible sur http://localhost:${config.port}`)
  console.log(`MongoDB: ${config.mongoUri}`)
  if (seeded) {
    console.log('Base initialisée avec les données de démonstration.')
  }
})

import { createApp } from './app.js'
import { config } from './config.js'
import { connectDb } from './db/connection.js'
import { ensureCatalogData } from './db/seed.js'

await connectDb()
await ensureCatalogData()
const app = createApp()

app.listen(config.port, () => {
  console.log(`API PhoneShop disponible sur http://localhost:${config.port}`)
})

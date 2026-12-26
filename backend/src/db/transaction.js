import mongoose from 'mongoose'

// Toutes les écritures de fn réussissent ensemble, ou aucune (MongoDB Atlas ou replica set).
export async function inTransaction(fn) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      let result
      await mongoose.connection.transaction(async () => {
        result = await fn()
      })
      return result
    } catch (error) {
      // deux opérations ont pris le même numéro (VT-..., AC-...) : on recommence
      if (error.code !== 11000 || attempt >= 5) throw error
    }
  }
}

import mongoose from 'mongoose'
import { config } from '../config.js'

export async function connectDb() {
  mongoose.set('strictQuery', true)
  mongoose.set('transactionAsyncLocalStorage', true)
  await mongoose.connect(config.mongoUri)
  return mongoose.connection
}

export async function disconnectDb() {
  await mongoose.disconnect()
}

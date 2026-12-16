import { MongoClient } from 'mongodb'

// One client per server instance: Vercel reuses warm functions and dev reloads modules,
// so the promise lives on globalThis instead of reconnecting on every request.
const g = globalThis as unknown as { _mongo?: Promise<MongoClient> }

export const getDb = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
  g._mongo ??= new MongoClient(process.env.MONGODB_URI).connect()
  return (await g._mongo).db('movieforge')
}

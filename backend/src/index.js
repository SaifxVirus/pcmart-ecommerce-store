// Simple: Backend server entrypoint
import { app, connectMongo, connectPrisma } from './app.js'
import { seedDatabase } from './seed/seed.js'
import { Product } from './models/Product.js'
import { syncProductFile } from './utils/productStore.js'

const start = async () => {
  try {
    await connectMongo()
  } catch (err) {
    console.warn('Mongo connection unavailable at startup:', err.message)
  }

  try {
    await connectPrisma()
  } catch (err) {
    console.warn('Prisma connection unavailable at startup:', err.message)
  }

  try {
    await seedDatabase()
    await syncProductFile(await Product.find().lean())
  } catch (err) {
    console.warn('Database seeding or product sync skipped:', err.message)
  }

  const port = process.env.PORT || 5000
  app.listen(port, () => console.log(`backend listening on :${port}`))
}

start().catch((err) => {
  console.error(err)
  process.exit(1)
})

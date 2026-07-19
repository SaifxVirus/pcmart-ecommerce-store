import mongoose from 'mongoose'
import { connectMongo } from '../app.js'
import { seedDatabase } from './seed.js'

async function run() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/pcmart'
    process.env.MONGODB_URI = uri
    console.log('Connecting to Mongo at', uri)
    await connectMongo()
    await seedDatabase()
    console.log('MongoDB seed complete')
    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Mongo seed failed:', err)
    try { await mongoose.disconnect() } catch (e) {}
    process.exit(1)
  }
}

run()

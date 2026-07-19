import fs from 'fs/promises'
import mongoose from 'mongoose'
import os from 'os'
import path from 'path'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { connectMongo } from '../app.js'

export async function connectTestMongo() {
  process.env.SECURE_ACCOUNTS_FILE = process.env.SECURE_ACCOUNTS_FILE || path.resolve(os.tmpdir(), 'secure_accounts.test.json')
  const candidates = [
    process.env.MONGODB_URI,
    'mongodb://127.0.0.1:27017/pcmart-test',
    'mongodb://localhost:27017/pcmart-test',
  ].filter(Boolean)

  for (const uri of candidates) {
    try {
      await mongoose.disconnect().catch(() => {})
      process.env.MONGODB_URI = uri
      await connectMongo({ serverSelectionTimeoutMS: 2000, connectTimeoutMS: 2000, family: 4 })
      return { mongoServer: null, uri }
    } catch (err) {
      // Try the next candidate.
    }
  }

  const mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
    instance: { ip: '127.0.0.1', port: 27017, dbName: 'pcmart-test' },
    downloadDir: './.cache/mongodb-binaries',
  })

  process.env.MONGODB_URI = mongoServer.getUri()
  await connectMongo({ serverSelectionTimeoutMS: 2000, connectTimeoutMS: 2000, family: 4 })
  return { mongoServer, uri: process.env.MONGODB_URI }
}

export async function teardownTestMongo(mongoServer) {
  if (mongoose.connection.readyState !== 0) {
    if (mongoServer) {
      await mongoose.connection.dropDatabase().catch(() => {})
    }
    await mongoose.disconnect().catch(() => {})
  }

  const testFile = process.env.SECURE_ACCOUNTS_FILE
  if (testFile && path.basename(testFile) === 'secure_accounts.test.json') {
    await fs.unlink(testFile).catch(() => {})
  }

  if (mongoServer) {
    await mongoServer.stop().catch(() => {})
  }
}

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import path from 'path'
import fs from 'fs'
import mongoose from 'mongoose'

import { env } from './config/env.js'
import { routes } from './routes/index.js'
import { connectPostgres } from './prismaClient.js'

export const app = express()

export async function connectPrisma() {
  await connectPostgres()
}

export async function connectMongo(options = {}) {
  const uri = process.env.MONGODB_URI || env.MONGODB_URI
  const candidates = new Set([uri])

  try {
    const parsed = new URL(uri)
    const hostname = parsed.hostname
    const port = parsed.port ? `:${parsed.port}` : ''
    const suffix = `${parsed.pathname}${parsed.search}`

    const hosts = new Set([hostname])
    if (hostname === 'localhost' || hostname === 'mongo') {
      hosts.add('127.0.0.1')
    }

    for (const host of hosts) {
      const hostPart = host.includes(':') ? `[${host}]` : host
      candidates.add(`${parsed.protocol}//${hostPart}${port}${suffix}`)
    }
  } catch {
    // If URI parsing fails, fall back to the raw string only.
  }

  let lastErr
  for (const candidate of candidates) {
    try {
      await mongoose.connect(candidate, {
        serverSelectionTimeoutMS: 2000,
        connectTimeoutMS: 2000,
        family: 4,
        ...options,
      })
      return candidate
    } catch (e) {
      lastErr = e
    }
  }

  throw lastErr
}

const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })

app.use('/uploads', express.static(uploadsDir))
app.use(helmet())
app.use(cors())
app.use(express.json())
app.use(morgan('dev'))

app.get('/health', (req, res) => {
  res.json({ ok: true })
})

app.use('/api', routes)

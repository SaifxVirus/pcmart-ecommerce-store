import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()

export async function connectPostgres() {
  try {
    await prisma.$connect()
  } catch (err) {
    console.error('Failed to connect to Postgres via Prisma:', err)
    throw err
  }
}

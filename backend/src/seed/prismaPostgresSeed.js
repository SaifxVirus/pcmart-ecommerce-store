import bcrypt from 'bcrypt'
import crypto from 'crypto'
import { prisma } from '../prismaClient.js'

const DEFAULT_ADMIN = {
  email: process.env.ADMIN_EMAIL || 'admin@pcmart.com',
  password: process.env.ADMIN_PASSWORD || 'Admin123!',
  name: process.env.ADMIN_NAME || 'PcMart Admin',
}

const sampleProducts = [
  { name: 'Wireless Headphones', description: 'Comfort fit, rich bass, and clear calls.', price: 79.99, category: 'audio', stock: 25, imageUrl: '' },
  { name: 'Smart Watch', description: 'Track your workouts and stay connected.', price: 149.0, category: 'wearables', stock: 18, imageUrl: '' },
  { name: 'Mechanical Keyboard', description: 'Tactile switches with programmable keys.', price: 109.5, category: 'keyboards', stock: 12, imageUrl: '' },
  { name: 'USB-C Charging Cable (2m)', description: 'Braided cable with fast charging support.', price: 14.99, category: 'other', stock: 60, imageUrl: '' },
  { name: 'Wireless Mouse', description: 'Ergonomic design with precise tracking.', price: 24.5, category: 'mice', stock: 40, imageUrl: '' },
]

async function seed() {
  try {
    await prisma.$connect()

    // Upsert admin user
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10)
    const specialToken = crypto.randomBytes(12).toString('hex')
    await prisma.user.upsert({
      where: { email: DEFAULT_ADMIN.email },
      update: { name: DEFAULT_ADMIN.name, passwordHash },
      create: { name: DEFAULT_ADMIN.name, email: DEFAULT_ADMIN.email, passwordHash, role: 'admin', specialToken },
    })

    // Upsert products (name is not unique in schema, so use findFirst then create/update)
    for (const p of sampleProducts) {
      const existing = await prisma.product.findFirst({ where: { name: p.name } })
      if (existing) {
        await prisma.product.update({ where: { id: existing.id }, data: { description: p.description, price: p.price, category: p.category, stock: p.stock, imageUrl: p.imageUrl } })
      } else {
        await prisma.product.create({ data: { name: p.name, description: p.description, price: p.price, category: p.category, stock: p.stock, imageUrl: p.imageUrl } })
      }
    }

    const products = await prisma.product.findMany({ orderBy: { createdAt: 'desc' }, take: 10 })
    console.log('Seeded products:', products.map((x) => x.name))
    await prisma.$disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Prisma seed failed:', err)
    try {
      await prisma.$disconnect()
    } catch (e) {}
    process.exit(1)
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('prismaPostgresSeed.js')) {
  seed()
}

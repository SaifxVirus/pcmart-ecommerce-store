// Simple: Seed script to populate initial data (development/testing only)
import bcrypt from 'bcrypt'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'

const DEFAULT_ADMIN = {
  email: process.env.ADMIN_EMAIL || 'admin@pcmart.com',
  password: process.env.ADMIN_PASSWORD || 'Admin123!',
  name: process.env.ADMIN_NAME || 'PcMart Admin',
}

const sampleProducts = [
  {
    name: 'Wireless Headphones',
    description: 'Comfort fit, rich bass, and clear calls.',
    price: 79.99,
    category: 'audio',
    stock: 25,
    imageUrl: '',
    createdAt: new Date(),
  },
  {
    name: 'Smart Watch',
    description: 'Track your workouts and stay connected.',
    price: 149.0,
    category: 'wearables',
    stock: 18,
    imageUrl: '',
    createdAt: new Date(),
  },
  {
    name: 'Mechanical Keyboard',
    description: 'Tactile switches with programmable keys.',
    price: 109.5,
    category: 'keyboards',
    stock: 12,
    imageUrl: '',
    createdAt: new Date(),
  },
  {
    name: 'USB-C Charging Cable (2m)',
    description: 'Braided cable with fast charging support.',
    price: 14.99,
    category: 'other',
    stock: 60,
    imageUrl: '',
    createdAt: new Date(),
  },
  {
    name: 'Wireless Mouse',
    description: 'Ergonomic design with precise tracking.',
    price: 24.5,
    category: 'mice',
    stock: 40,
    imageUrl: '',
    createdAt: new Date(),
  },
]


export async function seedDatabase() {
  // Seed admin user
  const existingAdmin = await User.findOne({ email: DEFAULT_ADMIN.email })
  let adminUser = existingAdmin

  if (!adminUser) {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10)
    adminUser = await User.create({
      name: DEFAULT_ADMIN.name,
      email: DEFAULT_ADMIN.email,
      passwordHash,
      role: 'admin',
    })
  }

  // Seed missing products on startup. Do not overwrite existing product data.
  for (const p of sampleProducts) {
    const existingProducts = await Product.find({ name: p.name })
    if (existingProducts.length === 0) {
      await Product.create({ ...p, createdBy: adminUser._id })
      continue
    }

    if (existingProducts.length > 1) {
      const [keep, ...remove] = existingProducts
      await Product.deleteMany({ _id: { $in: remove.map((doc) => doc._id) } })
    }
  }

}


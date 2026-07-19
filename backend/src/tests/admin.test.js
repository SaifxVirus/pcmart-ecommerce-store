import request from 'supertest'
import bcrypt from 'bcrypt'
import fs from 'fs/promises'
import path from 'path'
import { app } from '../app.js'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { connectTestMongo, teardownTestMongo } from './testMongo.js'

let adminToken
let mongoServer
const createdUserIds = []
const createdProductIds = []
const uploadedFiles = []

beforeAll(async () => {
  const result = await connectTestMongo()
  mongoServer = result.mongoServer

  const password = 'Admin123!'
  const admin = await User.create({
    name: 'Admin User',
    email: `admin-test-${Date.now()}@pcmart.com`,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'admin',
  })
  createdUserIds.push(admin._id.toString())

  const loginRes = await request(app).post('/api/auth/login').send({
    email: admin.email,
    password,
  })

  adminToken = loginRes.body.accessToken
}, 60000)

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await User.deleteMany({ _id: { $in: createdUserIds } }).catch(() => {})
  }

  if (createdProductIds.length > 0) {
    await Product.deleteMany({ _id: { $in: createdProductIds } }).catch(() => {})
  }

  for (const fileUrl of uploadedFiles) {
    try {
      const filename = path.basename(String(fileUrl))
      await fs.unlink(path.join(process.cwd(), 'uploads', filename))
    } catch {
      // Ignore missing files
    }
  }

  await teardownTestMongo(mongoServer)
}, 60000)

describe('Admin routes', () => {
  it('loads secure accounts for admin', async () => {
    const res = await request(app)
      .get('/api/auth/secure-accounts')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.statusCode).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('allows admin to change another user role', async () => {
    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Role User',
      email: `roleuser-${Date.now()}@pcmart.test`,
      password: 'Password123!',
      role: 'customer',
    })

    expect(userRes.statusCode).toBe(201)
    const userId = userRes.body.id

    const roleRes = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' })

    expect(roleRes.statusCode).toBe(200)
    expect(roleRes.body).toHaveProperty('role', 'admin')
    createdUserIds.push(userId)

    const secureRes = await request(app)
      .get('/api/auth/secure-accounts')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(secureRes.statusCode).toBe(200)
    expect(secureRes.body.some((account) => account.userId === userId && account.role === 'admin')).toBe(true)
  })

  it('returns activity logs after a new registration', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Activity User',
      email: `activity-${Date.now()}@pcmart.test`,
      password: 'Password123!',
    })

    expect(registerRes.statusCode).toBe(201)

    const activityRes = await request(app)
      .get('/api/admin/activity')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(activityRes.statusCode).toBe(200)
    expect(Array.isArray(activityRes.body)).toBe(true)
    expect(activityRes.body.some((item) => item.entity === 'user' && item.action === 'registered')).toBe(true)
    createdUserIds.push(registerRes.body.id)
  })

  it('returns store statistics for admins', async () => {
    const res = await request(app)
      .get('/api/orders/stats')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.statusCode).toBe(200)
    expect(res.body).toHaveProperty('ordersCount')
    expect(res.body).toHaveProperty('revenue')
    expect(res.body).toHaveProperty('customersCount')
  })

  it('accepts multiple uploaded images when creating a product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('images', Buffer.from('image-one'), { filename: 'one.png', contentType: 'image/png' })
      .attach('images', Buffer.from('image-two'), { filename: 'two.png', contentType: 'image/png' })
      .field({
        name: 'Multi Image Product',
        description: 'Supports a gallery',
        price: '19.99',
        stock: '8',
        category: 'gadgets',
      })

    expect(res.statusCode).toBe(201)
    expect(Array.isArray(res.body.images)).toBe(true)
    expect(res.body.images).toHaveLength(2)
    expect(res.body.imageUrl).toContain('/uploads/')

    createdProductIds.push(res.body._id)
    if (Array.isArray(res.body.images)) {
      uploadedFiles.push(...res.body.images)
    } else if (res.body.imageUrl) {
      uploadedFiles.push(res.body.imageUrl)
    }
  })
})

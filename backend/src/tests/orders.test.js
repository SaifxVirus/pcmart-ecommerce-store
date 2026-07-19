import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../app.js'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { Cart } from '../models/Cart.js'
import { connectTestMongo, teardownTestMongo } from './testMongo.js'

let userToken
let productId
let mongoServer

beforeAll(async () => {
  const result = await connectTestMongo()
  mongoServer = result.mongoServer

  const password = 'Order12345!'
  const user = await User.create({
    name: 'Order User',
    email: `order-user-${Date.now()}@pcmart.com`,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'customer',
  })

  const product = await Product.create({
    name: 'Orderable Product',
    description: 'A product for order tests',
    price: 30.0,
    category: 'test',
    stock: 5,
  })

  productId = product._id.toString()

  const cart = await Cart.create({ userId: user._id, items: [{ productId: product._id, quantity: 2 }] })

  const loginRes = await request(app).post('/api/auth/login').send({
    email: user.email,
    password,
  })

  userToken = loginRes.body.accessToken
}, 60000)

afterAll(async () => {
  await teardownTestMongo(mongoServer)
}, 60000)

describe('Order routes', () => {
  it('creates an order from cart and clears the cart', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ address: '123 Lane', phone: '555-1234', paymentMethod: 'card' })

    expect(createRes.statusCode).toBe(201)
    expect(createRes.body).toHaveProperty('_id')
    expect(createRes.body.total).toBe(60)

    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${userToken}`)

    expect(cartRes.statusCode).toBe(200)
    expect(cartRes.body.items).toHaveLength(0)
  })

  it('returns customer orders', async () => {
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)

    expect(res.statusCode).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThanOrEqual(1)
  })
})

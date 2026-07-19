import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../app.js'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { connectTestMongo, teardownTestMongo } from './testMongo.js'

let userToken
let productId
let mongoServer

beforeAll(async () => {
  const result = await connectTestMongo()
  mongoServer = result.mongoServer

  const password = 'Test12345!'
  const user = await User.create({
    name: 'Review User',
    email: `review-user-${Date.now()}@pcmart.com`,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'customer',
  })

  const product = await Product.create({
    name: 'Reviewable Product',
    description: 'A product to review',
    price: 49.99,
    category: 'test',
    stock: 10,
  })

  productId = product._id.toString()

  const loginRes = await request(app).post('/api/auth/login').send({
    email: user.email,
    password,
  })

  userToken = loginRes.body.accessToken
}, 60000)

afterAll(async () => {
  await teardownTestMongo(mongoServer)
}, 60000)

describe('Review routes', () => {
  it('creates and fetches product reviews', async () => {
    const createRes = await request(app)
      .post(`/api/reviews/product/${productId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ rating: 5, comment: 'Great item!' })

    expect(createRes.statusCode).toBe(201)
    expect(createRes.body).toHaveProperty('_id')
    expect(createRes.body.rating).toBe(5)
    expect(createRes.body.comment).toBe('Great item!')

    const fetchRes = await request(app).get(`/api/reviews/product/${productId}`)
    expect(fetchRes.statusCode).toBe(200)
    expect(Array.isArray(fetchRes.body)).toBe(true)
    expect(fetchRes.body.length).toBeGreaterThanOrEqual(1)
    expect(fetchRes.body[0]).toHaveProperty('rating')
  })

  it('rejects invalid review ratings', async () => {
    const createRes = await request(app)
      .post(`/api/reviews/product/${productId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ rating: 0, comment: 'Too low' })

    expect(createRes.statusCode).toBe(400)
    expect(createRes.body).toHaveProperty('message')
  })
})

import request from 'supertest'
import { app } from '../app.js'
import { User } from '../models/User.js'
import { connectTestMongo, teardownTestMongo } from './testMongo.js'

let mongoServer

beforeAll(async () => {
  const result = await connectTestMongo()
  mongoServer = result.mongoServer
}, 60000)

afterAll(async () => {
  await teardownTestMongo(mongoServer)
}, 60000)

describe('Auth API', () => {
  it('registers a new user and allows login', async () => {
    const email = `test+${Date.now()}@example.com`
    const password = 'Password123!'

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email,
      password,
    })

    expect(registerRes.statusCode).toBe(201)
    expect(registerRes.body).toHaveProperty('id')

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password,
    })

    expect(loginRes.statusCode).toBe(200)
    expect(loginRes.body).toHaveProperty('accessToken')
  })

  it('allows a user to delete their own account', async () => {
    const email = `delete-test+${Date.now()}@example.com`
    const password = 'Password123!'

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Delete User',
      email,
      password,
    })
    expect(registerRes.statusCode).toBe(201)

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password,
    })
    expect(loginRes.statusCode).toBe(200)
    const token = loginRes.body.accessToken
    expect(token).toBeTruthy()

    const deleteRes = await request(app)
      .delete('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(deleteRes.statusCode).toBe(200)
    expect(deleteRes.body).toHaveProperty('message', 'Account deleted')

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(meRes.statusCode).toBe(401)
  })
})

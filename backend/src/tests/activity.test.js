import request from 'supertest'
import { app } from '../app.js'
import { User } from '../models/User.js'
import { ActivityLog } from '../models/ActivityLog.js'
import { connectTestMongo, teardownTestMongo } from './testMongo.js'

let mongoServer

beforeAll(async () => {
  const result = await connectTestMongo()
  mongoServer = result.mongoServer
}, 60000)

afterAll(async () => {
  await teardownTestMongo(mongoServer)
}, 60000)

describe('Activity logging', () => {
  it('persists registration activity entries to MongoDB', async () => {
    const email = `activity-mongo-${Date.now()}@pcmart.test`

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Mongo Activity User',
      email,
      password: 'Password123!',
    })

    expect(registerRes.statusCode).toBe(201)

    const logs = await ActivityLog.find({ entity: 'user', action: 'registered' }).lean()
    expect(logs.length).toBeGreaterThan(0)
    expect(logs.some((item) => item.userId?.toString() === registerRes.body.id.toString())).toBe(true)
  })
})

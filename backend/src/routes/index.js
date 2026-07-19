// Simple: Central router registering API route groups
import express from 'express'

import { authRoutes } from './auth.js'
import { productsRoutes } from './products.js'
import { cartRoutes } from './cart.js'
import { orderRoutes } from './orders.js'
import { reviewRoutes } from './reviews.js'
import { adminRoutes } from './admin.js'

export const routes = express.Router()

routes.get('/', (req, res) => {
  res.json({ name: 'pcmart-backend' })
})

routes.use('/auth', authRoutes)

routes.use('/products', productsRoutes)

routes.use('/cart', cartRoutes)

routes.use('/orders', orderRoutes)

routes.use('/reviews', reviewRoutes)

routes.use('/admin', adminRoutes)

// Simple: Order routes and aggregation helpers
import express from 'express'
import { Cart } from '../models/Cart.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { User } from '../models/User.js'
import { requireAuth } from '../middlewares/auth.js'
import { logActivity } from '../utils/activityLogger.js'

export const orderRoutes = express.Router()

orderRoutes.get('/most-bought', async (req, res) => {
  try {
    const result = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 1 },
    ])

    if (!result.length) {
      return res.json(null)
    }

    res.json({ name: result[0].name, quantity: result[0].totalQuantity })
  } catch (err) {
    res.status(500).json({ message: 'Failed to load most bought product' })
  }
})

orderRoutes.get('/stats', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })

    const [ordersCount, revenueAgg, customersAgg, topProduct] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: null, revenue: { $sum: '$total' } } }]),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $unwind: '$items' },
        { $group: { _id: '$items.productId', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' } } },
        { $sort: { quantity: -1 } },
        { $limit: 1 },
      ]),
    ])

    res.json({
      ordersCount,
      revenue: revenueAgg[0]?.revenue || 0,
      customersCount: customersAgg,
      topProduct: topProduct[0] ? { name: topProduct[0].name, quantity: topProduct[0].quantity } : null,
    })
  } catch (err) {
    res.status(500).json({ message: 'Failed to load store stats' })
  }
})

orderRoutes.use(requireAuth)

orderRoutes.post('/', async (req, res) => {
  try {
    const { address, phone, paymentMethod } = req.body || {}
    if (!address || !phone) return res.status(400).json({ message: 'Address and phone are required' })

    const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId')
    if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Cart is empty' })

    const orderItems = cart.items.map((item) => {
      const product = item.productId
      return {
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        imageUrl: product.imageUrl,
      }
    })

    const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

    // Ensure all ordered products still have enough stock before saving the order
    for (const item of cart.items) {
      const product = item.productId
      if (!product) {
        return res.status(400).json({ message: 'Cart contains invalid product data' })
      }
      if (product.stock < item.quantity) {
        return res.status(409).json({ message: `Not enough stock for ${product.name}` })
      }
    }

    const updatedProducts = await Promise.all(
      cart.items.map(async (item) => {
        const updated = await Product.findOneAndUpdate(
          { _id: item.productId._id, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true },
        )
        if (!updated) {
          throw new Error(`Insufficient stock for product ${item.productId.name}`)
        }
        return updated
      }),
    )

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      shipping: { address, phone },
      total,
      paymentMethod: paymentMethod || 'pay_at_delivery',
    })

    await logActivity({
      userId: req.user._id.toString(),
      entity: 'order',
      action: 'created',
      metadata: { orderId: order._id.toString(), total },
    }).catch(() => {})

    cart.items = []
    await cart.save()

    res.status(201).json(order)
  } catch (error) {
    res.status(500).json({ message: 'Failed to create order' })
  }
})

orderRoutes.get('/', async (req, res) => {
  try {
    const query = req.user.role === 'admin' ? {} : { userId: req.user._id }
    const orders = await Order.find(query)
      .populate({ path: 'userId', select: 'name' })
      .sort({ createdAt: -1 })

    const response = orders.map((order) => {
      const orderObject = order.toObject()
      return {
        ...orderObject,
        buyerName: orderObject.userId?.name || undefined,
        userId: undefined,
      }
    })

    res.json(response)
  } catch {
    res.status(500).json({ message: 'Failed to load orders' })
  }
})

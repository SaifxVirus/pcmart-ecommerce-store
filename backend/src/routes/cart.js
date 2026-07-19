// Simple: Cart-related API routes
import express from 'express'
import { Cart } from '../models/Cart.js'
import { Product } from '../models/Product.js'
import { requireAuth } from '../middlewares/auth.js'

export const cartRoutes = express.Router()

cartRoutes.use(requireAuth)

cartRoutes.get('/', async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId')
  if (!cart) return res.json({ items: [] })
  res.json(cart)
})

cartRoutes.post('/items', async (req, res) => {
  try {
    const { productId, quantity } = req.body || {}
    if (!productId) return res.status(400).json({ message: 'productId is required' })
    const qty = Math.max(1, Number(quantity) || 1)

    const product = await Product.findById(productId)
    if (!product) return res.status(404).json({ message: 'Product not found' })
    if (product.stock < qty) return res.status(409).json({ message: 'Not enough stock' })

    let cart = await Cart.findOne({ userId: req.user._id })
    if (!cart) {
      cart = await Cart.create({ userId: req.user._id, items: [] })
    }

    const existing = cart.items.find((i) => String(i.productId) === String(productId))
    if (existing) {
      const newQty = existing.quantity + qty
      if (product.stock < newQty) return res.status(409).json({ message: 'Not enough stock' })
      existing.quantity = newQty
    } else {
      cart.items.push({ productId, quantity: qty })
    }

    await cart.save()
    res.json(cart)
  } catch {
    res.status(500).json({ message: 'Failed to add to cart' })
  }
})

cartRoutes.patch('/items/:productId', async (req, res) => {
  try {
    const { productId } = req.params
    const { quantity } = req.body || {}
    const qty = Number(quantity)

    if (!Number.isFinite(qty) || qty < 1) return res.status(400).json({ message: 'quantity must be >= 1' })

    const product = await Product.findById(productId)
    if (!product) return res.status(404).json({ message: 'Product not found' })
    if (product.stock < qty) return res.status(409).json({ message: 'Not enough stock' })

    const cart = await Cart.findOne({ userId: req.user._id })
    if (!cart) return res.status(404).json({ message: 'Cart not found' })

    const item = cart.items.find((i) => String(i.productId) === String(productId))
    if (!item) return res.status(404).json({ message: 'Item not in cart' })

    item.quantity = qty
    await cart.save()

    // Ensure product fields (name/price/imageUrl) are available immediately after update
    const populated = await Cart.findOne({ userId: req.user._id }).populate('items.productId')
    res.json(populated || cart)

  } catch {
    res.status(500).json({ message: 'Failed to update cart item' })
  }
})

cartRoutes.delete('/items/:productId', async (req, res) => {
  try {
    const { productId } = req.params
    const cart = await Cart.findOne({ userId: req.user._id })
    if (!cart) return res.json({ items: [] })

    cart.items = cart.items.filter((i) => String(i.productId) !== String(productId))
    await cart.save()

    const populated = await Cart.findOne({ userId: req.user._id }).populate('items.productId')
    res.json(populated || cart)
  } catch {
    res.status(500).json({ message: 'Failed to remove item' })
  }
})


import express from 'express'
import { requireAuth } from '../middlewares/auth.js'
import { Review } from '../models/Review.js'
import { logActivity } from '../utils/activityLogger.js'

export const reviewRoutes = express.Router()

reviewRoutes.get('/product/:productId', async (req, res) => {
  try {
    const reviews = await Review.find({ productId: req.params.productId }).sort({ createdAt: -1 })
    res.json(reviews)
  } catch (err) {
    res.status(500).json({ message: 'Failed to load reviews' })
  }
})

reviewRoutes.post('/product/:productId', requireAuth, async (req, res) => {
  try {
    const { rating, comment } = req.body || {}
    const productId = req.params.productId

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' })
    }

    const review = await Review.create({
      productId,
      userId: req.user._id,
      rating: Number(rating),
      comment: comment ? String(comment) : '',
    })

    await logActivity({
      userId: req.user._id.toString(),
      entity: 'review',
      action: 'created',
      metadata: { productId, rating: Number(rating) },
    }).catch(() => {})

    res.status(201).json(review)
  } catch (err) {
    res.status(500).json({ message: 'Failed to create review' })
  }
})

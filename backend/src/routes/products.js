// Simple: Product-related API routes
import express from 'express'
import path from 'path'
import fs from 'fs'
import { Product } from '../models/Product.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'
import { syncProductFile } from '../utils/productStore.js'
import multer from 'multer'

export const productsRoutes = express.Router()

const uploadDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const base = path.basename(file.originalname || 'image').replace(/[^a-zA-Z0-9.-]+/g, '_').slice(0, 80)
    const uniqueName = `${Date.now()}-${base || 'image'}${ext}`
    cb(null, uniqueName)
  },
})

const upload = multer({ storage })
const multipleUpload = upload.fields([{ name: 'images', maxCount: 8 }])

function getUploadedImages(req) {
  const files = req.files?.images || []
  if (Array.isArray(files) && files.length > 0) {
    return files.map((file) => `/uploads/${file.filename}`)
  }

  if (req.body?.images) {
    if (Array.isArray(req.body.images)) {
      return req.body.images.map((url) => String(url).trim()).filter(Boolean)
    }
    if (typeof req.body.images === 'string') {
      try {
        const parsed = JSON.parse(req.body.images)
        if (Array.isArray(parsed)) {
          return parsed.map((url) => String(url).trim()).filter(Boolean)
        }
      } catch {
        return String(req.body.images).split(',').map((url) => String(url).trim()).filter(Boolean)
      }
    }
  }

  return []
}

function normalizeProductImage(product) {
  if (!product) return product
  if (!product.imageUrl && Array.isArray(product.images) && product.images.length > 0) {
    product.imageUrl = product.images[0]
  }
  return product
}

productsRoutes.get('/', async (req, res) => {
  try {
    const {
      q,
      category,
      minPrice,
      maxPrice,
      sortBy = 'newest',
      page = '1',
      limit = '12',
    } = req.query

    const filter = {}

    if (category) filter.category = String(category)

    if (q) {
      filter.$or = [
        { name: { $regex: String(q), $options: 'i' } },
        { description: { $regex: String(q), $options: 'i' } },
      ]
    }

    const minP = minPrice !== undefined ? Number(minPrice) : undefined
    const maxP = maxPrice !== undefined ? Number(maxPrice) : undefined
    if (minP !== undefined || maxP !== undefined) {
      filter.price = {}
      if (minP !== undefined) filter.price.$gte = minP
      if (maxP !== undefined) filter.price.$lte = maxP
    }

    const pageNum = Math.max(1, Number(page) || 1)
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 12))
    const skip = (pageNum - 1) * limitNum

    const sort =
      sortBy === 'price_asc'
        ? { price: 1 }
        : sortBy === 'price_desc'
          ? { price: -1 }
          : sortBy === 'newest'
            ? { createdAt: -1 }
            : { createdAt: -1 }

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ])

    res.json({
      items: items.map((product) => normalizeProductImage(product.toObject ? product.toObject() : product)),
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    })
  } catch (err) {
    res.status(500).json({ message: 'Failed to load products' })
  }
})

productsRoutes.get('/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category')
    res.json({ categories: categories.filter(Boolean).sort() })
  } catch {
    res.status(500).json({ message: 'Failed to load categories' })
  }
})

productsRoutes.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json(normalizeProductImage(product.toObject ? product.toObject() : product))
  } catch {
    res.status(400).json({ message: 'Invalid product id' })
  }
})

productsRoutes.post(
  '/',
  requireAuth,
  requireRole('admin'),
  multipleUpload,
  async (req, res) => {
    try {
      const { name, description, price, category, stock } = req.body || {}

      if (!name || price === undefined || stock === undefined || !category) {
        return res.status(400).json({ message: 'name, price, stock, and category are required' })
      }

      const uploadedImages = getUploadedImages(req)
      const fallbackUrl = req.body?.imageUrl ? String(req.body.imageUrl).trim() : ''
      if (!fallbackUrl && uploadedImages.length === 0) {
        return res.status(400).json({ message: 'At least one image is required' })
      }

      const created = await Product.create({
        name: String(name),
        description: description ? String(description) : '',
        price: Number(price),
        category: category ? String(category) : 'general',
        stock: Number(stock),
        imageUrl: uploadedImages[0] || fallbackUrl || '',
        images: uploadedImages.length > 0 ? uploadedImages : fallbackUrl ? [fallbackUrl] : [],
        createdBy: req.user._id,
      })

      await syncProductFile(await Product.find().lean())

      res.status(201).json(created)
    } catch (err) {
      console.error(err)
      res.status(500).json({ message: 'Failed to create product' })
    }
  },
)

productsRoutes.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  multipleUpload,
  async (req, res) => {
    try {
      const { name, description, price, category, stock } = req.body || {}
      const update = {}
      if (category !== undefined && String(category).trim() === '') {
        return res.status(400).json({ message: 'category is required' })
      }
      if (name !== undefined) update.name = String(name)
      if (description !== undefined) update.description = String(description)
      if (price !== undefined) update.price = Number(price)
      if (category !== undefined) update.category = String(category)
      if (stock !== undefined) update.stock = Number(stock)
      const uploadedImages = getUploadedImages(req)
      const fallbackUrl = req.body?.imageUrl ? String(req.body.imageUrl).trim() : ''
      if (uploadedImages.length > 0) {
        update.imageUrl = uploadedImages[0]
        update.images = uploadedImages
      } else if (fallbackUrl) {
        update.imageUrl = fallbackUrl
        update.images = [fallbackUrl]
      }

      const updated = await Product.findByIdAndUpdate(req.params.id, update, { new: true })
      if (!updated) return res.status(404).json({ message: 'Product not found' })

      await syncProductFile(await Product.find().lean())

      res.json(updated)
    } catch {
      res.status(400).json({ message: 'Failed to update product' })
    }
  },
)

productsRoutes.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id)
    if (!deleted) return res.status(404).json({ message: 'Product not found' })
    await syncProductFile(await Product.find().lean())
    res.status(204).send()
  } catch {
    res.status(400).json({ message: 'Failed to delete product' })
  }
})

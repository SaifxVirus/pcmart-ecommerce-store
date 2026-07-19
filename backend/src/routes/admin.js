// Simple: Admin-only routes for user management and maintenance tasks
import express from 'express'
import { requireAuth } from '../middlewares/auth.js'
import { User } from '../models/User.js'
import { Cart } from '../models/Cart.js'
import { Order } from '../models/Order.js'
import { replaceSecureAccounts } from '../utils/accountStore.js'
import { prisma } from '../prismaClient.js'
import { getRecentActivity } from '../utils/activityLogger.js'

export const adminRoutes = express.Router()

adminRoutes.get('/activity', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })
    const logs = await getRecentActivity({ limit: 25 })
    res.json(logs)
  } catch (err) {
    res.status(500).json({ message: 'Failed to load activity logs', error: err?.message || String(err) })
  }
})

// Purge all non-admin accounts and related data
adminRoutes.post('/purge-users', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })

    // Find admin ids to preserve
    const admins = await User.find({ role: 'admin' }).select('_id email role theme specialToken createdAt').lean()
    const adminIds = admins.map((a) => a._id)

    // Delete non-admin users
    await User.deleteMany({ role: { $ne: 'admin' } })

    // Remove carts and orders for non-admin users
    await Cart.deleteMany({ userId: { $nin: adminIds } })
    await Order.deleteMany({ userId: { $nin: adminIds } })

    // Replace secure_accounts.json with admins only
    const adminAccounts = admins.map((a) => ({
      userId: a._id.toString(),
      email: a.email,
      role: a.role,
      theme: a.theme || 'dark',
      specialToken: a.specialToken,
      createdAt: a.createdAt,
    }))
    await replaceSecureAccounts(adminAccounts)

    res.json({ message: 'Purged non-admin users', keptAdmins: adminAccounts.length })
  } catch (err) {
    res.status(500).json({ message: 'Failed to purge users', error: err?.message || String(err) })
  }
})

// Delete a single user by id (admin only). Prevent deleting admin accounts via this endpoint.
adminRoutes.delete('/users/:id', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })
    const id = req.params.id
    if (!id) return res.status(400).json({ message: 'user id is required' })

    const user = await User.findById(id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot delete admin accounts' })

    await User.deleteOne({ _id: id })
    await Cart.deleteMany({ userId: id })
    await Order.deleteMany({ userId: id })

    // Sync file from DB after deletion
    const users = await User.find().select('_id email role theme specialToken createdAt').lean()
    const adminAccounts = users.map((a) => ({
      userId: a._id.toString(),
      email: a.email,
      role: a.role,
      theme: a.theme || 'dark',
      specialToken: a.specialToken,
      createdAt: a.createdAt,
    }))
    await replaceSecureAccounts(adminAccounts)

    res.json({ message: 'User deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete user', error: err?.message || String(err) })
  }
})

// Change the role of another user (admin only)
adminRoutes.patch('/users/:id/role', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' })
    const id = req.params.id
    const { role } = req.body || {}
    if (!id) return res.status(400).json({ message: 'user id is required' })
    if (!role) return res.status(400).json({ message: 'role is required' })

    const normalizedRole = role === 'admin' ? 'admin' : 'customer'
    const user = await User.findById(id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot change your own role' })
    }

    user.role = normalizedRole
    await user.save()

    const users = await User.find().select('_id email role theme specialToken createdAt').lean()
    const adminAccounts = users.map((a) => ({
      userId: a._id.toString(),
      email: a.email,
      role: a.role,
      theme: a.theme || 'dark',
      specialToken: a.specialToken,
      createdAt: a.createdAt,
    }))
    await replaceSecureAccounts(adminAccounts)

    res.json({
      id: user._id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    })
  } catch (err) {
    res.status(500).json({ message: 'Failed to update user role', error: err?.message || String(err) })
  }
})

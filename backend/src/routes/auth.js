// Simple: Authentication routes: register, login, password reset, and secure accounts
import crypto from 'crypto'
import express from 'express'
import bcrypt from 'bcrypt'
import { User } from '../models/User.js'
import { Cart } from '../models/Cart.js'
import { Order } from '../models/Order.js'
import { signAccessToken } from '../utils/jwt.js'
import { requireAuth } from '../middlewares/auth.js'
import { addSecureAccount, getSecureAccounts, replaceSecureAccounts } from '../utils/accountStore.js'
import { sendWelcomeEmail } from '../utils/mailer.js'
import { logActivity } from '../utils/activityLogger.js'

export const authRoutes = express.Router()

// Return current logged-in user (useful for role-based UI)
authRoutes.get('/me', requireAuth, async (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    theme: req.user.theme || 'dark',
  })
})

authRoutes.put('/me', requireAuth, async (req, res) => {
  try {
    const { name, email, password, theme } = req.body || {}
    const user = await User.findById(req.user._id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (name) {
      user.name = String(name)
    }

    if (email && email !== user.email) {
      const existing = await User.findOne({ email })
      if (existing && String(existing._id) !== String(user._id)) {
        return res.status(409).json({ message: 'Email already in use' })
      }
      user.email = String(email).toLowerCase()
    }

    if (theme && ['dark', 'light'].includes(String(theme))) {
      user.theme = String(theme)
    }

    if (password) {
      if (String(password).length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters' })
      }
      user.passwordHash = await bcrypt.hash(String(password), 10)
    }

    await user.save()
    await addSecureAccount({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      theme: user.theme,
      specialToken: user.specialToken,
    })

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      theme: user.theme,
    })
  } catch (err) {
    res.status(500).json({ message: 'Failed to update profile', error: err?.message || String(err) })
  }
})

authRoutes.delete('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    await Cart.deleteMany({ userId: user._id })
    await Order.deleteMany({ userId: user._id })
    await User.deleteOne({ _id: user._id })

    const users = await User.find().select('_id email role theme specialToken createdAt').lean()
    const secureAccounts = users.map((u) => ({
      userId: u._id.toString(),
      email: u.email,
      role: u.role,
      theme: u.theme || 'dark',
      specialToken: u.specialToken,
      createdAt: u.createdAt,
    }))
    await replaceSecureAccounts(secureAccounts)

    res.json({ message: 'Account deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete account', error: err?.message || String(err) })
  }
})

authRoutes.post('/register', async (req, res) => {

  try {
    const { name, email, password, role } = req.body || {}
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, password are required' })
    }

    const normalizedRole = role === 'admin' ? 'admin' : 'customer'

    const existing = await User.findOne({ email })
    if (existing) return res.status(409).json({ message: 'Email already in use' })

    const passwordHash = await bcrypt.hash(password, 10)

    const specialToken = crypto.randomBytes(16).toString('hex')
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: normalizedRole,
      theme: 'dark',
      specialToken,
    })

    await addSecureAccount({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      theme: user.theme,
      specialToken: user.specialToken,
    })

    await sendWelcomeEmail(user.email, user.name).catch(() => {})
    await logActivity({
      userId: user._id.toString(),
      entity: 'user',
      action: 'registered',
      metadata: { role: user.role },
    }).catch(() => {})

    return res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      specialToken: user.specialToken,
    })
  } catch (err) {
    return res.status(500).json({
      message: 'Registration failed',
      error: err?.message || String(err),
    })
  }

})

authRoutes.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    if (!email || !password) return res.status(400).json({ message: 'email and password are required' })

    const user = await User.findOne({ email })
    if (!user) return res.status(401).json({ message: 'Invalid credentials' })

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' })

    const token = signAccessToken({ sub: user._id.toString(), role: user.role })
    return res.json({
      accessToken: token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, theme: user.theme || 'dark' },
    })
  } catch (err) {
    return res.status(500).json({ message: 'Login failed' })
  }
})

authRoutes.get('/secure-accounts', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' })
    }

    function maskVal(s) {
      if (!s) return ''
      if (s.length <= 6) return s
      return `${s.slice(0, 3)}...${s.slice(-3)}`
    }

    const users = await User.find().select('_id email role theme specialToken createdAt').lean()
    const accounts = users.map((u) => ({
      userId: u._id.toString(),
      email: u.email,
      role: u.role,
      theme: u.theme || 'dark',
      specialToken: maskVal(u.specialToken),
      createdAt: u.createdAt,
    }))

    // Keep the secure_accounts file in sync with current DB state.
    await replaceSecureAccounts(users.map((u) => ({
      userId: u._id.toString(),
      email: u.email,
      role: u.role,
      theme: u.theme || 'dark',
      specialToken: u.specialToken,
      createdAt: u.createdAt,
    })))

    res.json(accounts)
  } catch (err) {
    res.status(500).json({ message: 'Failed to load secure accounts' })
  }
})

// Request password reset (generates a token). In production you'd email this token.
authRoutes.post('/forgot', async (req, res) => {
  try {
    const { email } = req.body || {}
    if (!email) return res.status(400).json({ message: 'email is required' })

    const user = await User.findOne({ email })
    if (!user) {
      // Do not reveal whether the email exists
      return res.json({ message: 'If that email exists, a reset token was generated' })
    }

    const token = crypto.randomBytes(20).toString('hex')
    user.resetToken = token
    user.resetExpires = Date.now() + 1000 * 60 * 60 // 1 hour
    await user.save()

    // For development we return the token so it can be used immediately.
    return res.json({ message: 'Reset token generated', resetToken: token })
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate reset token' })
  }
})

// Perform password reset using token
authRoutes.post('/reset', async (req, res) => {
  try {
    const { token, password } = req.body || {}
    if (!token || !password) return res.status(400).json({ message: 'token and new password are required' })

    const user = await User.findOne({ resetToken: token, resetExpires: { $gt: Date.now() } })
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' })

    const passwordHash = await bcrypt.hash(password, 10)
    user.passwordHash = passwordHash
    user.resetToken = undefined
    user.resetExpires = undefined
    await user.save()

    return res.json({ message: 'Password has been reset' })
  } catch (err) {
    return res.status(500).json({ message: 'Failed to reset password' })
  }
})

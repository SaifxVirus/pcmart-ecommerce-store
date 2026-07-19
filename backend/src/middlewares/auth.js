// Simple: Authentication middleware (JWT verification + role helper)
import { verifyAccessToken } from '../utils/jwt.js'
import { User } from '../models/User.js'

export const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ message: 'Missing token' })

    const decoded = verifyAccessToken(token)
    const user = await User.findById(decoded.sub).select('_id name email role theme')
    if (!user) return res.status(401).json({ message: 'Invalid token user' })

    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
}

export const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' })
    if (req.user.role !== role) return res.status(403).json({ message: 'Forbidden' })
    next()
  }
}

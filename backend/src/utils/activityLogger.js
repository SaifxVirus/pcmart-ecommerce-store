import { prisma } from '../prismaClient.js'
import { ActivityLog } from '../models/ActivityLog.js'

// In-memory fallback for activity logs when Prisma/Postgres isn't available (tests/dev)
const activityBuffer = []

function normalizeMetadata(metadata) {
  if (metadata === undefined || metadata === null) return undefined
  if (typeof metadata === 'string') return metadata
  return metadata
}

function normalizeEntry(entry) {
  if (!entry) return null
  return {
    id: entry.id || entry._id?.toString() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    userId: entry.userId ? String(entry.userId) : null,
    entity: entry.entity,
    action: entry.action,
    metadata: entry.metadata,
    createdAt: entry.createdAt || entry.createdAt || new Date(),
  }
}

export async function logActivity({ userId, entity, action, metadata }) {
  const entry = {
    userId: userId ? String(userId) : null,
    entity,
    action,
    metadata: normalizeMetadata(metadata),
  }

  try {
    await ActivityLog.create(entry)
    return
  } catch (mongoErr) {
    try {
      await prisma.activityLog.create({
        data: {
          userId: entry.userId,
          entity: entry.entity,
          action: entry.action,
          metadata: entry.metadata,
        },
      })
      return
    } catch (prismaErr) {
      activityBuffer.unshift({ ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, createdAt: new Date() })
      if (activityBuffer.length > 200) activityBuffer.length = 200
      return
    }
  }
}

export async function getRecentActivity({ limit = 25 } = {}) {
  try {
    const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(limit).lean()
    if (logs && logs.length) {
      return logs.map(normalizeEntry).filter(Boolean)
    }
  } catch (err) {
    // ignore and fall back
  }

  try {
    const logs = await prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit })
    return logs
  } catch (err) {
    return activityBuffer.slice(0, limit)
  }
}

export async function getActivityStats() {
  try {
    const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(100).lean()
    if (logs && logs.length) {
      return logs.map(normalizeEntry).filter(Boolean)
    }
  } catch (err) {
    // ignore and fall back
  }

  try {
    const logs = await prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    return logs
  } catch (err) {
    return activityBuffer.slice(0, 100)
  }
}

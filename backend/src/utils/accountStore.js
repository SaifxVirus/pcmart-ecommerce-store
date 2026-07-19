// Simple: manages secure_accounts.json backup and utilities
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { User } from '../models/User.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const defaultAccountFile = path.resolve(__dirname, '../../secure_accounts.json')
const testAccountFile = path.resolve(os.tmpdir(), 'secure_accounts.test.json')

function getAccountFile() {
  if (process.env.SECURE_ACCOUNTS_FILE) return process.env.SECURE_ACCOUNTS_FILE
  if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) return testAccountFile
  return defaultAccountFile
}

async function ensureAccountFile() {
  const accountFile = getAccountFile()
  try {
    await fs.access(accountFile)
  } catch {
    await fs.writeFile(accountFile, '[]', 'utf8')
  }
  return accountFile
}

export async function addSecureAccount(account) {
  const accountFile = await ensureAccountFile()
  try {
    const users = await User.find().select('_id email role theme specialToken createdAt').lean()
    const accounts = (users || []).map((u) => ({
      userId: String(u._id),
      email: u.email,
      role: u.role,
      theme: u.theme || 'dark',
      specialToken: u.specialToken,
      createdAt: u.createdAt,
    }))
    await replaceSecureAccounts(accounts)
  } catch (err) {
    const entry = { ...account, theme: account.theme || 'dark', createdAt: new Date().toISOString() }
    try {
      const existing = await getSecureAccounts()
      const map = new Map(existing.map((a) => [String(a.userId || ''), a]))
      map.set(String(entry.userId || ''), entry)
      await replaceSecureAccounts(Array.from(map.values()))
    } catch (e) {
      await fs.writeFile(accountFile, JSON.stringify([entry], null, 2), 'utf8')
    }
  }
}

export async function getSecureAccounts() {
  const accountFile = await ensureAccountFile()
  const content = await fs.readFile(accountFile, 'utf8')
  return Array.isArray(JSON.parse(content)) ? JSON.parse(content) : []
}

export async function replaceSecureAccounts(accounts) {
  const accountFile = await ensureAccountFile()
  await fs.writeFile(accountFile, JSON.stringify(accounts || [], null, 2), 'utf8')
}

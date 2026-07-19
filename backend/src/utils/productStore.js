import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const productFile = path.resolve(__dirname, '../../products.json')

async function ensureProductFile() {
  try {
    await fs.access(productFile)
  } catch {
    await fs.writeFile(productFile, '[]', 'utf8')
  }
}

export async function getProductFile() {
  await ensureProductFile()
  const content = await fs.readFile(productFile, 'utf8')
  return Array.isArray(JSON.parse(content)) ? JSON.parse(content) : []
}

export async function replaceProductFile(products) {
  await ensureProductFile()
  await fs.writeFile(productFile, JSON.stringify(products || [], null, 2), 'utf8')
}

export async function syncProductFile(products) {
  return replaceProductFile(products)
}

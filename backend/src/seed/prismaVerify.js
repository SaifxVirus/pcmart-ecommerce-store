import { prisma } from '../prismaClient.js'

async function verify() {
  try {
    await prisma.$connect()
    const count = await prisma.product.count()
    console.log('products count:', count)
    const names = await prisma.product.findMany({ select: { name: true }, orderBy: { createdAt: 'desc' }, take: 5 })
    console.log('recent product names:', names.map((n) => n.name))
    await prisma.$disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Prisma verify failed:', err)
    try { await prisma.$disconnect() } catch (e) {}
    process.exit(1)
  }
}

verify()

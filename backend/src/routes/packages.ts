import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function packagesRoutes(app: FastifyInstance) {
  // GET /packages - list active packages
  app.get('/packages', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const packages = await prisma.package.findMany({
        where: { companyId: user.companyId, isActive: true },
        orderBy: { name: 'asc' },
        include: {
          items: {
            include: { procedure: { select: { id: true, name: true, price: true, durationMinutes: true } } },
          },
        },
      })
      return reply.send(packages)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /packages - create with items
  app.post('/packages', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const items: Array<{ procedureId: string; quantity: number }> = body.items || []

      const result = await prisma.$transaction(async (tx) => {
        const pkg = await tx.package.create({
          data: {
            companyId: user.companyId,
            name: body.name,
            description: body.description || null,
            totalPrice: body.totalPrice,
          },
        })
        for (const item of items) {
          await tx.packageItem.create({
            data: {
              packageId: pkg.id,
              procedureId: item.procedureId,
              quantity: item.quantity || 1,
            },
          })
        }
        return tx.package.findUnique({
          where: { id: pkg.id },
          include: {
            items: {
              include: { procedure: { select: { id: true, name: true, price: true, durationMinutes: true } } },
            },
          },
        })
      })

      return reply.status(201).send(result)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /packages/:id
  app.get('/packages/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const pkg = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          items: {
            include: { procedure: { select: { id: true, name: true, price: true, durationMinutes: true } } },
          },
        },
      })
      if (!pkg) return reply.status(404).send({ error: 'Package not found' })
      return reply.send(pkg)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /packages/:id - update and replace items
  app.put('/packages/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Package not found' })
      const body = request.body as any
      const items: Array<{ procedureId: string; quantity: number }> | undefined = body.items

      const result = await prisma.$transaction(async (tx) => {
        await tx.package.update({
          where: { id: existing.id },
          data: {
            name: body.name ?? existing.name,
            description: body.description !== undefined ? body.description : existing.description,
            totalPrice: body.totalPrice ?? existing.totalPrice,
            isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
          },
        })
        if (items) {
          await tx.packageItem.deleteMany({ where: { packageId: existing.id } })
          for (const item of items) {
            await tx.packageItem.create({
              data: {
                packageId: existing.id,
                procedureId: item.procedureId,
                quantity: item.quantity || 1,
              },
            })
          }
        }
        return tx.package.findUnique({
          where: { id: existing.id },
          include: {
            items: {
              include: { procedure: { select: { id: true, name: true, price: true, durationMinutes: true } } },
            },
          },
        })
      })

      return reply.send(result)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /packages/:id - soft delete
  app.delete('/packages/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Package not found' })
      await prisma.package.update({
        where: { id: existing.id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

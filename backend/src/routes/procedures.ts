import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function proceduresRoutes(app: FastifyInstance) {
  // GET /procedures - list active procedures
  app.get('/procedures', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId, isActive: true }
      if (query.category) where.category = query.category
      const procedures = await prisma.procedure.findMany({
        where,
        orderBy: { name: 'asc' },
      })
      return reply.send(procedures)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /procedures - create
  app.post('/procedures', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const procedure = await prisma.procedure.create({
        data: {
          companyId: user.companyId,
          name: body.name,
          description: body.description || null,
          durationMinutes: body.durationMinutes || 60,
          price: body.price,
          category: body.category || null,
        },
      })
      return reply.status(201).send(procedure)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /procedures/:id
  app.get('/procedures/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const procedure = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!procedure) return reply.status(404).send({ error: 'Procedure not found' })
      return reply.send(procedure)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /procedures/:id
  app.put('/procedures/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Procedure not found' })
      const body = request.body as any
      const procedure = await prisma.procedure.update({
        where: { id: existing.id },
        data: {
          name: body.name ?? existing.name,
          description: body.description !== undefined ? body.description : existing.description,
          durationMinutes: body.durationMinutes ?? existing.durationMinutes,
          price: body.price ?? existing.price,
          category: body.category !== undefined ? body.category : existing.category,
          isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
        },
      })
      return reply.send(procedure)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /procedures/:id - soft delete
  app.delete('/procedures/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Procedure not found' })

      // Check if used in active packages
      const activePackages = await prisma.packageItem.findMany({
        where: { procedureId: existing.id, package: { isActive: true } },
        include: { package: { select: { name: true } } },
      })
      if (activePackages.length > 0) {
        const packageNames = activePackages.map(pi => pi.package.name)
        return reply.status(409).send({
          error: 'Procedimento utilizado em pacotes ativos.',
          packages: packageNames,
        })
      }

      await prisma.procedure.update({
        where: { id: existing.id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

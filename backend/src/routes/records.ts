import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function recordsRoutes(app: FastifyInstance) {
  // GET /records
  app.get('/records', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId }
      if (query.patientId) where.patientId = query.patientId
      if (query.professionalId) where.professionalId = query.professionalId

      const records = await prisma.medicalRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
        },
      })
      return reply.send(records)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /records
  app.post('/records', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const record = await prisma.medicalRecord.create({
        data: {
          companyId: user.companyId,
          patientId: body.patientId,
          professionalId: body.professionalId,
          appointmentId: body.appointmentId || null,
          title: body.title || null,
          content: body.content,
          attachments: body.attachments || null,
        },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
        },
      })
      return reply.status(201).send(record)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /records/:id
  app.get('/records/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const record = await prisma.medicalRecord.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
          appointment: { select: { id: true, scheduledAt: true } },
        },
      })
      if (!record) return reply.status(404).send({ error: 'Record not found' })
      return reply.send(record)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /records/:id
  app.put('/records/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.medicalRecord.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Record not found' })
      const body = request.body as any
      const record = await prisma.medicalRecord.update({
        where: { id: existing.id },
        data: {
          title: body.title !== undefined ? body.title : existing.title,
          content: body.content ?? existing.content,
          attachments: body.attachments !== undefined ? body.attachments : existing.attachments,
        },
      })
      return reply.send(record)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /records/:id - hard delete
  app.delete('/records/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.medicalRecord.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Record not found' })
      await prisma.medicalRecord.delete({ where: { id: existing.id } })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

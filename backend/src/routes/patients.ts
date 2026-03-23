import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function patientsRoutes(app: FastifyInstance) {
  // GET /patients - list active patients, search by name or CPF
  app.get('/patients', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId, isActive: true }
      if (query.q) {
        where.OR = [
          { name: { contains: query.q, mode: 'insensitive' } },
          { cpf: { contains: query.q, mode: 'insensitive' } },
        ]
      }
      const patients = await prisma.patient.findMany({
        where,
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { contracts: true, appointments: true, records: true } },
        },
      })
      return reply.send(patients)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /patients - create
  app.post('/patients', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const patient = await prisma.patient.create({
        data: {
          companyId: user.companyId,
          name: body.name,
          cpf: body.cpf || null,
          birthDate: body.birthDate ? new Date(body.birthDate) : null,
          gender: body.gender || null,
          phone: body.phone || null,
          email: body.email || null,
          address: body.address || null,
          notes: body.notes || null,
        },
      })
      return reply.status(201).send(patient)
    } catch (err: any) {
      if (err?.code === 'P2002') {
        return reply.status(409).send({ error: 'CPF j\u00e1 cadastrado para esta empresa.' })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /patients/:id
  app.get('/patients/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const patient = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          _count: { select: { contracts: true, appointments: true, records: true } },
        },
      })
      if (!patient) return reply.status(404).send({ error: 'Patient not found' })
      return reply.send(patient)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /patients/:id
  app.put('/patients/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Patient not found' })
      const body = request.body as any
      const patient = await prisma.patient.update({
        where: { id: existing.id },
        data: {
          name: body.name ?? existing.name,
          cpf: body.cpf !== undefined ? body.cpf : existing.cpf,
          birthDate: body.birthDate !== undefined ? (body.birthDate ? new Date(body.birthDate) : null) : existing.birthDate,
          gender: body.gender !== undefined ? body.gender : existing.gender,
          phone: body.phone !== undefined ? body.phone : existing.phone,
          email: body.email !== undefined ? body.email : existing.email,
          address: body.address !== undefined ? body.address : existing.address,
          notes: body.notes !== undefined ? body.notes : existing.notes,
        },
      })
      return reply.send(patient)
    } catch (err: any) {
      if (err?.code === 'P2002') {
        return reply.status(409).send({ error: 'CPF j\u00e1 cadastrado para esta empresa.' })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /patients/:id - soft delete
  app.delete('/patients/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Patient not found' })
      await prisma.patient.update({
        where: { id: existing.id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /patients/:id/contracts
  app.get('/patients/:id/contracts', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const patient = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!patient) return reply.status(404).send({ error: 'Patient not found' })
      const contracts = await prisma.contract.findMany({
        where: { patientId: patient.id, companyId: user.companyId },
        orderBy: { createdAt: 'desc' },
        include: {
          package: { select: { id: true, name: true } },
          _count: { select: { sessions: true, payments: true } },
        },
      })
      return reply.send(contracts)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /patients/:id/appointments
  app.get('/patients/:id/appointments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const patient = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!patient) return reply.status(404).send({ error: 'Patient not found' })
      const appointments = await prisma.appointment.findMany({
        where: { patientId: patient.id, companyId: user.companyId },
        orderBy: { scheduledAt: 'desc' },
        include: {
          professional: { select: { id: true, name: true } },
          procedure: { select: { id: true, name: true } },
        },
      })
      return reply.send(appointments)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /patients/:id/records
  app.get('/patients/:id/records', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const patient = await prisma.patient.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!patient) return reply.status(404).send({ error: 'Patient not found' })
      const records = await prisma.medicalRecord.findMany({
        where: { patientId: patient.id, companyId: user.companyId },
        orderBy: { createdAt: 'desc' },
        include: {
          professional: { select: { id: true, name: true } },
        },
      })
      return reply.send(records)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

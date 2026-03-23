import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

const VALID_TRANSITIONS: Record<string, string[]> = {
  scheduled: ['confirmed', 'cancelled', 'no_show'],
  confirmed: ['in_progress', 'cancelled', 'no_show'],
  in_progress: ['completed'],
}

export default async function appointmentsRoutes(app: FastifyInstance) {
  // GET /appointments
  app.get('/appointments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId }
      if (query.professionalId) where.professionalId = query.professionalId
      if (query.patientId) where.patientId = query.patientId
      if (query.status) where.status = query.status
      if (query.start || query.end) {
        where.scheduledAt = {}
        if (query.start) where.scheduledAt.gte = new Date(query.start)
        if (query.end) where.scheduledAt.lte = new Date(query.end)
      }

      const appointments = await prisma.appointment.findMany({
        where,
        orderBy: { scheduledAt: 'asc' },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
          procedure: { select: { id: true, name: true } },
          contractSession: { select: { id: true, sessionNumber: true, contractId: true } },
        },
      })
      return reply.send(appointments)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /appointments
  app.post('/appointments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const scheduledAt = new Date(body.scheduledAt)
      const durationMinutes = body.durationMinutes || 60
      const endTime = new Date(scheduledAt.getTime() + durationMinutes * 60000)

      // Validate professional can do this procedure
      if (body.procedureId) {
        const canDo = await prisma.professionalProcedure.findFirst({
          where: { professionalId: body.professionalId, procedureId: body.procedureId },
        })
        if (!canDo) {
          return reply.status(422).send({ error: 'Este profissional não realiza o procedimento selecionado' })
        }
      }

      // Schedule validation
      const scheduledDate = new Date(body.scheduledAt)
      const timeStr = `${String(scheduledDate.getUTCHours()).padStart(2, '0')}:${String(scheduledDate.getUTCMinutes()).padStart(2, '0')}`
      const dayOfWeek = scheduledDate.getUTCDay()

      const professionalSchedule = await (prisma as any).professionalSchedule.findFirst({
        where: { professionalId: body.professionalId, dayOfWeek, isActive: true },
        include: { breaks: true },
      })

      if (!professionalSchedule) {
        return reply.status(422).send({ error: 'Profissional não atende neste dia da semana' })
      }

      const apptMinutes = timeToMinutes(timeStr)
      const apptEndMinutes = apptMinutes + durationMinutes
      const schedStart = timeToMinutes(professionalSchedule.startTime)
      const schedEnd = timeToMinutes(professionalSchedule.endTime)

      if (apptMinutes < schedStart || apptEndMinutes > schedEnd) {
        return reply.status(422).send({
          error: `Horário fora do expediente do profissional (atende das ${professionalSchedule.startTime} às ${professionalSchedule.endTime})`,
        })
      }

      const inBreak = professionalSchedule.breaks.some((b: any) => {
        const bStart = timeToMinutes(b.startTime)
        const bEnd = timeToMinutes(b.endTime)
        return apptMinutes < bEnd && apptEndMinutes > bStart
      })
      if (inBreak) {
        return reply.status(422).send({ error: 'Horário corresponde ao intervalo do profissional' })
      }

      // Conflict check for same professional
      const overlapping = await prisma.appointment.findFirst({
        where: {
          companyId: user.companyId,
          professionalId: body.professionalId,
          status: { notIn: ['cancelled', 'no_show'] },
          AND: [
            { scheduledAt: { lt: endTime } },
            {
              scheduledAt: {
                gte: new Date(scheduledAt.getTime() - durationMinutes * 60000),
              },
            },
          ],
        },
      })

      // More precise overlap check
      if (overlapping) {
        const existingEnd = new Date(overlapping.scheduledAt.getTime() + overlapping.durationMinutes * 60000)
        if (scheduledAt < existingEnd && endTime > overlapping.scheduledAt) {
          return reply.status(409).send({ error: 'Profissional j\u00e1 tem atendimento neste hor\u00e1rio' })
        }
      }

      const result = await prisma.$transaction(async (tx) => {
        const appointment = await tx.appointment.create({
          data: {
            companyId: user.companyId,
            patientId: body.patientId,
            professionalId: body.professionalId,
            procedureId: body.procedureId || null,
            scheduledAt,
            durationMinutes,
            notes: body.notes || null,
            status: 'scheduled',
          },
        })

        // Link to contract session if provided
        if (body.contractSessionId) {
          const session = await tx.contractSession.findFirst({
            where: {
              id: body.contractSessionId,
              contract: { companyId: user.companyId },
              status: 'pending',
            },
          })
          if (session) {
            await tx.contractSession.update({
              where: { id: session.id },
              data: { status: 'scheduled', appointmentId: appointment.id },
            })
          }
        }

        return tx.appointment.findUnique({
          where: { id: appointment.id },
          include: {
            patient: { select: { id: true, name: true } },
            professional: { select: { id: true, name: true } },
            procedure: { select: { id: true, name: true } },
            contractSession: { select: { id: true, sessionNumber: true, contractId: true } },
          },
        })
      })

      return reply.status(201).send(result)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /appointments/:id
  app.get('/appointments/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const appointment = await prisma.appointment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          patient: { select: { id: true, name: true, phone: true, email: true } },
          professional: { select: { id: true, name: true, specialty: true } },
          procedure: { select: { id: true, name: true, durationMinutes: true } },
          contractSession: {
            select: { id: true, sessionNumber: true, contractId: true, contractItem: { include: { procedure: { select: { name: true } } } } },
          },
          record: true,
        },
      })
      if (!appointment) return reply.status(404).send({ error: 'Appointment not found' })
      return reply.send(appointment)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /appointments/:id - update
  app.put('/appointments/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.appointment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Appointment not found' })
      const body = request.body as any

      const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : existing.scheduledAt
      const durationMinutes = body.durationMinutes || existing.durationMinutes
      const professionalId = body.professionalId || existing.professionalId
      const endTime = new Date(scheduledAt.getTime() + durationMinutes * 60000)

      // Re-check conflict if time or professional changed
      if (body.scheduledAt || body.professionalId) {
        const overlapping = await prisma.appointment.findFirst({
          where: {
            companyId: user.companyId,
            professionalId,
            id: { not: existing.id },
            status: { notIn: ['cancelled', 'no_show'] },
            AND: [
              { scheduledAt: { lt: endTime } },
              {
                scheduledAt: {
                  gte: new Date(scheduledAt.getTime() - 1440 * 60000),
                },
              },
            ],
          },
        })
        if (overlapping) {
          const existingEnd = new Date(overlapping.scheduledAt.getTime() + overlapping.durationMinutes * 60000)
          if (scheduledAt < existingEnd && endTime > overlapping.scheduledAt) {
            return reply.status(409).send({ error: 'Profissional j\u00e1 tem atendimento neste hor\u00e1rio' })
          }
        }
      }

      const appointment = await prisma.appointment.update({
        where: { id: existing.id },
        data: {
          scheduledAt,
          durationMinutes,
          professionalId,
          notes: body.notes !== undefined ? body.notes : existing.notes,
          procedureId: body.procedureId !== undefined ? body.procedureId : existing.procedureId,
        },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
          procedure: { select: { id: true, name: true } },
        },
      })
      return reply.send(appointment)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /appointments/:id/status
  app.patch('/appointments/:id/status', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.appointment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: { contractSession: true },
      })
      if (!existing) return reply.status(404).send({ error: 'Appointment not found' })
      const body = request.body as any
      const newStatus = body.status

      // Validate transition
      const allowed = VALID_TRANSITIONS[existing.status]
      if (!allowed || !allowed.includes(newStatus)) {
        return reply.status(400).send({
          error: `Transi\u00e7\u00e3o inv\u00e1lida: ${existing.status} \u2192 ${newStatus}`,
        })
      }

      await prisma.$transaction(async (tx) => {
        const updateData: any = { status: newStatus }
        if (body.cancellationReason) updateData.cancellationReason = body.cancellationReason

        await tx.appointment.update({
          where: { id: existing.id },
          data: updateData,
        })

        if (newStatus === 'completed' && existing.contractSession) {
          // Mark session as completed
          await tx.contractSession.update({
            where: { id: existing.contractSession.id },
            data: { status: 'completed' },
          })

          // Check if all sessions are completed
          const totalSessions = await tx.contractSession.count({
            where: { contractId: existing.contractSession.contractId },
          })
          const completedSessions = await tx.contractSession.count({
            where: { contractId: existing.contractSession.contractId, status: 'completed' },
          })
          if (completedSessions >= totalSessions) {
            await tx.contract.update({
              where: { id: existing.contractSession.contractId },
              data: { status: 'completed' },
            })
          }
        }

        if ((newStatus === 'cancelled' || newStatus === 'no_show') && existing.contractSession) {
          // Reset session to pending
          await tx.contractSession.update({
            where: { id: existing.contractSession.id },
            data: { status: 'pending', appointmentId: null },
          })
        }
      })

      const updated = await prisma.appointment.findFirst({
        where: { id: existing.id },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
          contractSession: true,
        },
      })
      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /appointments/:id - cancel
  app.delete('/appointments/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.appointment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: { contractSession: true },
      })
      if (!existing) return reply.status(404).send({ error: 'Appointment not found' })

      await prisma.$transaction(async (tx) => {
        await tx.appointment.update({
          where: { id: existing.id },
          data: { status: 'cancelled' },
        })
        if (existing.contractSession) {
          await tx.contractSession.update({
            where: { id: existing.contractSession.id },
            data: { status: 'pending', appointmentId: null },
          })
        }
      })

      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function professionalsRoutes(app: FastifyInstance) {
  // GET /professionals - list active professionals
  app.get('/professionals', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professionals = await prisma.professional.findMany({
        where: { companyId: user.companyId, isActive: true },
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { appointments: true } },
          procedures: { include: { procedure: { select: { id: true, name: true } } } },
        },
      })
      return reply.send(professionals)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /professionals - create
  app.post('/professionals', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const professional = await prisma.professional.create({
        data: {
          companyId: user.companyId,
          name: body.name,
          email: body.email || null,
          phone: body.phone || null,
          specialty: body.specialty,
          licenseCode: body.licenseCode || null,
          bio: body.bio || null,
          avatarUrl: body.avatarUrl || null,
        },
      })
      return reply.status(201).send(professional)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /professionals/:id
  app.get('/professionals/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: { _count: { select: { appointments: true } } },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })
      return reply.send(professional)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /professionals/:id - update
  app.put('/professionals/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Professional not found' })
      const body = request.body as any
      const professional = await prisma.professional.update({
        where: { id: (request.params as any).id },
        data: {
          name: body.name ?? existing.name,
          email: body.email !== undefined ? body.email : existing.email,
          phone: body.phone !== undefined ? body.phone : existing.phone,
          specialty: body.specialty ?? existing.specialty,
          licenseCode: body.licenseCode !== undefined ? body.licenseCode : existing.licenseCode,
          bio: body.bio !== undefined ? body.bio : existing.bio,
          avatarUrl: body.avatarUrl !== undefined ? body.avatarUrl : existing.avatarUrl,
          isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
        },
      })
      return reply.send(professional)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /professionals/:id - soft delete
  app.delete('/professionals/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Professional not found' })

      // Check for future appointments
      const futureAppointments = await prisma.appointment.count({
        where: {
          professionalId: existing.id,
          scheduledAt: { gte: new Date() },
          status: { notIn: ['cancelled', 'no_show'] },
        },
      })
      if (futureAppointments > 0) {
        return reply.status(409).send({
          error: 'Profissional possui agendamentos futuros. Cancele-os antes de desativar.',
          futureAppointments,
        })
      }

      await prisma.professional.update({
        where: { id: existing.id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /professionals/:id/procedures — list procedures this professional performs
  app.get('/professionals/:id/procedures', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })

      const links = await prisma.professionalProcedure.findMany({
        where: { professionalId: professional.id },
        include: { procedure: true },
      })
      return reply.send(links.map(l => l.procedure))
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /professionals/:id/procedures — replace entire procedure list
  app.put('/professionals/:id/procedures', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })

      const body = request.body as any
      const procedureIds: string[] = body.procedureIds || []

      await prisma.$transaction(async (tx) => {
        await tx.professionalProcedure.deleteMany({ where: { professionalId: professional.id } })
        for (const procId of procedureIds) {
          await tx.professionalProcedure.create({
            data: { professionalId: professional.id, procedureId: procId },
          })
        }
      })

      const updated = await prisma.professionalProcedure.findMany({
        where: { professionalId: professional.id },
        include: { procedure: { select: { id: true, name: true } } },
      })
      return reply.send(updated.map(l => l.procedure))
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /professionals/:id/schedule — get the weekly schedule for a professional
  app.get('/professionals/:id/schedule', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })

      const schedules = await (prisma as any).professionalSchedule.findMany({
        where: { professionalId: professional.id },
        include: { breaks: true },
        orderBy: { dayOfWeek: 'asc' },
      })
      return reply.send(schedules)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /professionals/:id/schedule — replace the entire weekly schedule
  app.put('/professionals/:id/schedule', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })

      const body = request.body as any
      const scheduleInput: Array<{
        dayOfWeek: number
        startTime: string
        endTime: string
        isActive: boolean
        breaks: Array<{ startTime: string; endTime: string; label?: string }>
      }> = body.schedule || []

      const result = await prisma.$transaction(async (tx: any) => {
        // Delete all existing schedule rows for this professional
        await tx.professionalSchedule.deleteMany({
          where: { professionalId: professional.id },
        })

        // Create new schedule rows with breaks
        for (const day of scheduleInput) {
          await tx.professionalSchedule.create({
            data: {
              professionalId: professional.id,
              companyId: user.companyId,
              dayOfWeek: day.dayOfWeek,
              startTime: day.startTime,
              endTime: day.endTime,
              isActive: day.isActive,
              breaks: {
                create: (day.breaks || []).map((b: any) => ({
                  startTime: b.startTime,
                  endTime: b.endTime,
                  label: b.label || 'Almoço',
                })),
              },
            },
          })
        }

        return tx.professionalSchedule.findMany({
          where: { professionalId: professional.id },
          include: { breaks: true },
          orderBy: { dayOfWeek: 'asc' },
        })
      })

      return reply.send(result)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /professionals/:id/availability — get available time slots for a specific date
  app.get('/professionals/:id/availability', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any

      const professional = await prisma.professional.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!professional) return reply.status(404).send({ error: 'Professional not found' })

      const dateStr: string = query.date
      if (!dateStr) return reply.status(400).send({ error: 'date param required' })

      const date = new Date(dateStr + 'T00:00:00.000Z')
      const dayOfWeek = date.getUTCDay()

      // Find schedule for this day
      const schedule = await (prisma as any).professionalSchedule.findFirst({
        where: { professionalId: professional.id, dayOfWeek, isActive: true },
        include: { breaks: true },
      })

      if (!schedule) {
        return reply.send({
          available: false,
          reason: 'Profissional não atende neste dia',
          slots: [],
          date: dateStr,
          dayOfWeek,
          duration: Number(query.duration) || 60,
        })
      }

      // Get duration
      let duration = Number(query.duration) || 60
      if (query.procedureId) {
        const proc = await prisma.procedure.findFirst({
          where: { id: query.procedureId, companyId: user.companyId },
        })
        if (proc) duration = proc.durationMinutes
      }

      // Generate all possible slots
      const allSlots = generateSlots(schedule.startTime, schedule.endTime, duration, schedule.breaks)

      // Get existing appointments for this professional on this date
      const dayStart = new Date(dateStr + 'T00:00:00.000Z')
      const dayEnd = new Date(dateStr + 'T00:00:00.000Z')
      dayEnd.setUTCDate(dayEnd.getUTCDate() + 1)

      const existingAppointments = await prisma.appointment.findMany({
        where: {
          professionalId: professional.id,
          scheduledAt: { gte: dayStart, lt: dayEnd },
          status: { notIn: ['cancelled', 'no_show'] },
        },
      })

      // Filter out conflicting slots
      const availableSlots = allSlots.filter(slot => {
        const slotMinutes = timeToMinutes(slot)
        const slotEnd = slotMinutes + duration
        return !existingAppointments.some(appt => {
          const apptDate = new Date(appt.scheduledAt)
          const apptMinutes = apptDate.getUTCHours() * 60 + apptDate.getUTCMinutes()
          const apptEnd = apptMinutes + appt.durationMinutes
          return slotMinutes < apptEnd && slotEnd > apptMinutes
        })
      })

      return reply.send({
        available: true,
        date: dateStr,
        dayOfWeek,
        schedule: { startTime: schedule.startTime, endTime: schedule.endTime },
        duration,
        slots: availableSlots,
        breaks: schedule.breaks,
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function generateSlots(
  startTime: string,
  endTime: string,
  durationMinutes: number,
  breaks: Array<{ startTime: string; endTime: string }>
): string[] {
  const start = timeToMinutes(startTime)
  const end = timeToMinutes(endTime)
  const slots: string[] = []

  for (let t = start; t + durationMinutes <= end; t += 30) {
    const slotEnd = t + durationMinutes
    const inBreak = breaks.some(b => {
      const bStart = timeToMinutes(b.startTime)
      const bEnd = timeToMinutes(b.endTime)
      return t < bEnd && slotEnd > bStart
    })
    if (!inBreak) slots.push(minutesToTime(t))
  }

  return slots
}

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function requirementsRoutes(app: FastifyInstance) {
  // ---- Document Requirements ----

  // GET /procedures/:id/requirements
  app.get('/procedures/:id/requirements', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const procedure = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!procedure) return reply.status(404).send({ error: 'Procedure not found' })

      const requirements = await prisma.documentRequirement.findMany({
        where: { procedureId: procedure.id, companyId: user.companyId },
        orderBy: { order: 'asc' },
        include: { template: { select: { id: true, name: true, description: true } } },
      })
      return reply.send(requirements)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /procedures/:id/requirements
  app.post('/procedures/:id/requirements', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const procedure = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!procedure) return reply.status(404).send({ error: 'Procedure not found' })

      const body = request.body as any
      const requirement = await prisma.documentRequirement.create({
        data: {
          companyId: user.companyId,
          procedureId: procedure.id,
          templateId: body.templateId,
          documentType: body.documentType || 'contract',
          label: body.label || null,
          triggerOn: body.triggerOn || 'contract_created',
          order: body.order ?? 0,
          isRequired: body.isRequired !== undefined ? body.isRequired : true,
        },
        include: { template: { select: { id: true, name: true, description: true } } },
      })
      return reply.status(201).send(requirement)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /packages/:id/requirements
  app.get('/packages/:id/requirements', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const pkg = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!pkg) return reply.status(404).send({ error: 'Package not found' })

      const requirements = await prisma.documentRequirement.findMany({
        where: { packageId: pkg.id, companyId: user.companyId },
        orderBy: { order: 'asc' },
        include: { template: { select: { id: true, name: true, description: true } } },
      })
      return reply.send(requirements)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /packages/:id/requirements
  app.post('/packages/:id/requirements', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const pkg = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!pkg) return reply.status(404).send({ error: 'Package not found' })

      const body = request.body as any
      const requirement = await prisma.documentRequirement.create({
        data: {
          companyId: user.companyId,
          packageId: pkg.id,
          templateId: body.templateId,
          documentType: body.documentType || 'contract',
          label: body.label || null,
          triggerOn: body.triggerOn || 'contract_created',
          order: body.order ?? 0,
          isRequired: body.isRequired !== undefined ? body.isRequired : true,
        },
        include: { template: { select: { id: true, name: true, description: true } } },
      })
      return reply.status(201).send(requirement)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /requirements/:id
  app.put('/requirements/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.documentRequirement.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Requirement not found' })

      const body = request.body as any
      const requirement = await prisma.documentRequirement.update({
        where: { id: existing.id },
        data: {
          templateId: body.templateId ?? existing.templateId,
          documentType: body.documentType ?? existing.documentType,
          label: body.label !== undefined ? body.label : existing.label,
          triggerOn: body.triggerOn ?? existing.triggerOn,
          order: body.order ?? existing.order,
          isRequired: body.isRequired !== undefined ? body.isRequired : existing.isRequired,
        },
        include: { template: { select: { id: true, name: true, description: true } } },
      })
      return reply.send(requirement)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /requirements/:id
  app.delete('/requirements/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.documentRequirement.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Requirement not found' })

      await prisma.documentRequirement.delete({ where: { id: existing.id } })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // ---- Orientations ----

  // GET /procedures/:id/orientations
  app.get('/procedures/:id/orientations', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const procedure = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!procedure) return reply.status(404).send({ error: 'Procedure not found' })

      const orientations = await prisma.orientation.findMany({
        where: { procedureId: procedure.id, companyId: user.companyId },
        orderBy: { order: 'asc' },
      })
      return reply.send(orientations)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /procedures/:id/orientations
  app.post('/procedures/:id/orientations', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const procedure = await prisma.procedure.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!procedure) return reply.status(404).send({ error: 'Procedure not found' })

      const body = request.body as any
      const orientation = await prisma.orientation.create({
        data: {
          companyId: user.companyId,
          procedureId: procedure.id,
          title: body.title,
          content: body.content,
          videoUrl: body.videoUrl || null,
          type: body.type || 'post',
          order: body.order ?? 0,
        },
      })
      return reply.status(201).send(orientation)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /packages/:id/orientations
  app.get('/packages/:id/orientations', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const pkg = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!pkg) return reply.status(404).send({ error: 'Package not found' })

      const orientations = await prisma.orientation.findMany({
        where: { packageId: pkg.id, companyId: user.companyId },
        orderBy: { order: 'asc' },
      })
      return reply.send(orientations)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /packages/:id/orientations
  app.post('/packages/:id/orientations', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const pkg = await prisma.package.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!pkg) return reply.status(404).send({ error: 'Package not found' })

      const body = request.body as any
      const orientation = await prisma.orientation.create({
        data: {
          companyId: user.companyId,
          packageId: pkg.id,
          title: body.title,
          content: body.content,
          videoUrl: body.videoUrl || null,
          type: body.type || 'post',
          order: body.order ?? 0,
        },
      })
      return reply.status(201).send(orientation)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /orientations/:id
  app.put('/orientations/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.orientation.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Orientation not found' })

      const body = request.body as any
      const orientation = await prisma.orientation.update({
        where: { id: existing.id },
        data: {
          title: body.title ?? existing.title,
          content: body.content ?? existing.content,
          videoUrl: body.videoUrl !== undefined ? body.videoUrl : existing.videoUrl,
          type: body.type ?? existing.type,
          order: body.order ?? existing.order,
        },
      })
      return reply.send(orientation)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /orientations/:id
  app.delete('/orientations/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.orientation.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Orientation not found' })

      await prisma.orientation.delete({ where: { id: existing.id } })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

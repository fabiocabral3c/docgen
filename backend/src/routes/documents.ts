import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { getDocumentStatus } from '../services/zapsign.service'
import { requireAuth } from '../middleware/auth.middleware'

export default async function documentsRoutes(app: FastifyInstance) {
  // GET /documents - list documents for the authenticated user's company
  app.get('/documents', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const documents = await prisma.document.findMany({
        where: { formLink: { companyId: user.companyId } },
        orderBy: { createdAt: 'desc' },
        include: {
          formLink: {
            include: {
              template: { select: { id: true, name: true } },
              company: { select: { id: true, name: true } },
            },
          },
        },
      })
      return reply.send(documents)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /documents/:id - get document (must belong to user's company)
  app.get('/documents/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const document = await prisma.document.findFirst({
        where: { id: (request.params as any).id, formLink: { companyId: user.companyId } },
        include: {
          formLink: {
            include: {
              template: { select: { id: true, name: true, description: true } },
              company: { select: { id: true, name: true } },
            },
          },
        },
      })

      if (!document) {
        return reply.status(404).send({ error: 'Document not found' })
      }

      return reply.send(document)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /documents/:id/status - check status from ZapSign (must belong to user's company)
  app.get('/documents/:id/status', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const document = await prisma.document.findFirst({
        where: { id: (request.params as any).id, formLink: { companyId: user.companyId } },
      })

      if (!document) {
        return reply.status(404).send({ error: 'Document not found' })
      }

      if (!document.zapSignId) {
        return reply.send({
          id: document.id,
          status: document.status,
          message: 'Document not linked to ZapSign',
        })
      }

      try {
        const zapStatus = await getDocumentStatus(document.zapSignId)

        // Update local status based on ZapSign
        let newStatus = document.status
        if (zapStatus.status === 'signed') {
          newStatus = 'signed'
        } else if (zapStatus.status === 'cancelled') {
          newStatus = 'cancelled'
        }

        if (newStatus !== document.status) {
          await prisma.document.update({
            where: { id: document.id },
            data: {
              status: newStatus,
              signedAt: newStatus === 'signed' ? new Date() : undefined,
            },
          })
        }

        return reply.send({
          id: document.id,
          status: newStatus,
          zapSignStatus: zapStatus.status,
          zapSignData: zapStatus,
        })
      } catch (zapErr) {
        return reply.send({
          id: document.id,
          status: document.status,
          error: 'Could not fetch ZapSign status',
        })
      }
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

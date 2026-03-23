import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'

interface ZapSignWebhookPayload {
  token?: string
  status?: string
  event_type?: string
  doc?: {
    token: string
    status: string
    name: string
    signed_at?: string
  }
  signer?: {
    token: string
    name: string
    email: string
    status: string
    signed_at?: string
  }
}

export default async function webhooksRoutes(app: FastifyInstance) {
  // POST /webhooks/zapsign - handle ZapSign webhook
  app.post('/webhooks/zapsign', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const payload = request.body as ZapSignWebhookPayload

      app.log.info({ webhook: payload }, 'ZapSign webhook received')

      // ZapSign sends the document token in payload.doc.token or payload.token
      const zapSignId = payload.doc?.token || payload.token

      if (!zapSignId) {
        return reply.status(400).send({ error: 'Missing document token' })
      }

      // Find the document by ZapSign ID
      const document = await prisma.document.findFirst({
        where: { zapSignId },
        include: {
          formLink: true,
        },
      })

      if (!document) {
        app.log.warn({ zapSignId }, 'ZapSign webhook: document not found')
        // Return 200 to prevent ZapSign from retrying
        return reply.send({ received: true })
      }

      const docStatus = payload.doc?.status || payload.status

      let newStatus = document.status
      let signedAt: Date | undefined

      if (docStatus === 'signed') {
        newStatus = 'signed'
        signedAt = payload.doc?.signed_at ? new Date(payload.doc.signed_at) : new Date()
      } else if (docStatus === 'cancelled') {
        newStatus = 'cancelled'
      } else if (docStatus === 'pending') {
        newStatus = 'sent'
      }

      // Update document status
      await prisma.document.update({
        where: { id: document.id },
        data: {
          status: newStatus,
          signedAt: signedAt,
        },
      })

      // Update form link status
      if (newStatus === 'signed') {
        await prisma.formLink.update({
          where: { id: document.formLinkId },
          data: { status: 'signed' },
        })
      } else if (newStatus === 'cancelled') {
        await prisma.formLink.update({
          where: { id: document.formLinkId },
          data: { status: 'cancelled' },
        })
      }

      app.log.info({ documentId: document.id, newStatus }, 'Document status updated from webhook')

      return reply.send({ received: true, documentId: document.id, status: newStatus })
    } catch (err) {
      app.log.error(err, 'ZapSign webhook error')
      // Return 200 anyway to prevent retries
      return reply.send({ received: true })
    }
  })
}

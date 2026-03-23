import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '../server'
import { renderTemplate } from '../utils/template-parser'
import { generatePDF } from '../services/pdf.service'
import { sendToZapSign } from '../services/zapsign.service'
import { requireAuth } from '../middleware/auth.middleware'

const createFormLinkSchema = z.object({
  templateId: z.string().min(1),
  recipientName: z.preprocess(v => v === '' ? undefined : v, z.string().optional()),
  recipientEmail: z.preprocess(v => v === '' ? undefined : v, z.string().email().optional()),
  expiresAt: z.preprocess(v => v === '' ? undefined : v, z.string().datetime().optional()),
})

export default async function formsRoutes(app: FastifyInstance) {
  // POST /forms - create form link (scoped to authenticated user's company)
  app.post('/forms', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = createFormLinkSchema.parse(request.body)

      // Ensure template belongs to the user's company OR is a global template
      const template = await prisma.template.findFirst({
        where: {
          id: body.templateId,
          isActive: true,
          OR: [
            { companyId: user.companyId },
            { isGlobal: true },
          ],
        },
      })
      if (!template) {
        return reply.status(404).send({ error: 'Template not found' })
      }

      const expiresAt = body.expiresAt
        ? new Date(body.expiresAt)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      const formLink = await prisma.formLink.create({
        data: {
          token: uuidv4(),
          templateId: body.templateId,
          companyId: user.companyId,
          recipientName: body.recipientName,
          recipientEmail: body.recipientEmail,
          expiresAt,
          status: 'pending',
        },
        include: {
          template: { select: { id: true, name: true } },
          company: { select: { id: true, name: true } },
        },
      })

      return reply.status(201).send(formLink)
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Validation error', details: err.errors })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /forms - list form links for the authenticated user's company
  app.get('/forms', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const formLinks = await prisma.formLink.findMany({
        where: { companyId: user.companyId },
        orderBy: { createdAt: 'desc' },
        include: {
          template: { select: { id: true, name: true } },
          company: { select: { id: true, name: true } },
          document: true,
        },
      })
      return reply.send(formLinks)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /forms/:token/public - get form data for public filling (NO auth required)
  app.get('/forms/:token/public', async (request: FastifyRequest<{ Params: { token: string } }>, reply: FastifyReply) => {
    try {
      const formLink = await prisma.formLink.findUnique({
        where: { token: request.params.token },
        include: {
          template: true,
          company: { select: { id: true, name: true, slug: true } },
        },
      })

      if (!formLink) {
        return reply.status(404).send({ error: 'Form link not found' })
      }

      if (formLink.status === 'cancelled') {
        return reply.status(410).send({ error: 'This form link has been cancelled' })
      }

      if (formLink.expiresAt && new Date() > formLink.expiresAt) {
        return reply.status(410).send({ error: 'This form link has expired' })
      }

      if (formLink.status !== 'pending') {
        return reply.status(409).send({ error: 'This form has already been submitted', status: formLink.status })
      }

      const variables = JSON.parse(formLink.template.variables || '[]')
      // Parse pre-filled system data if available
      const prefilled: Record<string, string> = formLink.formData ? JSON.parse(formLink.formData) : {}

      // Mark system variables and add prefilled values
      const enrichedVariables = variables.map((v: any) => ({
        ...v,
        system: v.key.startsWith('sys_'),
        prefilled: prefilled[v.key] || undefined,
      }))

      return reply.send({
        token: formLink.token,
        status: formLink.status,
        recipientName: formLink.recipientName,
        recipientEmail: formLink.recipientEmail,
        expiresAt: formLink.expiresAt,
        prefilled,
        template: {
          id: formLink.template.id,
          name: formLink.template.name,
          description: formLink.template.description,
          variables: enrichedVariables,
        },
        company: formLink.company,
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /forms/:token/submit - submit filled form
  app.post('/forms/:token/submit', async (request: FastifyRequest<{ Params: { token: string } }>, reply: FastifyReply) => {
    try {
      const formLink = await prisma.formLink.findUnique({
        where: { token: request.params.token },
        include: {
          template: true,
          company: true,
        },
      })

      if (!formLink) {
        return reply.status(404).send({ error: 'Form link not found' })
      }

      if (formLink.status === 'cancelled') {
        return reply.status(410).send({ error: 'This form link has been cancelled' })
      }

      if (formLink.status !== 'pending') {
        return reply.status(409).send({ error: 'Form has already been submitted' })
      }

      if (formLink.expiresAt && new Date() > formLink.expiresAt) {
        return reply.status(410).send({ error: 'This form link has expired' })
      }

      const formData = request.body as Record<string, string>

      // Render template with submitted data
      const renderedHtml = renderTemplate(formLink.template.content, formData)

      // Generate PDF
      const filename = `document-${formLink.id}-${Date.now()}.pdf`
      const pdfPath = await generatePDF(renderedHtml, filename)

      // Update form link status
      await prisma.formLink.update({
        where: { id: formLink.id },
        data: {
          status: 'filled',
          formData: JSON.stringify(formData),
        },
      })

      let zapSignId: string | undefined
      let zapSignUrl: string | undefined
      let signersData: unknown

      // Send to ZapSign if token is configured
      if (process.env.ZAPSIGN_API_TOKEN && process.env.ZAPSIGN_API_TOKEN !== 'your_zapsign_token_here') {
        try {
          const signerName = formData.nome_paciente || formLink.recipientName || 'Paciente'
          const signerEmail = formData.email_paciente || formData.email || formLink.recipientEmail || ''

          if (signerEmail) {
            const zapResult = await sendToZapSign(pdfPath, formLink.template.name, [
              {
                name: signerName,
                email: signerEmail,
                phone: formData.telefone || '',
              },
            ])

            zapSignId = zapResult.zapSignId
            zapSignUrl = zapResult.zapSignUrl
            signersData = zapResult.signers

            await prisma.formLink.update({
              where: { id: formLink.id },
              data: { status: 'signed' },
            })
          }
        } catch (zapErr) {
          app.log.error({ err: zapErr }, 'ZapSign error')
          // Continue without ZapSign
        }
      }

      // Create document record
      const document = await prisma.document.create({
        data: {
          formLinkId: formLink.id,
          pdfPath,
          zapSignId,
          zapSignUrl,
          signers: signersData ? JSON.stringify(signersData) : null,
          status: zapSignId ? 'sent' : 'generated',
        },
      })

      return reply.status(201).send({
        message: 'Form submitted successfully',
        document: {
          id: document.id,
          status: document.status,
          zapSignUrl: document.zapSignUrl,
          pdfPath: `/uploads/${filename}`,
        },
      })
    } catch (err) {
      app.log.error(err)
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /forms/:id - get form link details (must belong to user's company)
  app.get('/forms/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const formLink = await prisma.formLink.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          template: { select: { id: true, name: true, description: true } },
          company: { select: { id: true, name: true } },
          document: true,
        },
      })

      if (!formLink) {
        return reply.status(404).send({ error: 'Form link not found' })
      }

      return reply.send(formLink)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /forms/:id/cancel - cancel a form link (must belong to user's company)
  app.patch('/forms/:id/cancel', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const formLink = await prisma.formLink.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!formLink) {
        return reply.status(404).send({ error: 'Form link not found' })
      }

      if (formLink.status === 'cancelled') {
        return reply.status(409).send({ error: 'Form link is already cancelled' })
      }

      const updated = await prisma.formLink.update({
        where: { id: (request.params as any).id },
        data: { status: 'cancelled' },
      })

      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

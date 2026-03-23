import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

const createCompanySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with dashes'),
  email: z.string().email(),
})

const updateCompanySchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
})

export default async function companiesRoutes(app: FastifyInstance) {
  // POST /companies - create company
  app.post('/companies', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = createCompanySchema.parse(request.body)

      const existing = await prisma.company.findUnique({ where: { slug: body.slug } })
      if (existing) {
        return reply.status(409).send({ error: 'Slug already in use' })
      }

      const company = await prisma.company.create({ data: body })
      return reply.status(201).send(company)
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Validation error', details: err.errors })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /companies - returns only the authenticated user's company
  app.get('/companies', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const company = await prisma.company.findUnique({
        where: { id: user.companyId },
        include: { _count: { select: { templates: true, formLinks: true } } },
      })
      return reply.send(company ? [company] : [])
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /companies/me - get own company details
  app.get('/companies/me', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const company = await prisma.company.findUnique({
        where: { id: user.companyId },
        include: { _count: { select: { templates: true, formLinks: true } } },
      })
      if (!company) return reply.status(404).send({ error: 'Company not found' })
      return reply.send(company)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /companies/:id - get one company (only own)
  app.get('/companies/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const id = (request.params as any).id
      if (id !== user.companyId) return reply.status(403).send({ error: 'Access denied' })
      const company = await prisma.company.findUnique({
        where: { id },
        include: { _count: { select: { templates: true, formLinks: true } } },
      })
      if (!company) return reply.status(404).send({ error: 'Company not found' })
      return reply.send(company)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /companies/:id - update own company only
  app.put('/companies/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const id = (request.params as any).id
      if (id !== user.companyId) return reply.status(403).send({ error: 'Access denied' })
      const body = updateCompanySchema.parse(request.body)
      const company = await prisma.company.update({ where: { id }, data: body })
      return reply.send(company)
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Validation error', details: err.errors })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /companies/plan - update own company plan
  app.patch('/companies/plan', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const { plan } = request.body as any
      if (!['documents', 'clinic'].includes(plan)) {
        return reply.status(400).send({ error: 'Plano inválido. Use "documents" ou "clinic".' })
      }
      const company = await prisma.company.update({
        where: { id: user.companyId },
        data: { plan },
      })
      return reply.send({ id: company.id, name: company.name, slug: company.slug, plan: company.plan })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireSuperAdmin } from '../middleware/auth.middleware'
import { hashPassword } from '../services/auth.service'
import { v4 as uuidv4 } from 'uuid'

export default async function adminRoutes(app: FastifyInstance) {
  // All routes require superadmin
  app.addHook('preHandler', requireSuperAdmin)

  // ═══════════════════════════════════
  //  DASHBOARD / STATS
  // ═══════════════════════════════════

  app.get('/admin/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const [
        totalCompanies,
        activeCompanies,
        totalUsers,
        totalTemplates,
        globalTemplates,
        totalDocuments,
        signedDocuments,
        totalSubscriptions,
      ] = await Promise.all([
        prisma.company.count(),
        prisma.company.count({ where: { isActive: true } }),
        prisma.user.count({ where: { role: { not: 'superadmin' } } }),
        prisma.template.count(),
        prisma.template.count({ where: { isGlobal: true } }),
        prisma.document.count(),
        prisma.document.count({ where: { status: 'signed' } }),
        prisma.subscription.count(),
      ])

      // Revenue from subscriptions
      const revenueResult = await prisma.subscription.aggregate({
        where: { paidAt: { not: null } },
        _sum: { amount: true },
      })

      // Companies by plan
      const planCounts = await prisma.company.groupBy({
        by: ['plan'],
        _count: true,
      })

      // Recent companies
      const recentCompanies = await prisma.company.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { _count: { select: { users: true, formLinks: true } } },
      })

      return reply.send({
        totalCompanies,
        activeCompanies,
        totalUsers,
        totalTemplates,
        globalTemplates,
        totalDocuments,
        signedDocuments,
        totalSubscriptions,
        totalRevenue: revenueResult._sum.amount || 0,
        planCounts: planCounts.reduce((acc, p) => ({ ...acc, [p.plan]: p._count }), {}),
        recentCompanies,
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // ═══════════════════════════════════
  //  COMPANIES (CLINICS) MANAGEMENT
  // ═══════════════════════════════════

  // List all companies
  app.get('/admin/companies', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as any
      const where: any = {}
      if (query.plan) where.plan = query.plan
      if (query.isActive !== undefined) where.isActive = query.isActive === 'true'
      if (query.q) {
        where.OR = [
          { name: { contains: query.q } },
          { email: { contains: query.q } },
          { slug: { contains: query.q } },
        ]
      }

      const companies = await prisma.company.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { users: true, templates: true, formLinks: true, contracts: true, patients: true },
          },
        },
      })
      return reply.send(companies)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Get single company detail
  app.get('/admin/companies/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const company = await prisma.company.findUnique({
        where: { id: (request.params as any).id },
        include: {
          users: { select: { id: true, name: true, email: true, role: true, createdAt: true } },
          subscriptions: { orderBy: { createdAt: 'desc' } },
          _count: {
            select: { templates: true, formLinks: true, contracts: true, patients: true, professionals: true, appointments: true },
          },
        },
      })
      if (!company) return reply.status(404).send({ error: 'Company not found' })
      return reply.send(company)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Update company (plan, credits, active status, notes)
  app.put('/admin/companies/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as any
      const company = await prisma.company.update({
        where: { id: (request.params as any).id },
        data: {
          plan: body.plan,
          credits: body.credits !== undefined ? body.credits : undefined,
          isActive: body.isActive !== undefined ? body.isActive : undefined,
          notes: body.notes !== undefined ? body.notes : undefined,
          phone: body.phone !== undefined ? body.phone : undefined,
        },
      })
      return reply.send(company)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Add credits to a company
  app.post('/admin/companies/:id/credits', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as any
      const companyId = (request.params as any).id
      const credits = Number(body.credits) || 0

      const company = await prisma.company.update({
        where: { id: companyId },
        data: { credits: { increment: credits } },
      })

      // Create subscription record
      await prisma.subscription.create({
        data: {
          companyId,
          type: body.type || 'credits_manual',
          amount: body.amount || 0,
          credits,
          paymentMethod: body.paymentMethod || null,
          status: 'active',
          paidAt: new Date(),
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
          notes: body.notes || `Créditos adicionados manualmente: +${credits}`,
        },
      })

      return reply.send(company)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // ═══════════════════════════════════
  //  SUBSCRIPTIONS MANAGEMENT
  // ═══════════════════════════════════

  app.get('/admin/subscriptions', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as any
      const where: any = {}
      if (query.companyId) where.companyId = query.companyId
      if (query.status) where.status = query.status

      const subscriptions = await prisma.subscription.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { company: { select: { id: true, name: true, slug: true, plan: true } } },
      })
      return reply.send(subscriptions)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  app.post('/admin/subscriptions', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as any
      const subscription = await prisma.subscription.create({
        data: {
          companyId: body.companyId,
          type: body.type,
          amount: body.amount,
          credits: body.credits || 0,
          paymentMethod: body.paymentMethod || null,
          status: body.status || 'active',
          startsAt: body.startsAt ? new Date(body.startsAt) : new Date(),
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
          paidAt: body.paidAt ? new Date(body.paidAt) : null,
          notes: body.notes || null,
        },
        include: { company: { select: { id: true, name: true } } },
      })

      // If credits package, add credits
      if (subscription.credits > 0 && subscription.paidAt) {
        await prisma.company.update({
          where: { id: body.companyId },
          data: { credits: { increment: subscription.credits } },
        })
      }

      // If clinic plan, upgrade
      if (body.type === 'plan_clinic' && subscription.paidAt) {
        await prisma.company.update({
          where: { id: body.companyId },
          data: { plan: 'clinic' },
        })
      }

      return reply.status(201).send(subscription)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // ═══════════════════════════════════
  //  GLOBAL TEMPLATES
  // ═══════════════════════════════════

  // List global templates
  app.get('/admin/templates', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as any
      const where: any = { isGlobal: true, isActive: true }
      if (query.category) where.category = query.category

      const templates = await prisma.template.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      })
      return reply.send(templates)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Create global template
  app.post('/admin/templates', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as any
      const variables = body.variables || []

      const template = await prisma.template.create({
        data: {
          name: body.name,
          description: body.description || null,
          content: body.content,
          variables: JSON.stringify(variables),
          isGlobal: true,
          companyId: null,
          category: body.category || null,
        },
      })
      return reply.status(201).send(template)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Update global template
  app.put('/admin/templates/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as any
      const data: any = {}
      if (body.name !== undefined) data.name = body.name
      if (body.description !== undefined) data.description = body.description
      if (body.content !== undefined) data.content = body.content
      if (body.variables !== undefined) data.variables = JSON.stringify(body.variables)
      if (body.category !== undefined) data.category = body.category

      const template = await prisma.template.update({
        where: { id: (request.params as any).id },
        data,
      })
      return reply.send(template)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // Delete global template (soft delete)
  app.delete('/admin/templates/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await prisma.template.update({
        where: { id: (request.params as any).id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // ═══════════════════════════════════
  //  SUPERADMIN SEED (create first superadmin)
  // ═══════════════════════════════════

  // This is an unauthenticated route to create the initial superadmin
  // It only works if no superadmin exists yet
}

// Separate route registered without the superadmin hook
export async function adminSeedRoute(app: FastifyInstance) {
  app.post('/admin/seed', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const existing = await prisma.user.findFirst({ where: { role: 'superadmin' } })
      if (existing) {
        return reply.status(409).send({ error: 'Superadmin já existe' })
      }

      const body = request.body as any
      if (!body.email || !body.password || !body.name) {
        return reply.status(400).send({ error: 'name, email e password são obrigatórios' })
      }

      const hashed = await hashPassword(body.password)
      const user = await prisma.user.create({
        data: {
          id: uuidv4(),
          name: body.name,
          email: body.email,
          password: hashed,
          role: 'superadmin',
          companyId: null,
        },
      })

      return reply.status(201).send({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

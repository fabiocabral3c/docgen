import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function financialRoutes(app: FastifyInstance) {
  // GET /payments
  app.get('/payments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId }
      if (query.status) where.status = query.status
      if (query.contractId) where.contractId = query.contractId
      if (query.start || query.end) {
        where.OR = []
        const dueDateFilter: any = {}
        const paidAtFilter: any = {}
        if (query.start) {
          dueDateFilter.dueDate = { ...(dueDateFilter.dueDate || {}), gte: new Date(query.start) }
          paidAtFilter.paidAt = { ...(paidAtFilter.paidAt || {}), gte: new Date(query.start) }
        }
        if (query.end) {
          dueDateFilter.dueDate = { ...(dueDateFilter.dueDate || {}), lte: new Date(query.end) }
          paidAtFilter.paidAt = { ...(paidAtFilter.paidAt || {}), lte: new Date(query.end) }
        }
        where.OR = [dueDateFilter, paidAtFilter]
      }

      const payments = await prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          contract: {
            select: { id: true, patient: { select: { id: true, name: true } } },
          },
        },
      })
      return reply.send(payments)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /payments/:id/confirm
  app.patch('/payments/:id/confirm', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const payment = await prisma.payment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!payment) return reply.status(404).send({ error: 'Payment not found' })

      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'confirmed',
          paidAt: payment.paidAt || new Date(),
        },
      })

      // Update contract paidAmount
      const total = await prisma.payment.aggregate({
        where: { contractId: payment.contractId, status: 'confirmed' },
        _sum: { amount: true },
      })
      await prisma.contract.update({
        where: { id: payment.contractId },
        data: { paidAmount: total._sum.amount || 0 },
      })

      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /payments/:id/refund
  app.patch('/payments/:id/refund', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const payment = await prisma.payment.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!payment) return reply.status(404).send({ error: 'Payment not found' })

      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'refunded' },
      })

      // Update contract paidAmount
      const total = await prisma.payment.aggregate({
        where: { contractId: payment.contractId, status: 'confirmed' },
        _sum: { amount: true },
      })
      await prisma.contract.update({
        where: { id: payment.contractId },
        data: { paidAmount: total._sum.amount || 0 },
      })

      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /expenses
  app.get('/expenses', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId }
      if (query.status) where.status = query.status
      if (query.category) where.category = query.category
      if (query.start || query.end) {
        where.dueDate = {}
        if (query.start) where.dueDate.gte = new Date(query.start)
        if (query.end) where.dueDate.lte = new Date(query.end)
      }

      const expenses = await prisma.expense.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      })
      return reply.send(expenses)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /expenses
  app.post('/expenses', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any
      const expense = await prisma.expense.create({
        data: {
          companyId: user.companyId,
          description: body.description,
          amount: body.amount,
          category: body.category || null,
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
          notes: body.notes || null,
        },
      })
      return reply.status(201).send(expense)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /expenses/:id
  app.put('/expenses/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.expense.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Expense not found' })
      const body = request.body as any
      const expense = await prisma.expense.update({
        where: { id: existing.id },
        data: {
          description: body.description ?? existing.description,
          amount: body.amount ?? existing.amount,
          category: body.category !== undefined ? body.category : existing.category,
          dueDate: body.dueDate !== undefined ? (body.dueDate ? new Date(body.dueDate) : null) : existing.dueDate,
          notes: body.notes !== undefined ? body.notes : existing.notes,
        },
      })
      return reply.send(expense)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /expenses/:id/pay
  app.patch('/expenses/:id/pay', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.expense.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Expense not found' })
      const expense = await prisma.expense.update({
        where: { id: existing.id },
        data: { status: 'paid', paidAt: new Date() },
      })
      return reply.send(expense)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /expenses/:id
  app.delete('/expenses/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.expense.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Expense not found' })
      if (existing.status === 'paid') {
        return reply.status(400).send({ error: 'N\u00e3o \u00e9 poss\u00edvel excluir despesa j\u00e1 paga' })
      }
      await prisma.expense.delete({ where: { id: existing.id } })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /financial/summary
  app.get('/financial/summary', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const start = query.start ? new Date(query.start) : new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      const end = query.end ? new Date(query.end) : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59)

      // Revenue: confirmed payments in period
      const revenueResult = await prisma.payment.aggregate({
        where: {
          companyId: user.companyId,
          status: 'confirmed',
          paidAt: { gte: start, lte: end },
        },
        _sum: { amount: true },
      })
      const revenue = revenueResult._sum.amount || 0

      // Expenses: paid expenses in period
      const expensesResult = await prisma.expense.aggregate({
        where: {
          companyId: user.companyId,
          status: 'paid',
          paidAt: { gte: start, lte: end },
        },
        _sum: { amount: true },
      })
      const expenses = expensesResult._sum.amount || 0

      // Pending receivables (due in period)
      const pendingResult = await prisma.payment.aggregate({
        where: {
          companyId: user.companyId,
          status: 'pending',
          dueDate: { gte: start, lte: end },
        },
        _sum: { amount: true },
      })
      const pendingReceivables = pendingResult._sum.amount || 0

      // Overdue receivables
      const overdueResult = await prisma.payment.aggregate({
        where: {
          companyId: user.companyId,
          status: 'pending',
          dueDate: { lt: new Date() },
        },
        _sum: { amount: true },
      })
      const overdueReceivables = overdueResult._sum.amount || 0

      // Contract counts
      const contractsActive = await prisma.contract.count({
        where: { companyId: user.companyId, status: 'active' },
      })
      const contractsCompleted = await prisma.contract.count({
        where: { companyId: user.companyId, status: 'completed' },
      })

      // Top procedures by completed sessions in period
      const completedSessions = await prisma.contractSession.findMany({
        where: {
          status: 'completed',
          contract: { companyId: user.companyId },
          appointment: { scheduledAt: { gte: start, lte: end } },
        },
        include: { contractItem: { include: { procedure: { select: { name: true } } } } },
      })
      const procCounts: Record<string, number> = {}
      for (const s of completedSessions) {
        const name = s.contractItem.procedure.name
        procCounts[name] = (procCounts[name] || 0) + 1
      }
      const topProcedures = Object.entries(procCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      return reply.send({
        revenue,
        expenses,
        netResult: revenue - expenses,
        pendingReceivables,
        overdueReceivables,
        contractsActive,
        contractsCompleted,
        topProcedures,
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

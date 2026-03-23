import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '../server'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'
import { SYSTEM_VARIABLES } from '../utils/template-parser'

export default async function contractsRoutes(app: FastifyInstance) {
  // GET /contracts
  app.get('/contracts', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const query = request.query as any
      const where: any = { companyId: user.companyId }
      if (query.status) where.status = query.status
      if (query.patientId) where.patientId = query.patientId

      const contracts = await prisma.contract.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { select: { id: true, name: true } },
          professional: { select: { id: true, name: true } },
          package: { select: { id: true, name: true } },
          _count: { select: { sessions: true, payments: true } },
        },
      })
      return reply.send(contracts)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /contracts - create contract with session generation
  app.post('/contracts', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = request.body as any

      // Verify patient belongs to same company
      const patient = await prisma.patient.findFirst({
        where: { id: body.patientId, companyId: user.companyId },
      })
      if (!patient) return reply.status(404).send({ error: 'Paciente n\u00e3o encontrado' })

      let contractItems: Array<{ procedureId: string; quantity: number; unitPrice: number }> = []

      if (body.packageId) {
        const pkg = await prisma.package.findFirst({
          where: { id: body.packageId, companyId: user.companyId, isActive: true },
          include: { items: { include: { procedure: true } } },
        })
        if (!pkg) return reply.status(404).send({ error: 'Pacote n\u00e3o encontrado' })
        contractItems = pkg.items.map(item => ({
          procedureId: item.procedureId,
          quantity: item.quantity,
          unitPrice: item.procedure.price,
        }))
      } else if (body.items && body.items.length > 0) {
        contractItems = body.items
      } else {
        return reply.status(400).send({ error: 'Informe um pacote ou itens avulsos' })
      }

      const result = await prisma.$transaction(async (tx) => {
        // Create contract
        const contract = await tx.contract.create({
          data: {
            companyId: user.companyId,
            patientId: body.patientId,
            professionalId: body.professionalId || null,
            packageId: body.packageId || null,
            totalAmount: body.totalAmount,
            notes: body.notes || null,
            signedAt: body.signedAt ? new Date(body.signedAt) : null,
          },
        })

        // Create contract items and sessions
        for (const item of contractItems) {
          const contractItem = await tx.contractItem.create({
            data: {
              contractId: contract.id,
              procedureId: item.procedureId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            },
          })
          // Create sessions for each item
          for (let i = 1; i <= item.quantity; i++) {
            await tx.contractSession.create({
              data: {
                contractId: contract.id,
                contractItemId: contractItem.id,
                sessionNumber: i,
                status: 'pending',
              },
            })
          }
        }

        // Create initial payment if provided
        if (body.initialPayment) {
          const ip = body.initialPayment
          await tx.payment.create({
            data: {
              companyId: user.companyId,
              contractId: contract.id,
              amount: ip.amount,
              method: ip.method || 'pix',
              dueDate: ip.dueDate ? new Date(ip.dueDate) : null,
              notes: ip.notes || null,
              paidAt: ip.paidAt ? new Date(ip.paidAt) : null,
              status: ip.paidAt ? 'confirmed' : 'pending',
            },
          })
          if (ip.paidAt) {
            await tx.contract.update({
              where: { id: contract.id },
              data: { paidAmount: ip.amount },
            })
          }
        }

        return tx.contract.findUnique({
          where: { id: contract.id },
          include: {
            patient: { select: { id: true, name: true } },
            package: { select: { id: true, name: true } },
            items: { include: { procedure: { select: { id: true, name: true } } } },
            sessions: true,
            payments: true,
          },
        })
      })

      // Auto-create ContractDocuments for requirements triggering on contract_created
      try {
        const procedureIds = contractItems.map(item => item.procedureId)
        const whereConditions: any[] = [
          { triggerOn: 'contract_created', companyId: user.companyId, procedureId: { in: procedureIds } },
        ]
        if (body.packageId) {
          whereConditions.push({ triggerOn: 'contract_created', companyId: user.companyId, packageId: body.packageId })
        }

        const allRequirements = await prisma.documentRequirement.findMany({
          where: { OR: whereConditions },
        })

        // Deduplicate by templateId
        const seen = new Set<string>()
        const uniqueRequirements = allRequirements.filter(req => {
          if (seen.has(req.templateId)) return false
          seen.add(req.templateId)
          return true
        })

        // Build system variables data from contract context
        const company = await prisma.company.findUnique({ where: { id: user.companyId } })
        const professional = body.professionalId
          ? await prisma.professional.findUnique({ where: { id: body.professionalId } })
          : null
        const pkg = body.packageId
          ? await prisma.package.findUnique({ where: { id: body.packageId } })
          : null
        const procNames = contractItems.length > 0
          ? (await prisma.procedure.findMany({ where: { id: { in: contractItems.map(i => i.procedureId) } }, select: { name: true, description: true } }))
          : []
        const totalSessions = contractItems.reduce((s, i) => s + i.quantity, 0)

        const firstPayment = result!.paidAmount > 0 ? 'Entrada registrada' : (body.initialPayment?.method || '')
        const paymentMethodLabels: Record<string, string> = {
          pix: 'PIX', credit_card: 'Cartão de Crédito', debit_card: 'Cartão de Débito', cash: 'Dinheiro', boleto: 'Boleto',
        }

        const sysData: Record<string, string> = {
          sys_paciente_nome: patient.name || '',
          sys_paciente_cpf: (patient as any).cpf || '',
          sys_paciente_email: (patient as any).email || '',
          sys_paciente_telefone: (patient as any).phone || '',
          sys_paciente_endereco: (patient as any).address || '',
          sys_paciente_nascimento: (patient as any).birthDate ? new Date((patient as any).birthDate).toLocaleDateString('pt-BR') : '',
          sys_contrato_valor: `R$ ${body.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
          sys_contrato_forma_pagamento: paymentMethodLabels[firstPayment] || firstPayment || '',
          sys_contrato_data: new Date().toLocaleDateString('pt-BR'),
          sys_procedimento_nome: pkg?.name || procNames.map(p => p.name).join(', ') || '',
          sys_procedimento_descricao: pkg?.description || procNames.map(p => p.description).filter(Boolean).join('; ') || '',
          sys_total_sessoes: String(totalSessions),
          sys_profissional_nome: professional?.name || '',
          sys_profissional_registro: professional?.licenseCode || '',
          sys_clinica_nome: company?.name || '',
          sys_data_atual: new Date().toLocaleDateString('pt-BR'),
        }

        for (const req of uniqueRequirements) {
          const expiresAt = new Date()
          expiresAt.setDate(expiresAt.getDate() + 30)
          const formLink = await prisma.formLink.create({
            data: {
              token: uuidv4(),
              templateId: req.templateId,
              companyId: user.companyId,
              recipientName: patient.name,
              recipientEmail: patient.email || null,
              formData: JSON.stringify(sysData),
              expiresAt,
            },
          })
          await prisma.contractDocument.create({
            data: {
              contractId: result!.id,
              requirementId: req.id,
              formLinkId: formLink.id,
              status: 'pending',
            },
          })
        }
      } catch (_docErr) {
        // Document generation failure must not break contract creation
      }

      // Fetch final result with documents
      const finalResult = await prisma.contract.findUnique({
        where: { id: result!.id },
        include: {
          patient: { select: { id: true, name: true } },
          package: { select: { id: true, name: true } },
          items: { include: { procedure: { select: { id: true, name: true } } } },
          sessions: true,
          payments: true,
          documents: {
            include: {
              requirement: { include: { template: { select: { id: true, name: true, description: true } } } },
              formLink: { select: { id: true, token: true, status: true, recipientName: true, recipientEmail: true } },
            },
          },
        },
      })

      return reply.status(201).send(finalResult)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /contracts/:id
  app.get('/contracts/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
        include: {
          patient: { select: { id: true, name: true, cpf: true, phone: true, email: true } },
          professional: { select: { id: true, name: true, specialty: true } },
          package: { select: { id: true, name: true } },
          items: { include: { procedure: { select: { id: true, name: true, durationMinutes: true } } } },
          sessions: {
            orderBy: { sessionNumber: 'asc' },
            include: {
              appointment: { select: { id: true, scheduledAt: true, status: true, professional: { select: { name: true } } } },
              contractItem: { include: { procedure: { select: { id: true, name: true } } } },
            },
          },
          payments: { orderBy: { createdAt: 'desc' } },
        },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })
      return reply.send(contract)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /contracts/:id - update status, notes, signedAt
  app.put('/contracts/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!existing) return reply.status(404).send({ error: 'Contract not found' })
      const body = request.body as any
      const contract = await prisma.contract.update({
        where: { id: existing.id },
        data: {
          status: body.status ?? existing.status,
          notes: body.notes !== undefined ? body.notes : existing.notes,
          signedAt: body.signedAt !== undefined ? (body.signedAt ? new Date(body.signedAt) : null) : existing.signedAt,
        },
      })
      return reply.send(contract)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /contracts/:id/sessions
  app.get('/contracts/:id/sessions', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })
      const sessions = await prisma.contractSession.findMany({
        where: { contractId: contract.id },
        orderBy: { sessionNumber: 'asc' },
        include: {
          contractItem: { include: { procedure: { select: { id: true, name: true } } } },
          appointment: {
            select: { id: true, scheduledAt: true, status: true, professional: { select: { name: true } } },
          },
        },
      })
      return reply.send(sessions)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /contracts/:id/payments - record payment
  app.post('/contracts/:id/payments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })
      const body = request.body as any

      const payment = await prisma.payment.create({
        data: {
          companyId: user.companyId,
          contractId: contract.id,
          amount: body.amount,
          method: body.method || 'pix',
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
          notes: body.notes || null,
          paidAt: body.paidAt ? new Date(body.paidAt) : null,
          status: body.paidAt ? 'confirmed' : 'pending',
        },
      })

      // Update contract paidAmount
      const confirmedPayments = await prisma.payment.aggregate({
        where: { contractId: contract.id, status: 'confirmed' },
        _sum: { amount: true },
      })
      await prisma.contract.update({
        where: { id: contract.id },
        data: { paidAmount: confirmedPayments._sum.amount || 0 },
      })

      return reply.status(201).send(payment)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /contracts/:id/payments
  app.get('/contracts/:id/payments', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })
      const payments = await prisma.payment.findMany({
        where: { contractId: contract.id },
        orderBy: { createdAt: 'desc' },
      })
      return reply.send(payments)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PATCH /contracts/:id/cancel
  app.patch('/contracts/:id/cancel', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })

      await prisma.$transaction(async (tx) => {
        // Cancel contract
        await tx.contract.update({
          where: { id: contract.id },
          data: { status: 'cancelled' },
        })

        // Get pending/scheduled sessions
        const sessions = await tx.contractSession.findMany({
          where: { contractId: contract.id, status: { in: ['pending', 'scheduled'] } },
          include: { appointment: true },
        })

        for (const session of sessions) {
          // Cancel linked appointment if scheduled
          if (session.appointment && !['cancelled', 'completed', 'no_show'].includes(session.appointment.status)) {
            await tx.appointment.update({
              where: { id: session.appointment.id },
              data: { status: 'cancelled', cancellationReason: 'Contrato cancelado' },
            })
          }
          await tx.contractSession.update({
            where: { id: session.id },
            data: { status: 'cancelled' },
          })
        }
      })

      const updated = await prisma.contract.findFirst({
        where: { id: contract.id },
        include: {
          patient: { select: { id: true, name: true } },
          sessions: true,
        },
      })
      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /contracts/:id/documents
  app.get('/contracts/:id/documents', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })

      const documents = await prisma.contractDocument.findMany({
        where: { contractId: contract.id },
        orderBy: { createdAt: 'asc' },
        include: {
          requirement: { include: { template: { select: { id: true, name: true, description: true } } } },
          formLink: { select: { id: true, token: true, status: true, recipientName: true, recipientEmail: true } },
        },
      })
      return reply.send(documents)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /contracts/:id/documents/:docId/send
  app.post('/contracts/:id/documents/:docId/send', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const params = request.params as any
      const contract = await prisma.contract.findFirst({
        where: { id: params.id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })

      const doc = await prisma.contractDocument.findFirst({
        where: { id: params.docId, contractId: contract.id },
        include: { formLink: true },
      })
      if (!doc) return reply.status(404).send({ error: 'Document not found' })

      const updated = await prisma.contractDocument.update({
        where: { id: doc.id },
        data: { status: 'sent', sentAt: new Date() },
        include: {
          requirement: { include: { template: { select: { id: true, name: true, description: true } } } },
          formLink: { select: { id: true, token: true, status: true, recipientName: true, recipientEmail: true } },
        },
      })
      return reply.send(updated)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /contracts/:id/documents/send-all
  app.post('/contracts/:id/documents/send-all', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const contract = await prisma.contract.findFirst({
        where: { id: (request.params as any).id, companyId: user.companyId },
      })
      if (!contract) return reply.status(404).send({ error: 'Contract not found' })

      const pendingDocs = await prisma.contractDocument.findMany({
        where: { contractId: contract.id, status: 'pending' },
      })

      for (const doc of pendingDocs) {
        await prisma.contractDocument.update({
          where: { id: doc.id },
          data: { status: 'sent', sentAt: new Date() },
        })
      }

      const allDocs = await prisma.contractDocument.findMany({
        where: { contractId: contract.id },
        orderBy: { createdAt: 'asc' },
        include: {
          requirement: { include: { template: { select: { id: true, name: true, description: true } } } },
          formLink: { select: { id: true, token: true, status: true, recipientName: true, recipientEmail: true } },
        },
      })
      return reply.send(allDocs)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })
}

import { FastifyInstance } from 'fastify'
import { prisma } from '../server'
import { v4 as uuidv4 } from 'uuid'
import { hashPassword } from '../services/auth.service'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

export default async function usersRoutes(app: FastifyInstance) {
  // List users in company
  app.get('/users', { preHandler: requireAuth }, async (request, reply) => {
    const user = (request as any).user
    const users = await prisma.user.findMany({
      where: { companyId: user.companyId },
      select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true }
    })
    return reply.send(users)
  })

  // Create user in company
  app.post('/users', { preHandler: requireAdmin }, async (request, reply) => {
    const currentUser = (request as any).user
    const { name, email, password, role } = request.body as any

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return reply.status(400).send({ error: 'Email já cadastrado' })

    const hashedPassword = await hashPassword(password)

    const newUser = await prisma.user.create({
      data: {
        id: uuidv4(),
        name,
        email,
        password: hashedPassword,
        role: role || 'member',
        companyId: currentUser.companyId,
      }
    })

    return reply.status(201).send({
      id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role
    })
  })

  // Update user
  app.put('/users/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const currentUser = (request as any).user
    const { id } = request.params as any
    const { name, role } = request.body as any

    const target = await prisma.user.findFirst({ where: { id, companyId: currentUser.companyId } })
    if (!target) return reply.status(404).send({ error: 'Usuário não encontrado' })

    // Cannot change own role
    if (target.id === currentUser.id && role && role !== currentUser.role) {
      return reply.status(400).send({ error: 'Não é possível alterar seu próprio papel' })
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { name, role },
      select: { id: true, name: true, email: true, role: true }
    })

    return reply.send(updated)
  })

  // Delete user
  app.delete('/users/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const currentUser = (request as any).user
    const { id } = request.params as any

    if (id === currentUser.id) {
      return reply.status(400).send({ error: 'Não é possível deletar sua própria conta' })
    }

    const target = await prisma.user.findFirst({ where: { id, companyId: currentUser.companyId } })
    if (!target) return reply.status(404).send({ error: 'Usuário não encontrado' })

    await prisma.session.deleteMany({ where: { userId: id } })
    await prisma.user.delete({ where: { id } })

    return reply.send({ ok: true })
  })
}

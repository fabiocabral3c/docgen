import { FastifyRequest, FastifyReply } from 'fastify'
import { getUserFromToken } from '../services/auth.service'

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Token não fornecido' })
  }

  const token = authHeader.slice(7)
  const user = await getUserFromToken(token)

  if (!user) {
    return reply.status(401).send({ error: 'Token inválido ou expirado' })
  }

  ;(request as any).user = user
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  await requireAuth(request, reply)
  const user = (request as any).user
  if (user && !['owner', 'admin', 'superadmin'].includes(user.role)) {
    return reply.status(403).send({ error: 'Permissão insuficiente' })
  }
}

export async function requireSuperAdmin(request: FastifyRequest, reply: FastifyReply) {
  await requireAuth(request, reply)
  const user = (request as any).user
  if (user && user.role !== 'superadmin') {
    return reply.status(403).send({ error: 'Acesso restrito a administradores do sistema' })
  }
}

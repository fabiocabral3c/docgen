import { FastifyInstance } from 'fastify'
import { prisma } from '../server'
import { v4 as uuidv4 } from 'uuid'
import {
  hashPassword, comparePassword, createSession,
  buildGoogleOAuthUrl, exchangeGoogleCode, getUserFromToken
} from '../services/auth.service'

export default async function authRoutes(app: FastifyInstance) {
  // Register clinic + owner user
  app.post('/auth/register', async (request, reply) => {
    const { companyName, companyEmail, userName, email, password } = request.body as any

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return reply.status(400).send({ error: 'Email já cadastrado' })
    }

    const slug = companyName.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    let finalSlug = slug
    let counter = 1
    while (await prisma.company.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${counter++}`
    }

    const hashedPassword = await hashPassword(password)

    const company = await prisma.company.create({
      data: {
        id: uuidv4(),
        name: companyName,
        slug: finalSlug,
        email: companyEmail || email,
      }
    })

    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: userName,
        email,
        password: hashedPassword,
        role: 'owner',
        companyId: company.id,
      }
    })

    const token = await createSession(user.id)

    return reply.status(201).send({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      company: { id: company.id, name: company.name, slug: company.slug, plan: company.plan }
    })
  })

  // Login
  app.post('/auth/login', async (request, reply) => {
    const { email, password } = request.body as any

    const user = await prisma.user.findUnique({
      where: { email },
      include: { company: true }
    })

    if (!user || !user.password) {
      return reply.status(401).send({ error: 'Email ou senha inválidos' })
    }

    const valid = await comparePassword(password, user.password)
    if (!valid) {
      return reply.status(401).send({ error: 'Email ou senha inválidos' })
    }

    const token = await createSession(user.id)

    // Superadmin has no company
    if (user.role === 'superadmin') {
      return reply.send({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
        company: null,
      })
    }

    return reply.send({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      company: user.company ? { id: user.company.id, name: user.company.name, slug: user.company.slug, plan: user.company.plan } : null,
    })
  })

  // Google OAuth - redirect
  app.get('/auth/google', async (request, reply) => {
    const url = buildGoogleOAuthUrl()
    return reply.redirect(url)
  })

  // Google OAuth - callback
  app.get('/auth/google/callback', async (request, reply) => {
    const { code, error } = request.query as any
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

    if (error || !code) {
      return reply.redirect(`${frontendUrl}/login?error=oauth_failed`)
    }

    try {
      const googleUser = await exchangeGoogleCode(code)

      let user = await prisma.user.findFirst({
        where: { OR: [{ googleId: googleUser.googleId }, { email: googleUser.email }] },
        include: { company: true }
      })

      if (!user) {
        // New Google user - redirect to complete registration
        const tempToken = Buffer.from(JSON.stringify(googleUser)).toString('base64')
        return reply.redirect(`${frontendUrl}/register?google=${encodeURIComponent(tempToken)}`)
      }

      // Update googleId if not set
      if (!user.googleId) {
        await prisma.user.update({ where: { id: user.id }, data: { googleId: googleUser.googleId, avatar: googleUser.avatar } })
      }

      const token = await createSession(user.id)
      return reply.redirect(`${frontendUrl}/dashboard?token=${token}`)
    } catch (err) {
      return reply.redirect(`${frontendUrl}/login?error=oauth_failed`)
    }
  })

  // Get current user
  app.get('/auth/me', async (request, reply) => {
    const authHeader = request.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'Não autenticado' })
    }

    const user = await getUserFromToken(authHeader.slice(7))
    if (!user) return reply.status(401).send({ error: 'Token inválido' })

    return reply.send({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      company: user.company ? { id: user.company.id, name: user.company.name, slug: user.company.slug, plan: user.company.plan } : null,
    })
  })

  // Logout
  app.post('/auth/logout', async (request, reply) => {
    const authHeader = request.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)
      await prisma.session.deleteMany({ where: { token } }).catch(() => {})
    }
    return reply.send({ ok: true })
  })

  // Register with Google (complete registration)
  app.post('/auth/register-google', async (request, reply) => {
    const { companyName, googleToken } = request.body as any

    let googleUser: any
    try {
      googleUser = JSON.parse(Buffer.from(googleToken, 'base64').toString())
    } catch {
      return reply.status(400).send({ error: 'Token inválido' })
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ googleId: googleUser.googleId }, { email: googleUser.email }] }
    })
    if (existingUser) {
      return reply.status(400).send({ error: 'Conta já existe' })
    }

    const slug = companyName.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    let finalSlug = slug
    let counter = 1
    while (await prisma.company.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${counter++}`
    }

    const company = await prisma.company.create({
      data: { id: uuidv4(), name: companyName, slug: finalSlug, email: googleUser.email }
    })

    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: googleUser.name,
        email: googleUser.email,
        googleId: googleUser.googleId,
        avatar: googleUser.avatar,
        role: 'owner',
        companyId: company.id,
      }
    })

    const token = await createSession(user.id)
    return reply.status(201).send({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      company: { id: company.id, name: company.name, slug: company.slug, plan: company.plan }
    })
  })
}

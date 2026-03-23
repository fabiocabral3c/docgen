import Fastify from 'fastify'
import cors from '@fastify/cors'
import fastifyStatic from '@fastify/static'
import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'

dotenv.config()

// Ensure uploads directory exists
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const app = Fastify({ logger: true })
const prisma = new PrismaClient()

app.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
})

// Serve uploaded PDFs
app.register(fastifyStatic, {
  root: path.resolve(process.env.UPLOAD_DIR || './uploads'),
  prefix: '/uploads/',
})

// Register routes
import companiesRoutes from './routes/companies'
import templatesRoutes from './routes/templates'
import formsRoutes from './routes/forms'
import documentsRoutes from './routes/documents'
import webhooksRoutes from './routes/webhooks'
import authRoutes from './routes/auth'
import usersRoutes from './routes/users'
import videosRoutes from './routes/videos'
import professionalsRoutes from './routes/professionals'
import proceduresRoutes from './routes/procedures'
import packagesRoutes from './routes/packages'
import patientsRoutes from './routes/patients'
import contractsRoutes from './routes/contracts'
import appointmentsRoutes from './routes/appointments'
import recordsRoutes from './routes/records'
import financialRoutes from './routes/financial'
import requirementsRoutes from './routes/requirements'
import adminRoutes, { adminSeedRoute } from './routes/admin'

app.register(authRoutes, { prefix: '/api' })
app.register(usersRoutes, { prefix: '/api' })
app.register(videosRoutes, { prefix: '/api' })
app.register(companiesRoutes, { prefix: '/api' })
app.register(templatesRoutes, { prefix: '/api' })
app.register(formsRoutes, { prefix: '/api' })
app.register(documentsRoutes, { prefix: '/api' })
app.register(webhooksRoutes, { prefix: '/api' })
app.register(professionalsRoutes, { prefix: '/api' })
app.register(proceduresRoutes, { prefix: '/api' })
app.register(packagesRoutes, { prefix: '/api' })
app.register(patientsRoutes, { prefix: '/api' })
app.register(contractsRoutes, { prefix: '/api' })
app.register(appointmentsRoutes, { prefix: '/api' })
app.register(recordsRoutes, { prefix: '/api' })
app.register(financialRoutes, { prefix: '/api' })
app.register(requirementsRoutes, { prefix: '/api' })
app.register(adminRoutes, { prefix: '/api' })
app.register(adminSeedRoute, { prefix: '/api' })

// Health check (both paths for compatibility)
app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))
app.get('/api/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))

const PORT = Number(process.env.PORT) || 3001

app.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  console.log(`Server running on http://localhost:${PORT}`)
})

export { prisma }

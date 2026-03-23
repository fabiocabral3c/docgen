import { FastifyInstance } from 'fastify'
import { prisma } from '../server'
import { v4 as uuidv4 } from 'uuid'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
}

function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}`
}

export default async function videosRoutes(app: FastifyInstance) {
  // List videos (public for authenticated users)
  app.get('/videos', { preHandler: requireAuth }, async (request, reply) => {
    const user = (request as any).user
    const videos = await prisma.trainingVideo.findMany({
      where: {
        OR: [
          { isGlobal: true },
          { companyId: user.companyId }
        ]
      },
      orderBy: [{ category: 'asc' }, { order: 'asc' }, { createdAt: 'desc' }]
    })

    return reply.send(videos)
  })

  // Get single video
  app.get('/videos/:id', { preHandler: requireAuth }, async (request, reply) => {
    const { id } = request.params as any
    const video = await prisma.trainingVideo.findUnique({ where: { id } })
    if (!video) return reply.status(404).send({ error: 'Vídeo não encontrado' })
    return reply.send(video)
  })

  // Create video (admin only)
  app.post('/videos', { preHandler: requireAdmin }, async (request, reply) => {
    const user = (request as any).user
    const { title, description, videoUrl, category, duration, order, isGlobal } = request.body as any

    const youtubeId = extractYouTubeId(videoUrl)
    const thumbnail = youtubeId ? getYouTubeThumbnail(youtubeId) : null
    const embedUrl = youtubeId ? getYouTubeEmbedUrl(youtubeId) : videoUrl

    const video = await prisma.trainingVideo.create({
      data: {
        id: uuidv4(),
        title,
        description,
        videoUrl: embedUrl,
        thumbnail,
        category: category || 'Geral',
        duration,
        order: order || 0,
        isGlobal: isGlobal !== false,
        companyId: isGlobal ? null : user.companyId,
      }
    })

    return reply.status(201).send(video)
  })

  // Update video
  app.put('/videos/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = request.params as any
    const { title, description, videoUrl, category, duration, order, isGlobal } = request.body as any

    const updateData: any = { title, description, category, duration, order, isGlobal }

    if (videoUrl) {
      const youtubeId = extractYouTubeId(videoUrl)
      updateData.thumbnail = youtubeId ? getYouTubeThumbnail(youtubeId) : null
      updateData.videoUrl = youtubeId ? getYouTubeEmbedUrl(youtubeId) : videoUrl
    }

    const video = await prisma.trainingVideo.update({ where: { id }, data: updateData })
    return reply.send(video)
  })

  // Delete video
  app.delete('/videos/:id', { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = request.params as any
    await prisma.trainingVideo.delete({ where: { id } })
    return reply.send({ ok: true })
  })

  // Seed demo videos
  app.post('/videos/seed', { preHandler: requireAdmin }, async (request, reply) => {
    const demoVideos = [
      {
        title: 'Como criar contratos com segurança jurídica',
        description: 'Aprenda os elementos essenciais que todo contrato de estética deve ter para proteger sua clínica e seus clientes.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        category: 'Contratos',
        duration: '12:35',
        order: 1,
        isGlobal: true,
      },
      {
        title: 'Termos de consentimento: o que não pode faltar',
        description: 'Cláusulas obrigatórias nos termos de consentimento para procedimentos estéticos segundo a legislação brasileira.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        category: 'Termos de Consentimento',
        duration: '18:20',
        order: 1,
        isGlobal: true,
      },
      {
        title: 'LGPD na clínica de estética: guia prático',
        description: 'Como adequar sua clínica à Lei Geral de Proteção de Dados ao coletar informações de clientes.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        category: 'LGPD',
        duration: '22:10',
        order: 1,
        isGlobal: true,
      },
      {
        title: 'Assinatura eletrônica: validade jurídica',
        description: 'Entenda a validade legal da assinatura eletrônica e como utilizá-la corretamente nos documentos da sua clínica.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        category: 'Assinatura Eletrônica',
        duration: '15:45',
        order: 1,
        isGlobal: true,
      },
      {
        title: 'Política de cancelamento e reembolso',
        description: 'Melhores práticas para estruturar políticas de cancelamento que protejam sua clínica de disputas.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
        category: 'Contratos',
        duration: '10:55',
        order: 2,
        isGlobal: true,
      },
    ]

    const created = []
    for (const v of demoVideos) {
      const video = await prisma.trainingVideo.create({
        data: { id: uuidv4(), ...v, companyId: null }
      })
      created.push(video)
    }

    return reply.status(201).send(created)
  })
}

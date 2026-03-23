import { useState, useEffect } from 'react'
import { Play, Plus, Trash2, X, Clock, Tag, Loader2 } from 'lucide-react'
import api from '../lib/api'
import { useAuth } from '../contexts/AuthContext'

interface TrainingVideo {
  id: string
  title: string
  description?: string
  videoUrl: string
  thumbnail?: string
  category?: string
  duration?: string
  order: number
  isGlobal: boolean
  companyId?: string
  createdAt: string
}

const categoryColors: Record<string, string> = {
  'Contratos': 'bg-blue-100 text-blue-700',
  'Termos de Consentimento': 'bg-purple-100 text-purple-700',
  'LGPD': 'bg-green-100 text-green-700',
  'Assinatura Eletrônica': 'bg-orange-100 text-orange-700',
  'Geral': 'bg-gray-100 text-gray-600',
}

function getCategoryColor(category: string): string {
  return categoryColors[category] || 'bg-pink-100 text-pink-700'
}

export default function Videos() {
  const { user } = useAuth()
  const [videos, setVideos] = useState<TrainingVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVideo, setSelectedVideo] = useState<TrainingVideo | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [seedLoading, setSeedLoading] = useState(false)

  // Add video form
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [newCategory, setNewCategory] = useState('Geral')
  const [newDuration, setNewDuration] = useState('')
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState('')

  const isAdmin = user && ['owner', 'admin'].includes(user.role)

  useEffect(() => {
    loadVideos()
  }, [])

  async function loadVideos() {
    try {
      const res = await api.get('/videos')
      setVideos(res.data)
    } catch (err) {
      console.error('Failed to load videos:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleSeed() {
    setSeedLoading(true)
    try {
      await api.post('/videos/seed')
      await loadVideos()
    } catch (err) {
      console.error('Failed to seed videos:', err)
    } finally {
      setSeedLoading(false)
    }
  }

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault()
    setAddError('')
    if (!newTitle.trim() || !newUrl.trim()) {
      setAddError('Título e URL são obrigatórios')
      return
    }
    setAddLoading(true)
    try {
      await api.post('/videos', {
        title: newTitle,
        description: newDescription,
        videoUrl: newUrl,
        category: newCategory,
        duration: newDuration,
        isGlobal: true,
      })
      await loadVideos()
      setShowAddModal(false)
      setNewTitle('')
      setNewDescription('')
      setNewUrl('')
      setNewCategory('Geral')
      setNewDuration('')
    } catch (err: any) {
      setAddError(err.response?.data?.error || 'Erro ao adicionar vídeo')
    } finally {
      setAddLoading(false)
    }
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    if (!confirm('Remover este vídeo?')) return
    try {
      await api.delete(`/videos/${id}`)
      setVideos(prev => prev.filter(v => v.id !== id))
    } catch (err) {
      console.error('Failed to delete video:', err)
    }
  }

  // Group videos by category
  const grouped = videos.reduce((acc, video) => {
    const cat = video.category || 'Geral'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(video)
    return acc
  }, {} as Record<string, TrainingVideo[]>)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Treinamentos</h1>
          <p className="text-gray-500 mt-1">Vídeos educativos sobre documentação jurídica para clínicas</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && videos.length === 0 && (
            <button
              onClick={handleSeed}
              disabled={seedLoading}
              className="flex items-center gap-2 px-4 py-2 bg-pink-50 text-pink-700 border border-pink-200 rounded-xl hover:bg-pink-100 transition-colors text-sm font-medium disabled:opacity-50"
            >
              {seedLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Carregar Vídeos Demo
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-xl hover:from-pink-600 hover:to-rose-700 transition-all text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Adicionar Vídeo
            </button>
          )}
        </div>
      </div>

      {videos.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 bg-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Play className="w-10 h-10 text-pink-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Nenhum vídeo disponível</h3>
          <p className="text-gray-400 text-sm mb-6">
            {isAdmin
              ? 'Carregue os vídeos demo ou adicione novos conteúdos.'
              : 'Aguarde novos treinamentos serem adicionados.'}
          </p>
          {isAdmin && (
            <button
              onClick={handleSeed}
              disabled={seedLoading}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-xl hover:from-pink-600 hover:to-rose-700 transition-all font-medium disabled:opacity-50"
            >
              {seedLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Carregar Vídeos Demo
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(grouped).map(([category, categoryVideos]) => (
            <div key={category}>
              <div className="flex items-center gap-3 mb-4">
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getCategoryColor(category)}`}>
                  {category}
                </span>
                <span className="text-sm text-gray-400">{categoryVideos.length} {categoryVideos.length === 1 ? 'vídeo' : 'vídeos'}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryVideos.map(video => (
                  <div
                    key={video.id}
                    onClick={() => setSelectedVideo(video)}
                    className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-pink-200 transition-all duration-200 cursor-pointer group overflow-hidden"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-video bg-gray-100 overflow-hidden">
                      {video.thumbnail ? (
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-rose-100">
                          <Play className="w-10 h-10 text-pink-400" />
                        </div>
                      )}
                      {/* Play overlay */}
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                          <Play className="w-5 h-5 text-pink-600 ml-0.5" fill="currentColor" />
                        </div>
                      </div>
                      {/* Duration badge */}
                      {video.duration && (
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {video.duration}
                        </div>
                      )}
                      {/* Delete button for admins */}
                      {isAdmin && (
                        <button
                          onClick={(e) => handleDelete(video.id, e)}
                          className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-gray-800 leading-snug line-clamp-2 group-hover:text-pink-600 transition-colors">
                          {video.title}
                        </h3>
                      </div>
                      {video.description && (
                        <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">
                          {video.description}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryColor(category)}`}>
                          <Tag className="w-2.5 h-2.5" />
                          {category}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Video Player Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-start justify-between p-5 border-b border-gray-100">
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryColor(selectedVideo.category || 'Geral')}`}>
                    {selectedVideo.category || 'Geral'}
                  </span>
                  {selectedVideo.duration && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {selectedVideo.duration}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-gray-900 leading-snug">{selectedVideo.title}</h2>
              </div>
              <button
                onClick={() => setSelectedVideo(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 transition-colors flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video iframe */}
            <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
              <iframe
                src={selectedVideo.videoUrl + '?autoplay=1&rel=0'}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={selectedVideo.title}
              />
            </div>

            {/* Description */}
            {selectedVideo.description && (
              <div className="p-5 border-t border-gray-50">
                <p className="text-sm text-gray-600 leading-relaxed">{selectedVideo.description}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Video Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Adicionar Vídeo</h2>
              <button
                onClick={() => { setShowAddModal(false); setAddError('') }}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVideo} className="p-6 space-y-4">
              {addError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
                  {addError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300"
                  placeholder="Título do vídeo"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL do YouTube *</label>
                <input
                  type="text"
                  value={newUrl}
                  onChange={e => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300"
                  placeholder="https://youtube.com/watch?v=..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300 resize-none"
                  rows={3}
                  placeholder="Breve descrição do conteúdo..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                  <select
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300"
                  >
                    <option>Geral</option>
                    <option>Contratos</option>
                    <option>Termos de Consentimento</option>
                    <option>LGPD</option>
                    <option>Assinatura Eletrônica</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duração</label>
                  <input
                    type="text"
                    value={newDuration}
                    onChange={e => setNewDuration(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300"
                    placeholder="Ex: 12:35"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setAddError('') }}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-lg hover:from-pink-600 hover:to-rose-700 transition-all font-medium text-sm disabled:opacity-50"
                >
                  {addLoading ? 'Adicionando...' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

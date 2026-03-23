import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Edit2,
  Trash2,
  Link2,
  Sparkles,
  FileText,
  Building2,
  ChevronRight,
} from 'lucide-react'
import { templatesApi, formsApi, type Template } from '../lib/api'
import { formatDate } from '../lib/utils'

export default function Templates() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateFormModal, setShowCreateFormModal] = useState<Template | null>(null)
  const [formRecipientName, setFormRecipientName] = useState('')
  const [formRecipientEmail, setFormRecipientEmail] = useState('')
  const [createdLink, setCreatedLink] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const tplList = await templatesApi.list()
      setTemplates(tplList)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleSeed() {
    setActionLoading(true)
    try {
      await templatesApi.seed()
      await loadData()
    } catch (err) {
      setError('Erro ao criar template demo')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este template?')) return
    try {
      await templatesApi.delete(id)
      setTemplates(prev => prev.filter(t => t.id !== id))
    } catch (err) {
      setError('Erro ao excluir template')
    }
  }

  async function handleCreateFormLink() {
    if (!showCreateFormModal) return
    setActionLoading(true)
    try {
      const formLink = await formsApi.create({
        templateId: showCreateFormModal.id,
        recipientName: formRecipientName || undefined,
        recipientEmail: formRecipientEmail || undefined,
      })
      const link = `${window.location.origin}/form/${formLink.token}`
      setCreatedLink(link)
    } catch (err) {
      setError('Erro ao criar link de formulário')
    } finally {
      setActionLoading(false)
    }
  }

  function closeModal() {
    setShowCreateFormModal(null)
    setFormRecipientName('')
    setFormRecipientEmail('')
    setCreatedLink(null)
    setError(null)
  }

  function openCreateFormModal(template: Template) {
    setShowCreateFormModal(template)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Templates</h1>
          <p className="text-gray-500 mt-1">Gerencie seus modelos de documentos</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSeed}
            disabled={actionLoading}
            className="btn-secondary text-primary-600 border-primary-200"
          >
            <Sparkles className="w-4 h-4" />
            {actionLoading ? 'Criando...' : 'Contrato Demo'}
          </button>
          <button onClick={() => navigate('/templates/new')} className="btn-primary">
            <Plus className="w-4 h-4" />
            Novo Template
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
          <button className="ml-2 underline" onClick={() => setError(null)}>fechar</button>
        </div>
      )}

      {/* Templates Grid */}
      {templates.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-700">Nenhum template criado</h3>
          <p className="text-gray-400 mt-2 mb-6">
            Comece criando um template ou use o botão "Seed Demo" para criar um contrato de exemplo.
          </p>
          <button onClick={() => navigate('/templates/new')} className="btn-primary mx-auto">
            <Plus className="w-4 h-4" />
            Criar template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map(template => {
            let varCount = 0
            try {
              varCount = JSON.parse(template.variables || '[]').length
            } catch {}

            const isGlobal = template.isGlobal
            return (
              <div key={template.id} className={`card p-5 flex flex-col ${isGlobal ? 'border-indigo-100 bg-indigo-50/30' : ''}`}>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900 text-base leading-tight">
                      {template.name}
                    </h3>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {isGlobal && (
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
                          DocGen
                        </span>
                      )}
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {varCount} var.
                      </span>
                    </div>
                  </div>

                  {template.description && (
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{template.description}</p>
                  )}

                  {isGlobal ? (
                    <div className="flex items-center gap-1.5 text-xs text-indigo-500">
                      <Sparkles className="w-3 h-3" />
                      <span>Template padrão por especialistas</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Building2 className="w-3 h-3" />
                      <span className="truncate">{template.company?.name || 'Sua clínica'}</span>
                    </div>
                  )}

                  <p className="text-xs text-gray-400 mt-1">
                    Criado em {formatDate(template.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => openCreateFormModal(template)}
                    className="flex-1 btn-primary text-xs py-1.5"
                  >
                    <Link2 className="w-3 h-3" />
                    Criar link
                  </button>
                  {!isGlobal && (
                    <>
                      <button
                        onClick={() => navigate(`/templates/${template.id}/edit`)}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(template.id)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create Form Link Modal */}
      {showCreateFormModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Criar Link de Formulário</h2>
              <p className="text-sm text-gray-500 mt-1">
                Template: <strong>{showCreateFormModal.name}</strong>
              </p>
            </div>

            <div className="p-6 space-y-4">
              {createdLink ? (
                <div className="space-y-3">
                  <p className="text-sm text-green-700 font-medium">
                    Link criado com sucesso!
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={createdLink}
                      className="input text-xs bg-gray-50"
                    />
                    <button
                      onClick={() => navigator.clipboard.writeText(createdLink)}
                      className="btn-secondary text-xs px-3 py-2 flex-shrink-0"
                    >
                      Copiar
                    </button>
                  </div>
                  <a
                    href={createdLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-primary-600 text-sm hover:underline"
                  >
                    Abrir formulário
                    <ChevronRight className="w-3 h-3" />
                  </a>
                </div>
              ) : (
                <>
                  <div>
                    <label className="label">Nome do Destinatário (opcional)</label>
                    <input
                      type="text"
                      value={formRecipientName}
                      onChange={e => setFormRecipientName(e.target.value)}
                      className="input"
                      placeholder="Nome completo"
                    />
                  </div>

                  <div>
                    <label className="label">E-mail do Destinatário (opcional)</label>
                    <input
                      type="email"
                      value={formRecipientEmail}
                      onChange={e => setFormRecipientEmail(e.target.value)}
                      className="input"
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal} className="btn-secondary">
                {createdLink ? 'Fechar' : 'Cancelar'}
              </button>
              {!createdLink && (
                <button
                  onClick={handleCreateFormLink}
                  disabled={actionLoading}
                  className="btn-primary"
                >
                  {actionLoading ? 'Criando...' : 'Criar Link'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

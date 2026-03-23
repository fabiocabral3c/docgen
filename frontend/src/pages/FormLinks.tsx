import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Copy,
  Check,
  XCircle,
  ExternalLink,
  Link2,
  Clock,
  Eye,
} from 'lucide-react'
import { formsApi, templatesApi, type FormLink, type Template } from '../lib/api'
import { formatDate, formatDateTime, statusLabel } from '../lib/utils'

const statusClasses: Record<string, string> = {
  pending: 'badge-pending',
  filled: 'badge-filled',
  signed: 'badge-signed',
  cancelled: 'badge-cancelled',
}

export default function FormLinks() {
  const navigate = useNavigate()
  const [formLinks, setFormLinks] = useState<FormLink[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  // Form state
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [createdLink, setCreatedLink] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [forms, tpls] = await Promise.all([formsApi.list(), templatesApi.list()])
      setFormLinks(forms)
      setTemplates(tpls)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!selectedTemplateId) {
      setError('Selecione um template')
      return
    }
    setActionLoading(true)
    setError(null)
    try {
      const formLink = await formsApi.create({
        templateId: selectedTemplateId,
        recipientName: recipientName || undefined,
        recipientEmail: recipientEmail || undefined,
      })
      const link = `${window.location.origin}/form/${formLink.token}`
      setCreatedLink(link)
      await loadData()
    } catch (err) {
      setError('Erro ao criar formulário')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleCancel(id: string) {
    if (!confirm('Cancelar este formulário?')) return
    try {
      await formsApi.cancel(id)
      setFormLinks(prev =>
        prev.map(f => (f.id === id ? { ...f, status: 'cancelled' as const } : f))
      )
    } catch (err) {
      setError('Erro ao cancelar formulário')
    }
  }

  async function handleCopy(token: string, id: string) {
    const link = `${window.location.origin}/form/${token}`
    await navigator.clipboard.writeText(link)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  function closeModal() {
    setShowModal(false)
    setCreatedLink(null)
    setRecipientName('')
    setRecipientEmail('')
    setSelectedTemplateId('')
    setError(null)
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
          <h1 className="text-2xl font-bold text-gray-900">Formulários</h1>
          <p className="text-gray-500 mt-1">Gerencie os links de formulário enviados</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Novo Formulário
        </button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex justify-between">
          {error}
          <button className="underline" onClick={() => setError(null)}>fechar</button>
        </div>
      )}

      {/* Table */}
      {formLinks.length === 0 ? (
        <div className="card p-12 text-center">
          <Link2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-700">Nenhum formulário criado</h3>
          <p className="text-gray-400 mt-2 mb-6">
            Crie um link de formulário para compartilhar com pacientes.
          </p>
          <button onClick={() => setShowModal(true)} className="btn-primary mx-auto">
            <Plus className="w-4 h-4" />
            Criar formulário
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Destinatário</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Template</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Criado em</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Expira em</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Ações</th>
              </tr>
            </thead>
            <tbody>
              {formLinks.map(form => (
                <tr key={form.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">
                      {form.recipientName || <span className="text-gray-400 italic">Não informado</span>}
                    </div>
                    {form.recipientEmail && (
                      <div className="text-xs text-gray-400">{form.recipientEmail}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">
                    {form.template?.name || '–'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={statusClasses[form.status] || 'badge bg-gray-100 text-gray-600'}>
                      {statusLabel(form.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {formatDateTime(form.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(form.expiresAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {form.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleCopy(form.token, form.id)}
                            title="Copiar link"
                            className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                          >
                            {copiedId === form.id ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <a
                            href={`/form/${form.token}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir formulário"
                            className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleCancel(form.id)}
                            title="Cancelar"
                            className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {form.document && (
                        <button
                          onClick={() => navigate(`/documents/${form.document!.id}/view`)}
                          title="Ver Documento"
                          className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      {form.document?.zapSignUrl && (
                        <a
                          href={form.document.zapSignUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Ver assinatura ZapSign"
                          className="text-xs text-primary-600 hover:underline flex items-center gap-1"
                        >
                          ZapSign
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Novo Link de Formulário</h2>
              <p className="text-sm text-gray-500 mt-1">
                O link será válido por 7 dias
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
                      className="btn-secondary text-xs px-3 flex-shrink-0"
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
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ) : (
                <>
                  <div>
                    <label className="label">Template *</label>
                    <select
                      value={selectedTemplateId}
                      onChange={e => setSelectedTemplateId(e.target.value)}
                      className="input"
                    >
                      <option value="">Selecione um template...</option>
                      {templates.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.isGlobal ? '[DocGen] ' : ''}{t.name}
                        </option>
                      ))}
                    </select>
                    {templates.length === 0 && (
                      <p className="text-xs text-red-500 mt-1">
                        Nenhum template encontrado
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="label">Nome do Destinatário (opcional)</label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={e => setRecipientName(e.target.value)}
                      className="input"
                      placeholder="Nome completo do paciente"
                    />
                  </div>

                  <div>
                    <label className="label">E-mail do Destinatário (opcional)</label>
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={e => setRecipientEmail(e.target.value)}
                      className="input"
                      placeholder="email@exemplo.com"
                    />
                  </div>

                  {error && (
                    <p className="text-sm text-red-600">{error}</p>
                  )}
                </>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal} className="btn-secondary">
                {createdLink ? 'Fechar' : 'Cancelar'}
              </button>
              {!createdLink && (
                <button
                  onClick={handleCreate}
                  disabled={actionLoading || !selectedTemplateId}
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

import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, CreditCard, XCircle, Plus, X, CheckCircle, Clock, AlertCircle, FileText, Send, Copy, ExternalLink } from 'lucide-react'
import { contractsApi, Contract, ContractDocument } from '../../lib/api'
import { cn, formatDate, formatDateTime } from '../../lib/utils'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
  paused: 'bg-orange-100 text-orange-700',
  pending: 'bg-gray-100 text-gray-600',
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-green-100 text-green-700',
  sent: 'bg-yellow-100 text-yellow-700',
  filled: 'bg-blue-100 text-blue-700',
  signed: 'bg-green-100 text-green-700',
}

const SESSION_ICON: Record<string, typeof CheckCircle> = {
  completed: CheckCircle,
  scheduled: Calendar,
  pending: Clock,
  cancelled: XCircle,
}

const DOC_TYPE_BADGE: Record<string, string> = {
  contract: 'bg-purple-100 text-purple-700',
  consent: 'bg-blue-100 text-blue-700',
  anamnesis: 'bg-teal-100 text-teal-700',
  other: 'bg-gray-100 text-gray-600',
}

const DOC_TYPE_LABEL: Record<string, string> = {
  contract: 'Contrato',
  consent: 'Consentimento',
  anamnesis: 'Anamnese',
  other: 'Outro',
}

export default function ContractDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = user && ['owner', 'admin'].includes(user.role)
  const [contract, setContract] = useState<Contract | null>(null)
  const [contractDocs, setContractDocs] = useState<ContractDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [showPayment, setShowPayment] = useState(false)
  const [paymentForm, setPaymentForm] = useState({ amount: 0, method: 'pix', dueDate: '', notes: '' })
  const [sendingDoc, setSendingDoc] = useState<string | null>(null)
  const [sendingAll, setSendingAll] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const [data, docs] = await Promise.all([
        contractsApi.get(id),
        contractsApi.contractDocuments(id),
      ])
      setContract(data)
      setContractDocs(docs)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [id])

  useEffect(() => { load() }, [load])

  async function addPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!id) return
    try {
      await contractsApi.addPayment(id, paymentForm)
      setShowPayment(false)
      setPaymentForm({ amount: 0, method: 'pix', dueDate: '', notes: '' })
      load()
    } catch { alert('Erro ao registrar pagamento') }
  }

  async function cancelContract() {
    if (!id || !confirm('Cancelar contrato? Todas as sessoes pendentes serao canceladas.')) return
    try {
      await contractsApi.cancel(id)
      load()
    } catch { alert('Erro ao cancelar') }
  }

  async function handleSendDocument(docId: string) {
    if (!id) return
    try {
      setSendingDoc(docId)
      await contractsApi.sendDocument(id, docId)
      load()
    } catch { alert('Erro ao enviar documento') }
    finally { setSendingDoc(null) }
  }

  async function handleSendAll() {
    if (!id) return
    try {
      setSendingAll(true)
      await contractsApi.sendAllDocuments(id)
      load()
    } catch { alert('Erro ao enviar documentos') }
    finally { setSendingAll(false) }
  }

  function copyFormLink(token: string, docId: string) {
    const url = `${window.location.origin}/form/${token}`
    navigator.clipboard.writeText(url)
    setCopiedId(docId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
  if (!contract) return <div className="p-8 text-center text-red-500">Contrato nao encontrado</div>

  const paidPct = contract.totalAmount > 0 ? Math.round((contract.paidAmount / contract.totalAmount) * 100) : 0
  const sessions = contract.sessions || []
  const completedSessions = sessions.filter(s => s.status === 'completed').length
  const pendingDocs = contractDocs.filter(d => d.status === 'pending')

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <button onClick={() => navigate('/contracts')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      {/* Header */}
      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{contract.patient?.name}</h1>
            <p className="text-sm text-gray-500">
              {contract.package?.name || 'Servicos Avulsos'} - {formatDate(contract.createdAt)}
            </p>
            {contract.professional && (
              <p className="text-sm text-pink-600 font-medium mt-1">
                Profissional: {contract.professional.name}{contract.professional.specialty ? ` (${contract.professional.specialty})` : ''}
              </p>
            )}
          </div>
          <span className={cn('px-3 py-1 text-sm rounded-full font-medium', STATUS_BADGE[contract.status] || 'bg-gray-100 text-gray-600')}>{contract.status}</span>
        </div>
        <div className="flex items-center gap-4 mb-3">
          <span className="text-2xl font-bold text-gray-900">{fmt(contract.totalAmount)}</span>
          <span className="text-sm text-gray-500">|</span>
          <span className="text-sm text-gray-500">Pago: {fmt(contract.paidAmount)} ({paidPct}%)</span>
          <span className="text-sm text-gray-500">|</span>
          <span className="text-sm text-gray-500">Sessoes: {completedSessions}/{sessions.length}</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-pink-500 rounded-full transition-all" style={{ width: `${paidPct}%` }} />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Sessions */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Sessoes</h2>
          <div className="space-y-2">
            {sessions.map(s => {
              const Icon = SESSION_ICON[s.status] || AlertCircle
              const procName = s.contractItem?.procedure?.name || 'Sessao'
              return (
                <div key={s.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className={cn('w-5 h-5', s.status === 'completed' ? 'text-green-500' : s.status === 'scheduled' ? 'text-blue-500' : s.status === 'cancelled' ? 'text-red-400' : 'text-gray-400')} />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{procName} #{s.sessionNumber}</p>
                      {s.appointment && (
                        <p className="text-xs text-gray-500">{formatDateTime(s.appointment.scheduledAt)} - {s.appointment.professional?.name}</p>
                      )}
                    </div>
                  </div>
                  {s.status === 'pending' && contract.status === 'active' && (
                    <button
                      onClick={() => {
                        const params = new URLSearchParams({ contractSessionId: s.id, patientId: contract.patientId })
                        if (contract.professionalId) params.set('professionalId', contract.professionalId)
                        navigate(`/schedule?${params.toString()}`)
                      }}
                      className="flex items-center gap-1 text-xs text-pink-600 hover:text-pink-700 font-medium"
                    >
                      <Calendar className="w-3.5 h-3.5" /> Agendar
                    </button>
                  )}
                  {s.status !== 'pending' && (
                    <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[s.status] || 'bg-gray-100 text-gray-600')}>{s.status}</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Payments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Pagamentos</h2>
            <button onClick={() => setShowPayment(true)} className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium">
              <Plus className="w-4 h-4" /> Registrar
            </button>
          </div>

          {showPayment && (
            <form onSubmit={addPayment} className="bg-pink-50 rounded-lg p-4 mb-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step={0.01} required value={paymentForm.amount || ''} onChange={e => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} placeholder="Valor" className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
                <select value={paymentForm.method} onChange={e => setPaymentForm({ ...paymentForm, method: e.target.value })} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
                  <option value="pix">PIX</option>
                  <option value="credit_card">Cartao</option>
                  <option value="cash">Dinheiro</option>
                  <option value="boleto">Boleto</option>
                </select>
              </div>
              <input type="date" value={paymentForm.dueDate} onChange={e => setPaymentForm({ ...paymentForm, dueDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowPayment(false)} className="px-3 py-1.5 text-sm text-gray-500"><X className="w-4 h-4 inline" /></button>
                <button type="submit" className="px-3 py-1.5 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700">Salvar</button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {(contract.payments || []).map(p => (
              <div key={p.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CreditCard className={cn('w-5 h-5', p.status === 'confirmed' ? 'text-green-500' : p.status === 'refunded' ? 'text-red-400' : 'text-gray-400')} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{fmt(p.amount)}</p>
                    <p className="text-xs text-gray-500">{p.method} - {p.dueDate ? formatDate(p.dueDate) : formatDate(p.createdAt)}</p>
                  </div>
                </div>
                <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[p.status] || 'bg-gray-100 text-gray-600')}>{p.status}</span>
              </div>
            ))}
            {(contract.payments || []).length === 0 && <p className="text-center text-gray-400 py-4 text-sm">Nenhum pagamento registrado</p>}
          </div>
        </div>
      </div>

      {/* Documents */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Documentos</h2>
          {pendingDocs.length > 0 && contract.status === 'active' && (
            <button
              onClick={handleSendAll}
              disabled={sendingAll}
              className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> {sendingAll ? 'Enviando...' : 'Enviar Todos'}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {contractDocs.length === 0 && (
            <p className="text-center text-gray-400 py-4 text-sm">Nenhum documento configurado</p>
          )}
          {contractDocs.map(doc => {
            const templateName = doc.requirement?.template?.name || doc.requirement?.label || 'Documento'
            const docType = doc.requirement?.documentType || 'other'
            const formLink = doc.formLink as any

            return (
              <div key={doc.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className={cn('w-5 h-5', doc.status === 'signed' ? 'text-green-500' : doc.status === 'sent' || doc.status === 'filled' ? 'text-blue-500' : 'text-gray-400')} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{templateName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={cn('px-1.5 py-0.5 text-[10px] rounded font-medium', DOC_TYPE_BADGE[docType] || DOC_TYPE_BADGE.other)}>
                        {DOC_TYPE_LABEL[docType] || docType}
                      </span>
                      <span className={cn('px-1.5 py-0.5 text-[10px] rounded font-medium', STATUS_BADGE[doc.status] || 'bg-gray-100 text-gray-600')}>
                        {doc.status}
                      </span>
                      {doc.sentAt && (
                        <span className="text-[10px] text-gray-400">Enviado {formatDate(doc.sentAt)}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {doc.status === 'pending' && contract.status === 'active' && (
                    <button
                      onClick={() => handleSendDocument(doc.id)}
                      disabled={sendingDoc === doc.id}
                      className="flex items-center gap-1 text-xs text-pink-600 hover:text-pink-700 font-medium disabled:opacity-50 px-2 py-1 rounded hover:bg-pink-50"
                    >
                      <Send className="w-3.5 h-3.5" /> {sendingDoc === doc.id ? 'Enviando...' : 'Enviar'}
                    </button>
                  )}
                  {formLink?.token && (
                    <button
                      onClick={() => copyFormLink(formLink.token, doc.id)}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 font-medium px-2 py-1 rounded hover:bg-gray-50"
                      title="Copiar link do formulario"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedId === doc.id ? 'Copiado!' : 'Copiar Link'}
                    </button>
                  )}
                  {formLink?.document?.zapSignUrl && (
                    <a
                      href={formLink.document.zapSignUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium px-2 py-1 rounded hover:bg-indigo-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> ZapSign
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Cancel */}
      {isAdmin && contract.status === 'active' && (
        <div className="mt-8 pt-6 border-t">
          <button onClick={cancelContract} className="flex items-center gap-2 text-sm text-red-500 hover:text-red-700 font-medium">
            <XCircle className="w-4 h-4" /> Cancelar Contrato
          </button>
        </div>
      )}
    </div>
  )
}

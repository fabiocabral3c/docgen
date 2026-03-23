import { useState, useEffect, useCallback } from 'react'
import { Search, Plus, Edit2, Trash2, X, Clock, DollarSign, FileText, Video } from 'lucide-react'
import { proceduresApi, requirementsApi, templatesApi, Procedure, DocumentRequirement, Orientation, Template } from '../../lib/api'
import { cn } from '../../lib/utils'

const CATEGORY_COLORS: Record<string, string> = {
  'Facial': 'bg-purple-100 text-purple-700',
  'Corporal': 'bg-blue-100 text-blue-700',
  'Capilar': 'bg-amber-100 text-amber-700',
  'Laser': 'bg-red-100 text-red-700',
  'Injetável': 'bg-green-100 text-green-700',
}

function getCategoryColor(cat?: string | null) {
  if (!cat) return 'bg-gray-100 text-gray-600'
  return CATEGORY_COLORS[cat] || 'bg-gray-100 text-gray-600'
}

const DOC_TYPE_LABELS: Record<string, string> = {
  contract: 'Contrato',
  consent: 'Consentimento',
  anamnesis: 'Anamnese',
  other: 'Outro',
}

const TRIGGER_LABELS: Record<string, string> = {
  contract_created: 'Ao criar contrato',
  appointment_scheduled: 'Ao agendar consulta',
  appointment_completed: 'Ao concluir consulta',
}

const ORIENTATION_TYPE_LABELS: Record<string, string> = {
  pre: 'Pré',
  post: 'Pós',
}

export default function Procedures() {
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Procedure | null>(null)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'dados' | 'documentos' | 'orientacoes'>('dados')
  const [form, setForm] = useState({
    name: '', category: '', durationMinutes: 60, price: 0, description: '',
  })

  // Requirements state
  const [requirements, setRequirements] = useState<DocumentRequirement[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [showReqForm, setShowReqForm] = useState(false)
  const [reqForm, setReqForm] = useState({
    templateId: '', documentType: 'contract', label: '', triggerOn: 'contract_created', isRequired: true,
  })

  // Orientations state
  const [orientations, setOrientations] = useState<Orientation[]>([])
  const [showOrForm, setShowOrForm] = useState(false)
  const [orForm, setOrForm] = useState({
    type: 'post', title: '', content: '', videoUrl: '', order: 0,
  })

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await proceduresApi.list()
      setProcedures(data)
    } catch { setError('Erro ao carregar procedimentos') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = procedures.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(search.toLowerCase())
  )

  function openCreate() {
    setEditing(null)
    setForm({ name: '', category: '', durationMinutes: 60, price: 0, description: '' })
    setActiveTab('dados')
    setRequirements([])
    setOrientations([])
    setShowReqForm(false)
    setShowOrForm(false)
    setShowModal(true)
  }

  async function openEdit(p: Procedure) {
    setEditing(p)
    setForm({
      name: p.name,
      category: p.category || '',
      durationMinutes: p.durationMinutes,
      price: p.price,
      description: p.description || '',
    })
    setActiveTab('dados')
    setShowReqForm(false)
    setShowOrForm(false)
    setShowModal(true)
    // Load requirements, orientations, and templates
    try {
      const [reqs, ors, tmps] = await Promise.all([
        requirementsApi.listForProcedure(p.id),
        requirementsApi.listOrientationsForProcedure(p.id),
        templatesApi.list(),
      ])
      setRequirements(reqs)
      setOrientations(ors)
      setTemplates(tmps)
    } catch { /* ignore */ }
  }

  async function handleTabChange(tab: 'dados' | 'documentos' | 'orientacoes') {
    setActiveTab(tab)
    if (editing && tab === 'documentos' && templates.length === 0) {
      try {
        const tmps = await templatesApi.list()
        setTemplates(tmps)
      } catch { /* ignore */ }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editing) {
        await proceduresApi.update(editing.id, form)
      } else {
        await proceduresApi.create(form)
      }
      setShowModal(false)
      load()
    } catch { setError('Erro ao salvar') }
  }

  async function handleDelete(p: Procedure) {
    if (!confirm(`Desativar "${p.name}"?`)) return
    try {
      await proceduresApi.delete(p.id)
      load()
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Erro ao desativar')
    }
  }

  async function handleAddRequirement(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    try {
      const req = await requirementsApi.addToProcedure(editing.id, {
        templateId: reqForm.templateId,
        documentType: reqForm.documentType,
        label: reqForm.label || undefined,
        triggerOn: reqForm.triggerOn,
        isRequired: reqForm.isRequired,
      })
      setRequirements(prev => [...prev, req])
      setShowReqForm(false)
      setReqForm({ templateId: '', documentType: 'contract', label: '', triggerOn: 'contract_created', isRequired: true })
    } catch { alert('Erro ao adicionar documento') }
  }

  async function handleDeleteRequirement(id: string) {
    try {
      await requirementsApi.delete(id)
      setRequirements(prev => prev.filter(r => r.id !== id))
    } catch { alert('Erro ao remover documento') }
  }

  async function handleAddOrientation(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    try {
      const or = await requirementsApi.addOrientationToProcedure(editing.id, {
        type: orForm.type,
        title: orForm.title,
        content: orForm.content,
        videoUrl: orForm.videoUrl || undefined,
        order: orForm.order,
      })
      setOrientations(prev => [...prev, or])
      setShowOrForm(false)
      setOrForm({ type: 'post', title: '', content: '', videoUrl: '', order: 0 })
    } catch { alert('Erro ao adicionar orientacao') }
  }

  async function handleDeleteOrientation(id: string) {
    try {
      await requirementsApi.deleteOrientation(id)
      setOrientations(prev => prev.filter(o => o.id !== id))
    } catch { alert('Erro ao remover orientacao') }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
  if (error && !procedures.length) return <div className="p-8 text-center text-red-500">{error}</div>

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Procedimentos</h1>
          <p className="text-sm text-gray-500 mt-1">{procedures.length} procedimentos cadastrados</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition-colors text-sm font-medium">
          <Plus className="w-4 h-4" /> Novo Procedimento
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder="Buscar por nome ou categoria..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Procedimento</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Categoria</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Duracao</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Preco</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{p.name}</p>
                  {p.description && <p className="text-xs text-gray-400 truncate max-w-xs">{p.description}</p>}
                </td>
                <td className="px-4 py-3">
                  <span className={cn('inline-block px-2 py-0.5 text-xs rounded-full font-medium', getCategoryColor(p.category))}>{p.category || 'Geral'}</span>
                </td>
                <td className="px-4 py-3"><div className="flex items-center gap-1 text-gray-600"><Clock className="w-3.5 h-3.5" />{p.durationMinutes} min</div></td>
                <td className="px-4 py-3"><div className="flex items-center gap-1 text-gray-900 font-medium"><DollarSign className="w-3.5 h-3.5 text-green-600" />{fmt(p.price)}</div></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 inline-block"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(p)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 inline-block ml-1"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum procedimento encontrado</p>}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b shrink-0">
              <h2 className="text-lg font-semibold">{editing ? 'Editar Procedimento' : 'Novo Procedimento'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5" /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b shrink-0">
              {(['dados', 'documentos', 'orientacoes'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => handleTabChange(tab)}
                  disabled={!editing && tab !== 'dados'}
                  className={cn(
                    'px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                    activeTab === tab
                      ? 'border-pink-500 text-pink-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700',
                    !editing && tab !== 'dados' && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  {tab === 'dados' ? 'Dados' : tab === 'documentos' ? 'Documentos Requeridos' : 'Orientacoes'}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 p-5">
              {/* Tab: Dados */}
              {activeTab === 'dados' && (
                <form onSubmit={handleSubmit} className="space-y-4" id="procedure-form">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                    <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                    <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Ex: Facial, Corporal, Laser..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Duracao (min) *</label>
                      <input required type="number" min={5} value={form.durationMinutes} onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Preco (R$) *</label>
                      <input required type="number" min={0} step={0.01} value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descricao</label>
                    <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                    <button type="submit" className="px-4 py-2 text-sm text-white rounded-lg font-medium bg-pink-600 hover:bg-pink-700">Salvar</button>
                  </div>
                </form>
              )}

              {/* Tab: Documentos Requeridos */}
              {activeTab === 'documentos' && editing && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Documentos enviados automaticamente ao criar um contrato para este procedimento.</p>
                    <button onClick={() => setShowReqForm(v => !v)} className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium whitespace-nowrap">
                      <Plus className="w-4 h-4" /> Adicionar documento
                    </button>
                  </div>

                  {showReqForm && (
                    <form onSubmit={handleAddRequirement} className="bg-pink-50 rounded-lg p-4 space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Template *</label>
                        <select required value={reqForm.templateId} onChange={e => setReqForm({ ...reqForm, templateId: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
                          <option value="">Selecionar template...</option>
                          {templates.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.isGlobal ? '[DocGen] ' : ''}{t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de documento</label>
                          <select value={reqForm.documentType} onChange={e => setReqForm({ ...reqForm, documentType: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
                            <option value="contract">Contrato</option>
                            <option value="consent">Consentimento</option>
                            <option value="anamnesis">Anamnese</option>
                            <option value="other">Outro</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Gatilho</label>
                          <select value={reqForm.triggerOn} onChange={e => setReqForm({ ...reqForm, triggerOn: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
                            <option value="contract_created">Ao criar contrato</option>
                            <option value="appointment_scheduled">Ao agendar consulta</option>
                            <option value="appointment_completed">Ao concluir consulta</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Label (opcional)</label>
                        <input value={reqForm.label} onChange={e => setReqForm({ ...reqForm, label: e.target.value })} placeholder="Ex: Termo de Consentimento" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" id="isRequired" checked={reqForm.isRequired} onChange={e => setReqForm({ ...reqForm, isRequired: e.target.checked })} className="rounded" />
                        <label htmlFor="isRequired" className="text-sm text-gray-700">Obrigatorio</label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowReqForm(false)} className="px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-lg">Cancelar</button>
                        <button type="submit" className="px-3 py-1.5 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700">Salvar</button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    {requirements.map(req => (
                      <div key={req.id} className="flex items-center justify-between bg-white border rounded-lg px-4 py-3">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{req.label || req.template?.name || 'Documento'}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">{DOC_TYPE_LABELS[req.documentType] || req.documentType}</span>
                              <span className="text-xs text-gray-400">{TRIGGER_LABELS[req.triggerOn] || req.triggerOn}</span>
                              {req.isRequired && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Obrigatorio</span>}
                            </div>
                          </div>
                        </div>
                        <button onClick={() => handleDeleteRequirement(req.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                    {requirements.length === 0 && !showReqForm && (
                      <p className="text-center text-gray-400 py-8 text-sm">Nenhum documento requerido cadastrado</p>
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Orientacoes */}
              {activeTab === 'orientacoes' && editing && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Instrucoes pre e pos procedimento para o paciente.</p>
                    <button onClick={() => setShowOrForm(v => !v)} className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium whitespace-nowrap">
                      <Plus className="w-4 h-4" /> Adicionar orientacao
                    </button>
                  </div>

                  {showOrForm && (
                    <form onSubmit={handleAddOrientation} className="bg-pink-50 rounded-lg p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Tipo *</label>
                          <select value={orForm.type} onChange={e => setOrForm({ ...orForm, type: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
                            <option value="pre">Pre-procedimento</option>
                            <option value="post">Pos-procedimento</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Ordem</label>
                          <input type="number" min={0} value={orForm.order} onChange={e => setOrForm({ ...orForm, order: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Titulo *</label>
                        <input required value={orForm.title} onChange={e => setOrForm({ ...orForm, title: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Conteudo *</label>
                        <textarea required rows={4} value={orForm.content} onChange={e => setOrForm({ ...orForm, content: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">URL do Video (opcional)</label>
                        <input value={orForm.videoUrl} onChange={e => setOrForm({ ...orForm, videoUrl: e.target.value })} placeholder="https://youtube.com/..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowOrForm(false)} className="px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-lg">Cancelar</button>
                        <button type="submit" className="px-3 py-1.5 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700">Salvar</button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    {orientations.map(or => (
                      <div key={or.id} className="flex items-start justify-between bg-white border rounded-lg px-4 py-3">
                        <div className="flex items-start gap-3">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-sm font-medium text-gray-900">{or.title}</p>
                              <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium', or.type === 'pre' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700')}>
                                {ORIENTATION_TYPE_LABELS[or.type] || or.type}
                              </span>
                              {or.videoUrl && <Video className="w-3.5 h-3.5 text-gray-400" />}
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-2">{or.content}</p>
                          </div>
                        </div>
                        <button onClick={() => handleDeleteOrientation(or.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 shrink-0"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                    {orientations.length === 0 && !showOrForm && (
                      <p className="text-center text-gray-400 py-8 text-sm">Nenhuma orientacao cadastrada</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

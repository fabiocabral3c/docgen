import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit2, Trash2, X, Package as PackageIcon, FileText, Video } from 'lucide-react'
import { packagesApi, proceduresApi, requirementsApi, templatesApi, Package, Procedure, DocumentRequirement, Orientation, Template } from '../../lib/api'
import { cn } from '../../lib/utils'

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

export default function Packages() {
  const [packages, setPackages] = useState<Package[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Package | null>(null)
  const [activeTab, setActiveTab] = useState<'dados' | 'documentos' | 'orientacoes'>('dados')
  const [form, setForm] = useState({ name: '', description: '', totalPrice: 0 })
  const [items, setItems] = useState<Array<{ procedureId: string; quantity: number }>>([])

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
      const [pkgs, procs] = await Promise.all([packagesApi.list(), proceduresApi.list()])
      setPackages(pkgs)
      setProcedures(procs)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  function openCreate() {
    setEditing(null)
    setForm({ name: '', description: '', totalPrice: 0 })
    setItems([{ procedureId: '', quantity: 1 }])
    setActiveTab('dados')
    setRequirements([])
    setOrientations([])
    setShowReqForm(false)
    setShowOrForm(false)
    setShowModal(true)
  }

  async function openEdit(p: Package) {
    setEditing(p)
    setForm({ name: p.name, description: p.description || '', totalPrice: p.totalPrice })
    setItems((p.items || []).map(i => ({ procedureId: i.procedureId, quantity: i.quantity })))
    setActiveTab('dados')
    setShowReqForm(false)
    setShowOrForm(false)
    setShowModal(true)
    // Load requirements, orientations, and templates
    try {
      const [reqs, ors, tmps] = await Promise.all([
        requirementsApi.listForPackage(p.id),
        requirementsApi.listOrientationsForPackage(p.id),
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

  function addItem() { setItems([...items, { procedureId: '', quantity: 1 }]) }
  function removeItem(idx: number) { setItems(items.filter((_, i) => i !== idx)) }
  function updateItem(idx: number, field: string, value: string | number) {
    setItems(items.map((it, i) => i === idx ? { ...it, [field]: value } : it))
  }

  function calcTotal() {
    return items.reduce((sum, it) => {
      const proc = procedures.find(p => p.id === it.procedureId)
      return sum + (proc ? proc.price * it.quantity : 0)
    }, 0)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const validItems = items.filter(it => it.procedureId)
    try {
      if (editing) {
        await packagesApi.update(editing.id, { ...form, items: validItems })
      } else {
        await packagesApi.create({ ...form, items: validItems })
      }
      setShowModal(false)
      load()
    } catch { alert('Erro ao salvar') }
  }

  async function handleDelete(p: Package) {
    if (!confirm(`Desativar "${p.name}"?`)) return
    try { await packagesApi.delete(p.id); load() } catch { alert('Erro ao desativar') }
  }

  async function handleAddRequirement(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    try {
      const req = await requirementsApi.addToPackage(editing.id, {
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
      const or = await requirementsApi.addOrientationToPackage(editing.id, {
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

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pacotes</h1>
          <p className="text-sm text-gray-500 mt-1">{packages.length} pacotes ativos</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Novo Pacote
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {packages.map(p => (
          <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-pink-100 flex items-center justify-center">
                  <PackageIcon className="w-5 h-5 text-pink-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{p.name}</h3>
                  <p className="text-lg font-bold text-pink-600">{fmt(p.totalPrice)}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><Edit2 className="w-4 h-4" /></button>
                <button onClick={() => handleDelete(p)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
            {p.description && <p className="text-xs text-gray-500 mb-3">{p.description}</p>}
            <div className="space-y-1">
              {(p.items || []).map(it => (
                <div key={it.id} className="flex justify-between text-xs text-gray-600">
                  <span>{it.procedure?.name || 'Procedimento'}</span>
                  <span>x{it.quantity}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
              {(p.items || []).reduce((s, i) => s + i.quantity, 0)} sessoes incluidas
            </div>
          </div>
        ))}
      </div>

      {packages.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum pacote cadastrado</p>}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b shrink-0">
              <h2 className="text-lg font-semibold">{editing ? 'Editar Pacote' : 'Novo Pacote'}</h2>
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
                <form onSubmit={handleSubmit} className="space-y-4" id="package-form">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                    <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descricao</label>
                    <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">Procedimentos</label>
                      <button type="button" onClick={addItem} className="text-xs text-pink-600 hover:text-pink-700 font-medium">+ Adicionar</button>
                    </div>
                    <div className="space-y-2">
                      {items.map((it, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <select value={it.procedureId} onChange={e => updateItem(idx, 'procedureId', e.target.value)} className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
                            <option value="">Selecionar...</option>
                            {procedures.map(p => <option key={p.id} value={p.id}>{p.name} ({fmt(p.price)})</option>)}
                          </select>
                          <input type="number" min={1} value={it.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} className="w-16 px-2 py-2 border border-gray-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-pink-500" />
                          <button type="button" onClick={() => removeItem(idx)} className="p-1 text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-2">Total calculado: {fmt(calcTotal())}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Preco Total (R$) *</label>
                    <input required type="number" min={0} step={0.01} value={form.totalPrice || calcTotal()} onChange={e => setForm({ ...form, totalPrice: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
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
                    <p className="text-sm text-gray-500">Documentos enviados automaticamente ao criar um contrato para este pacote.</p>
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

import { useState, useEffect, useCallback } from 'react'
import { Search, Plus, Edit2, UserX, Phone, Mail, X, Clock, Trash2, Stethoscope } from 'lucide-react'
import { professionalsApi, proceduresApi, Professional, Procedure, ProfessionalScheduleDay } from '../../lib/api'
import { cn } from '../../lib/utils'

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function buildDefaultSchedule(): ProfessionalScheduleDay[] {
  return [0, 1, 2, 3, 4, 5, 6].map(d => ({
    dayOfWeek: d,
    startTime: '09:00',
    endTime: '18:00',
    isActive: d >= 1 && d <= 5,
    breaks: d >= 1 && d <= 5 ? [{ startTime: '12:00', endTime: '13:00', label: 'Almoço' }] : [],
  }))
}

function getScheduleSummary(schedule: ProfessionalScheduleDay[]): string {
  const active = schedule.filter(d => d.isActive)
  if (!active.length) return 'Sem horários'
  // Check if all active days share same times
  const times = active.map(d => `${d.startTime}-${d.endTime}`)
  const uniqueTimes = [...new Set(times)]
  if (uniqueTimes.length === 1 && active.length > 0) {
    const days = active.map(d => DAY_LABELS[d.dayOfWeek]).join(', ')
    return `${days} ${active[0].startTime}-${active[0].endTime}`
  }
  return `${active.length} dias configurados`
}

export default function Professionals() {
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Professional | null>(null)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'dados' | 'procedimentos' | 'horarios'>('dados')
  const [allProcedures, setAllProcedures] = useState<Procedure[]>([])
  const [selectedProcedureIds, setSelectedProcedureIds] = useState<string[]>([])
  const [proceduresSaving, setProceduresSaving] = useState(false)
  const [form, setForm] = useState({
    name: '', specialty: '', licenseCode: '', email: '', phone: '', bio: '',
  })
  const [schedule, setSchedule] = useState<ProfessionalScheduleDay[]>(buildDefaultSchedule())
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleSaving, setScheduleSaving] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [scheduleMap, setScheduleMap] = useState<Record<string, ProfessionalScheduleDay[]>>({})

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await professionalsApi.list()
      setProfessionals(data)
    } catch { setError('Erro ao carregar profissionais') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  // Load schedules for all professionals after list loads
  useEffect(() => {
    if (!professionals.length) return
    professionals.forEach(p => {
      professionalsApi.getSchedule(p.id).then(s => {
        if (s && s.length) {
          setScheduleMap(prev => ({ ...prev, [p.id]: s }))
        }
      }).catch(() => {})
    })
  }, [professionals])

  const filtered = professionals.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  function openCreate() {
    setEditing(null)
    setForm({ name: '', specialty: '', licenseCode: '', email: '', phone: '', bio: '' })
    setSchedule(buildDefaultSchedule())
    setActiveTab('dados')
    setScheduleError('')
    setShowModal(true)
  }

  function openEdit(p: Professional) {
    setEditing(p)
    setForm({
      name: p.name,
      specialty: p.specialty,
      licenseCode: p.licenseCode || '',
      email: p.email || '',
      phone: p.phone || '',
      bio: p.bio || '',
    })
    setSchedule(buildDefaultSchedule())
    setSelectedProcedureIds((p.procedures || []).map(pp => pp.procedure.id))
    setActiveTab('dados')
    setScheduleError('')
    setShowModal(true)
    // Load procedures list
    proceduresApi.list().then(setAllProcedures).catch(() => {})
    // Load existing schedule
    setScheduleLoading(true)
    professionalsApi.getSchedule(p.id).then(s => {
      if (s && s.length) {
        // Merge with defaults for missing days
        const merged = buildDefaultSchedule().map(def => {
          const found = s.find(x => x.dayOfWeek === def.dayOfWeek)
          return found ? { ...found } : def
        })
        setSchedule(merged)
      }
    }).catch(() => {}).finally(() => setScheduleLoading(false))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editing) {
        await professionalsApi.update(editing.id, form)
      } else {
        await professionalsApi.create(form)
      }
      setShowModal(false)
      load()
    } catch { setError('Erro ao salvar') }
  }

  async function handleSaveSchedule() {
    if (!editing) return
    setScheduleSaving(true)
    setScheduleError('')
    try {
      await professionalsApi.updateSchedule(editing.id, schedule)
      // Update local cache
      setScheduleMap(prev => ({ ...prev, [editing.id]: schedule }))
      setShowModal(false)
    } catch {
      setScheduleError('Erro ao salvar horários')
    } finally {
      setScheduleSaving(false)
    }
  }

  async function handleSaveProcedures() {
    if (!editing) return
    setProceduresSaving(true)
    try {
      await professionalsApi.updateProcedures(editing.id, selectedProcedureIds)
      setShowModal(false)
      load()
    } catch {
      setError('Erro ao salvar procedimentos')
    } finally {
      setProceduresSaving(false)
    }
  }

  async function handleDeactivate(p: Professional) {
    if (!confirm(`Desativar ${p.name}?`)) return
    try {
      await professionalsApi.delete(p.id)
      load()
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Erro ao desativar'
      alert(msg)
    }
  }

  function updateDay(dayOfWeek: number, patch: Partial<ProfessionalScheduleDay>) {
    setSchedule(prev => prev.map(d => d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d))
  }

  function addBreak(dayOfWeek: number) {
    setSchedule(prev => prev.map(d => {
      if (d.dayOfWeek !== dayOfWeek) return d
      return { ...d, breaks: [...d.breaks, { startTime: '12:00', endTime: '13:00', label: 'Almoço' }] }
    }))
  }

  function updateBreak(dayOfWeek: number, idx: number, patch: Partial<{ startTime: string; endTime: string; label: string }>) {
    setSchedule(prev => prev.map(d => {
      if (d.dayOfWeek !== dayOfWeek) return d
      const breaks = d.breaks.map((b, i) => i === idx ? { ...b, ...patch } : b)
      return { ...d, breaks }
    }))
  }

  function removeBreak(dayOfWeek: number, idx: number) {
    setSchedule(prev => prev.map(d => {
      if (d.dayOfWeek !== dayOfWeek) return d
      return { ...d, breaks: d.breaks.filter((_, i) => i !== idx) }
    }))
  }

  if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
  if (error && !professionals.length) return <div className="p-8 text-center text-red-500">{error}</div>

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profissionais</h1>
          <p className="text-sm text-gray-500 mt-1">{professionals.length} profissionais cadastrados</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition-colors text-sm font-medium">
          <Plus className="w-4 h-4" /> Novo Profissional
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por nome..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map(p => {
          const sched = scheduleMap[p.id]
          const summary = sched ? getScheduleSummary(sched) : null
          return (
            <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white font-bold text-sm">
                    {p.name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{p.name}</h3>
                    <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-pink-100 text-pink-700 font-medium">{p.specialty}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDeactivate(p)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><UserX className="w-4 h-4" /></button>
                </div>
              </div>
              {p.licenseCode && <p className="text-xs text-gray-500 mb-2">Registro: {p.licenseCode}</p>}
              <div className="space-y-1">
                {p.phone && <div className="flex items-center gap-2 text-xs text-gray-500"><Phone className="w-3 h-3" />{p.phone}</div>}
                {p.email && <div className="flex items-center gap-2 text-xs text-gray-500"><Mail className="w-3 h-3" />{p.email}</div>}
                {summary && (
                  <div className="flex items-center gap-2 text-xs text-gray-500"><Clock className="w-3 h-3" />{summary}</div>
                )}
                {p.procedures && p.procedures.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Stethoscope className="w-3 h-3" />
                    {p.procedures.map(pp => pp.procedure.name).join(', ')}
                  </div>
                )}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
                {p._count?.appointments || 0} agendamentos
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum profissional encontrado</p>}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b flex-shrink-0">
              <h2 className="text-lg font-semibold">{editing ? 'Editar Profissional' : 'Novo Profissional'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5" /></button>
            </div>

            {/* Tabs — only show for editing */}
            {editing && (
              <div className="flex border-b flex-shrink-0">
                <button
                  onClick={() => setActiveTab('dados')}
                  className={cn('px-5 py-3 text-sm font-medium border-b-2 transition-colors', activeTab === 'dados' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700')}
                >
                  Dados
                </button>
                <button
                  onClick={() => { setActiveTab('procedimentos'); if (!allProcedures.length) proceduresApi.list().then(setAllProcedures).catch(() => {}) }}
                  className={cn('px-5 py-3 text-sm font-medium border-b-2 transition-colors', activeTab === 'procedimentos' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700')}
                >
                  Procedimentos
                </button>
                <button
                  onClick={() => setActiveTab('horarios')}
                  className={cn('px-5 py-3 text-sm font-medium border-b-2 transition-colors', activeTab === 'horarios' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700')}
                >
                  Horários
                </button>
              </div>
            )}

            <div className="overflow-y-auto flex-1">
              {/* Tab: Dados */}
              {activeTab === 'dados' && (
                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                    <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Especialidade *</label>
                    <input required value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Registro Profissional</label>
                    <input value={form.licenseCode} onChange={e => setForm({ ...form, licenseCode: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
                      <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                      <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                    <textarea rows={3} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                    <button type="submit" className={cn("px-4 py-2 text-sm text-white rounded-lg font-medium", "bg-pink-600 hover:bg-pink-700")}>Salvar</button>
                  </div>
                </form>
              )}

              {/* Tab: Procedimentos */}
              {activeTab === 'procedimentos' && editing && (
                <div className="p-5">
                  <p className="text-sm text-gray-500 mb-4">Selecione os procedimentos que este profissional realiza:</p>
                  {allProcedures.length === 0 ? (
                    <p className="text-sm text-gray-400 py-4">Nenhum procedimento cadastrado. Cadastre procedimentos primeiro.</p>
                  ) : (
                    <div className="space-y-2">
                      {allProcedures.map(proc => (
                        <label key={proc.id} className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                          selectedProcedureIds.includes(proc.id)
                            ? 'border-pink-300 bg-pink-50'
                            : 'border-gray-200 hover:border-pink-200'
                        )}>
                          <input
                            type="checkbox"
                            checked={selectedProcedureIds.includes(proc.id)}
                            onChange={e => {
                              if (e.target.checked) {
                                setSelectedProcedureIds([...selectedProcedureIds, proc.id])
                              } else {
                                setSelectedProcedureIds(selectedProcedureIds.filter(id => id !== proc.id))
                              }
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-pink-600 focus:ring-pink-500"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-900">{proc.name}</span>
                            {proc.category && <span className="ml-2 text-xs text-gray-400">{proc.category}</span>}
                          </div>
                          <span className="text-xs text-gray-500">{proc.durationMinutes}min</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-end gap-3 pt-4">
                    <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                    <button
                      type="button"
                      onClick={handleSaveProcedures}
                      disabled={proceduresSaving}
                      className="px-4 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 disabled:opacity-50 font-medium"
                    >
                      {proceduresSaving ? 'Salvando...' : 'Salvar Procedimentos'}
                    </button>
                  </div>
                </div>
              )}

              {/* Tab: Horários */}
              {activeTab === 'horarios' && editing && (
                <div className="p-5">
                  {scheduleLoading ? (
                    <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500" /></div>
                  ) : (
                    <>
                      {scheduleError && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">{scheduleError}</div>}
                      <div className="space-y-4">
                        {schedule.map(day => (
                          <div key={day.dayOfWeek} className={cn('border rounded-xl p-4 transition-colors', day.isActive ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50')}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <span className={cn('text-sm font-semibold w-8', day.isActive ? 'text-gray-900' : 'text-gray-400')}>
                                  {DAY_LABELS[day.dayOfWeek]}
                                </span>
                                {/* Toggle switch */}
                                <button
                                  type="button"
                                  onClick={() => updateDay(day.dayOfWeek, { isActive: !day.isActive })}
                                  className={cn('relative inline-flex h-5 w-10 items-center rounded-full transition-colors', day.isActive ? 'bg-pink-500' : 'bg-gray-300')}
                                >
                                  <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', day.isActive ? 'translate-x-5' : 'translate-x-1')} />
                                </button>
                                <span className={cn('text-xs', day.isActive ? 'text-gray-600' : 'text-gray-400')}>
                                  {day.isActive ? 'Ativo' : 'Inativo'}
                                </span>
                              </div>
                            </div>
                            {day.isActive && (
                              <div className="space-y-3 ml-11">
                                <div className="flex items-center gap-3">
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Início</label>
                                    <input
                                      type="time"
                                      value={day.startTime}
                                      onChange={e => updateDay(day.dayOfWeek, { startTime: e.target.value })}
                                      className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Fim</label>
                                    <input
                                      type="time"
                                      value={day.endTime}
                                      onChange={e => updateDay(day.dayOfWeek, { endTime: e.target.value })}
                                      className="px-2 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                                    />
                                  </div>
                                </div>
                                {day.breaks.map((b, idx) => (
                                  <div key={idx} className="flex items-center gap-2 bg-amber-50 rounded-lg px-3 py-2">
                                    <span className="text-xs text-amber-700 font-medium mr-1">Intervalo:</span>
                                    <input
                                      type="time"
                                      value={b.startTime}
                                      onChange={e => updateBreak(day.dayOfWeek, idx, { startTime: e.target.value })}
                                      className="px-2 py-1 border border-amber-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                                    />
                                    <span className="text-xs text-gray-400">–</span>
                                    <input
                                      type="time"
                                      value={b.endTime}
                                      onChange={e => updateBreak(day.dayOfWeek, idx, { endTime: e.target.value })}
                                      className="px-2 py-1 border border-amber-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                                    />
                                    <input
                                      type="text"
                                      value={b.label || ''}
                                      onChange={e => updateBreak(day.dayOfWeek, idx, { label: e.target.value })}
                                      placeholder="Label"
                                      className="px-2 py-1 border border-amber-200 rounded text-xs w-20 focus:outline-none focus:ring-1 focus:ring-amber-400"
                                    />
                                    <button type="button" onClick={() => removeBreak(day.dayOfWeek, idx)} className="ml-auto text-red-400 hover:text-red-600">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => addBreak(day.dayOfWeek)}
                                  className="text-xs text-pink-600 hover:text-pink-700 font-medium"
                                >
                                  + Intervalo
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                        <button
                          type="button"
                          onClick={handleSaveSchedule}
                          disabled={scheduleSaving}
                          className="px-4 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 disabled:opacity-50 font-medium"
                        >
                          {scheduleSaving ? 'Salvando...' : 'Salvar Horários'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

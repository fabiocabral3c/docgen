import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Building2,
  X,
  Users,
  CreditCard,
  Plus,
  Loader2,
  ChevronRight,
  Save,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { adminApi, type AdminCompany } from '../../lib/adminApi'

const formatDate = (d: string) => new Date(d).toLocaleDateString('pt-BR')
const formatCurrency = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const planLabel: Record<string, string> = { documents: 'Documentos', clinic: 'Clinica' }

export default function AdminCompanies() {
  const [companies, setCompanies] = useState<AdminCompany[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Drawer state
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<AdminCompany | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Edit fields
  const [editPlan, setEditPlan] = useState<'documents' | 'clinic'>('documents')
  const [editActive, setEditActive] = useState(true)
  const [editNotes, setEditNotes] = useState('')

  // Add credits form
  const [creditAmount, setCreditAmount] = useState('')
  const [creditCredits, setCreditCredits] = useState('')
  const [creditMethod, setCreditMethod] = useState('pix')
  const [creditNotes, setCreditNotes] = useState('')
  const [addingCredits, setAddingCredits] = useState(false)

  const loadCompanies = useCallback(async () => {
    try {
      setLoading(true)
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (planFilter) params.plan = planFilter
      if (statusFilter) params.status = statusFilter
      const data = await adminApi.companies(params)
      setCompanies(data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [search, planFilter, statusFilter])

  useEffect(() => {
    const timeout = setTimeout(loadCompanies, 300)
    return () => clearTimeout(timeout)
  }, [loadCompanies])

  const openDrawer = useCallback(async (id: string) => {
    setSelectedId(id)
    setDetailLoading(true)
    try {
      const data = await adminApi.company(id)
      setDetail(data)
      setEditPlan(data.plan)
      setEditActive(data.isActive)
      setEditNotes(data.notes || '')
    } catch {
      // silent
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const closeDrawer = () => {
    setSelectedId(null)
    setDetail(null)
  }

  const handleSave = async () => {
    if (!detail) return
    try {
      setSaving(true)
      const updated = await adminApi.updateCompany(detail.id, {
        plan: editPlan,
        isActive: editActive,
        notes: editNotes,
      })
      setDetail(updated)
      setCompanies(prev => prev.map(c => (c.id === detail.id ? { ...c, plan: editPlan, isActive: editActive, notes: editNotes } : c)))
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  const handleAddCredits = async () => {
    if (!detail || !creditCredits) return
    try {
      setAddingCredits(true)
      await adminApi.addCredits(detail.id, {
        amount: parseFloat(creditAmount) || 0,
        credits: parseInt(creditCredits, 10),
        paymentMethod: creditMethod,
        notes: creditNotes,
      })
      // Refresh detail
      const updated = await adminApi.company(detail.id)
      setDetail(updated)
      setCompanies(prev => prev.map(c => (c.id === detail.id ? { ...c, credits: updated.credits } : c)))
      setCreditAmount('')
      setCreditCredits('')
      setCreditNotes('')
    } catch {
      // silent
    } finally {
      setAddingCredits(false)
    }
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Clinicas</h1>
        <p className="text-sm text-slate-500 mt-1">Gerenciamento de todas as clinicas da plataforma</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={planFilter}
          onChange={e => setPlanFilter(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Todos os planos</option>
          <option value="documents">Documentos</option>
          <option value="clinic">Clinica</option>
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Todos os status</option>
          <option value="active">Ativa</option>
          <option value="inactive">Inativa</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 bg-slate-50 border-b border-slate-200">
                  <th className="px-5 py-3 font-medium">Nome</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Plano</th>
                  <th className="px-5 py-3 font-medium text-right">Creditos</th>
                  <th className="px-5 py-3 font-medium text-right">Usuarios</th>
                  <th className="px-5 py-3 font-medium text-right">Docs</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Criado</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {companies.length ? (
                  companies.map(c => (
                    <tr
                      key={c.id}
                      onClick={() => openDrawer(c.id)}
                      className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
                      <td className="px-5 py-3 text-slate-600">{c.email}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                            c.plan === 'clinic'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-slate-100 text-slate-700'
                          )}
                        >
                          {planLabel[c.plan] || c.plan}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-slate-600">{c.credits}</td>
                      <td className="px-5 py-3 text-right text-slate-600">{c._count?.users ?? '–'}</td>
                      <td className="px-5 py-3 text-right text-slate-600">{c._count?.documents ?? '–'}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                            c.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          )}
                        >
                          {c.isActive ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-slate-500">{formatDate(c.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center text-slate-400">
                      Nenhuma clinica encontrada
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-out Drawer */}
      {selectedId && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/30 z-40" onClick={closeDrawer} />

          {/* Drawer */}
          <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-white shadow-xl z-50 overflow-y-auto">
            {/* Drawer Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">{detail?.name || 'Carregando...'}</h2>
                  <p className="text-xs text-slate-500">{detail?.slug}</p>
                </div>
              </div>
              <button onClick={closeDrawer} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
              </div>
            ) : detail ? (
              <div className="p-6 space-y-6">
                {/* Company Info */}
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Informacoes</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-slate-500">Email</p>
                      <p className="font-medium text-slate-900">{detail.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Telefone</p>
                      <p className="font-medium text-slate-900">{detail.phone || '–'}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Slug</p>
                      <p className="font-medium text-slate-900">{detail.slug}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Criado em</p>
                      <p className="font-medium text-slate-900">{formatDate(detail.createdAt)}</p>
                    </div>
                  </div>
                </section>

                {/* Plan selector */}
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Plano</h3>
                  <div className="flex gap-2">
                    {(['documents', 'clinic'] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setEditPlan(p)}
                        className={cn(
                          'flex-1 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors',
                          editPlan === p
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        )}
                      >
                        {planLabel[p]}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Active toggle */}
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Status</h3>
                  <button
                    onClick={() => setEditActive(!editActive)}
                    className={cn(
                      'relative inline-flex h-7 w-12 items-center rounded-full transition-colors',
                      editActive ? 'bg-indigo-600' : 'bg-slate-300'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-5 w-5 rounded-full bg-white transition-transform',
                        editActive ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                  <span className="ml-3 text-sm text-slate-600">
                    {editActive ? 'Ativa' : 'Inativa'}
                  </span>
                </section>

                {/* Notes */}
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Observacoes</h3>
                  <textarea
                    value={editNotes}
                    onChange={e => setEditNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    placeholder="Notas internas sobre esta clinica..."
                  />
                </section>

                {/* Save button */}
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Salvar Alteracoes
                </button>

                {/* Credits */}
                <section className="space-y-3 border-t border-slate-200 pt-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Creditos</h3>
                    <span className="text-lg font-bold text-indigo-600">{detail.credits}</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                    <p className="text-xs font-medium text-slate-600">Adicionar Creditos</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-500 block mb-1">Valor (R$)</label>
                        <input
                          type="number"
                          value={creditAmount}
                          onChange={e => setCreditAmount(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 block mb-1">Creditos</label>
                        <input
                          type="number"
                          value={creditCredits}
                          onChange={e => setCreditCredits(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="100"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Metodo de Pagamento</label>
                      <select
                        value={creditMethod}
                        onChange={e => setCreditMethod(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="pix">PIX</option>
                        <option value="credit_card">Cartao de Credito</option>
                        <option value="boleto">Boleto</option>
                        <option value="manual">Manual</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Notas</label>
                      <input
                        type="text"
                        value={creditNotes}
                        onChange={e => setCreditNotes(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Observacao..."
                      />
                    </div>
                    <button
                      onClick={handleAddCredits}
                      disabled={addingCredits || !creditCredits}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      {addingCredits ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      Adicionar Creditos
                    </button>
                  </div>
                </section>

                {/* Users list */}
                {detail.users && detail.users.length > 0 && (
                  <section className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Usuarios ({detail.users.length})
                    </h3>
                    <div className="space-y-2">
                      {detail.users.map(u => (
                        <div key={u.id} className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-2.5">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{u.name}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                          <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{u.role}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Subscriptions history */}
                {detail.subscriptions && detail.subscriptions.length > 0 && (
                  <section className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Historico de Assinaturas
                    </h3>
                    <div className="space-y-2">
                      {detail.subscriptions.map(s => (
                        <div key={s.id} className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-2.5">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{planLabel[s.plan] || s.plan}</p>
                            <p className="text-xs text-slate-500">
                              {formatDate(s.startDate)}
                              {s.endDate ? ` - ${formatDate(s.endDate)}` : ' - Ativa'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium text-slate-900">{formatCurrency(s.amount)}</p>
                            <span
                              className={cn(
                                'text-xs px-2 py-0.5 rounded-full',
                                s.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                              )}
                            >
                              {s.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, FileText } from 'lucide-react'
import { contractsApi, Contract } from '../../lib/api'
import { cn, formatDate } from '../../lib/utils'

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
  paused: 'bg-orange-100 text-orange-700',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Ativo',
  completed: 'Concluido',
  cancelled: 'Cancelado',
  paused: 'Pausado',
}

export default function Contracts() {
  const navigate = useNavigate()
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await contractsApi.list(statusFilter ? { status: statusFilter } : undefined)
      setContracts(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { load() }, [load])

  const filtered = contracts.filter(c =>
    !search || (c.patient?.name || '').toLowerCase().includes(search.toLowerCase())
  )

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contratos</h1>
          <p className="text-sm text-gray-500 mt-1">{contracts.length} contratos</p>
        </div>
        <button onClick={() => navigate('/contracts/new')} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Novo Contrato
        </button>
      </div>

      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Buscar paciente..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500">
          <option value="">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="completed">Concluido</option>
          <option value="cancelled">Cancelado</option>
          <option value="paused">Pausado</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(c => {
            const totalSessions = c._count?.sessions || 0
            const paidPct = c.totalAmount > 0 ? Math.round((c.paidAmount / c.totalAmount) * 100) : 0
            return (
              <div key={c.id} onClick={() => navigate(`/contracts/${c.id}`)} className="bg-white rounded-xl border p-4 hover:shadow-md cursor-pointer transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-pink-500 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-900">{c.patient?.name}</p>
                      <p className="text-xs text-gray-400">{c.package?.name || 'Servicos Avulsos'} - {formatDate(c.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{fmt(c.totalAmount)}</p>
                      <p className="text-xs text-gray-400">{paidPct}% pago</p>
                    </div>
                    <div className="text-right">
                      <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[c.status] || 'bg-gray-100 text-gray-600')}>
                        {STATUS_LABELS[c.status] || c.status}
                      </span>
                      <p className="text-xs text-gray-400 mt-1">{totalSessions} sessoes</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum contrato encontrado</p>}
        </div>
      )}
    </div>
  )
}

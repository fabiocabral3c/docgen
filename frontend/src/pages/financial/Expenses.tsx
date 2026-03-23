import { useState, useEffect, useCallback } from 'react'
import { Plus, Check, Trash2, X } from 'lucide-react'
import { financialApi, Expense } from '../../lib/api'
import { cn, formatDate } from '../../lib/utils'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-green-100 text-green-700',
}

export default function Expenses() {
  const { user } = useAuth()
  const isAdmin = user && ['owner', 'admin'].includes(user.role)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ description: '', amount: 0, category: '', dueDate: '', notes: '' })

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await financialApi.expenses(statusFilter ? { status: statusFilter } : undefined)
      setExpenses(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { load() }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      await financialApi.createExpense(form)
      setShowForm(false)
      setForm({ description: '', amount: 0, category: '', dueDate: '', notes: '' })
      load()
    } catch { alert('Erro ao criar despesa') }
  }

  async function payExpense(id: string) {
    try { await financialApi.payExpense(id); load() } catch { alert('Erro ao pagar') }
  }

  async function deleteExpense(id: string) {
    if (!confirm('Excluir esta despesa?')) return
    try { await financialApi.deleteExpense(id); load() } catch (err: any) { alert(err?.response?.data?.error || 'Erro ao excluir') }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Despesas</h1>
        <div className="flex gap-3">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
            <option value="">Todas</option>
            <option value="pending">Pendente</option>
            <option value="paid">Paga</option>
          </select>
          {isAdmin && (
            <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
              <Plus className="w-4 h-4" /> Nova Despesa
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Nova Despesa</h2>
            <button onClick={() => setShowForm(false)} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descricao *</label>
              <input required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valor (R$) *</label>
              <input required type="number" step={0.01} value={form.amount || ''} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
              <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Ex: Aluguel, Material..." className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vencimento</label>
              <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Observacoes</label>
              <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
            <div className="col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
              <button type="submit" className="px-4 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 font-medium">Salvar</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Descricao</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Categoria</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Valor</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vencimento</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Pago em</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                {isAdmin && <th className="text-right px-4 py-3 font-medium text-gray-600">Acoes</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {expenses.map(e => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{e.description}</td>
                  <td className="px-4 py-3 text-gray-600">{e.category || '-'}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{fmt(e.amount)}</td>
                  <td className="px-4 py-3 text-gray-600">{e.dueDate ? formatDate(e.dueDate) : '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{e.paidAt ? formatDate(e.paidAt) : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[e.status] || 'bg-gray-100 text-gray-600')}>{e.status}</span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      {e.status === 'pending' && (
                        <>
                          <button onClick={() => payExpense(e.id)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Marcar como paga"><Check className="w-4 h-4" /></button>
                          <button onClick={() => deleteExpense(e.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 ml-1" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {expenses.length === 0 && <p className="text-center text-gray-400 py-12">Nenhuma despesa encontrada</p>}
        </div>
      )}
    </div>
  )
}

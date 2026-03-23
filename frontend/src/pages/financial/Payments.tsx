import { useState, useEffect, useCallback } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { financialApi, Payment } from '../../lib/api'
import { cn, formatDate } from '../../lib/utils'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  refunded: 'bg-red-100 text-red-700',
}

export default function Payments() {
  const { user } = useAuth()
  const isAdmin = user && ['owner', 'admin'].includes(user.role)
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await financialApi.payments(statusFilter ? { status: statusFilter } : undefined)
      setPayments(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { load() }, [load])

  async function confirmPayment(id: string) {
    try { await financialApi.confirmPayment(id); load() } catch { alert('Erro ao confirmar') }
  }

  async function refundPayment(id: string) {
    if (!confirm('Estornar este pagamento?')) return
    try { await financialApi.refundPayment(id); load() } catch { alert('Erro ao estornar') }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Pagamentos</h1>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
          <option value="">Todos</option>
          <option value="pending">Pendente</option>
          <option value="confirmed">Confirmado</option>
          <option value="refunded">Estornado</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Paciente</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Valor</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Metodo</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vencimento</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Pago em</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                {isAdmin && <th className="text-right px-4 py-3 font-medium text-gray-600">Acoes</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.contract?.patient?.name || '-'}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{fmt(p.amount)}</td>
                  <td className="px-4 py-3 text-gray-600">{p.method}</td>
                  <td className="px-4 py-3 text-gray-600">{p.dueDate ? formatDate(p.dueDate) : '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{p.paidAt ? formatDate(p.paidAt) : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[p.status] || 'bg-gray-100 text-gray-600')}>{p.status}</span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      {p.status === 'pending' && (
                        <button onClick={() => confirmPayment(p.id)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Confirmar"><Check className="w-4 h-4" /></button>
                      )}
                      {p.status === 'confirmed' && (
                        <button onClick={() => refundPayment(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Estornar"><RotateCcw className="w-4 h-4" /></button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {payments.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum pagamento encontrado</p>}
        </div>
      )}
    </div>
  )
}

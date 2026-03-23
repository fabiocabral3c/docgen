import { useState, useEffect, useCallback } from 'react'
import { DollarSign, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'
import { financialApi, FinancialSummary, Payment, Expense } from '../../lib/api'
import { cn, formatDate } from '../../lib/utils'

export default function Financial() {
  const [summary, setSummary] = useState<FinancialSummary | null>(null)
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([])
  const [pendingExpenses, setPendingExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('this_month')

  const getRange = useCallback(() => {
    const now = new Date()
    if (period === 'this_month') {
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
        end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString(),
      }
    }
    if (period === 'last_month') {
      return {
        start: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString(),
        end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString(),
      }
    }
    return {}
  }, [period])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const range = getRange()
      const [s, pay, exp] = await Promise.all([
        financialApi.summary(range),
        financialApi.payments({ status: 'pending' }),
        financialApi.expenses({ status: 'pending' }),
      ])
      setSummary(s)
      setPendingPayments(pay)
      setPendingExpenses(exp)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [getRange])

  useEffect(() => { load() }, [load])

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Financeiro</h1>
        <select value={period} onChange={e => setPeriod(e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
          <option value="this_month">Este mes</option>
          <option value="last_month">Mes passado</option>
        </select>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center"><TrendingUp className="w-5 h-5 text-green-600" /></div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Receita</p>
          </div>
          <p className="text-2xl font-bold text-green-600">{fmt(summary?.revenue || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center"><TrendingDown className="w-5 h-5 text-red-600" /></div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Despesas</p>
          </div>
          <p className="text-2xl font-bold text-red-600">{fmt(summary?.expenses || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center"><DollarSign className="w-5 h-5 text-blue-600" /></div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Resultado</p>
          </div>
          <p className={cn('text-2xl font-bold', (summary?.netResult || 0) >= 0 ? 'text-blue-600' : 'text-red-600')}>{fmt(summary?.netResult || 0)}</p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center"><AlertCircle className="w-5 h-5 text-orange-600" /></div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">A Receber</p>
          </div>
          <p className="text-2xl font-bold text-orange-600">{fmt(summary?.pendingReceivables || 0)}</p>
          {(summary?.overdueReceivables || 0) > 0 && (
            <p className="text-xs text-red-500 mt-1">Vencido: {fmt(summary?.overdueReceivables || 0)}</p>
          )}
        </div>
      </div>

      {/* Top procedures bar chart (CSS only) */}
      {summary && summary.topProcedures.length > 0 && (
        <div className="bg-white rounded-xl border p-5 mb-8">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Procedimentos Mais Realizados</h2>
          <div className="space-y-3">
            {summary.topProcedures.map((p, i) => {
              const maxCount = summary.topProcedures[0].count
              const pct = maxCount > 0 ? (p.count / maxCount) * 100 : 0
              return (
                <div key={i}>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{p.name}</span>
                    <span>{p.count} sessoes</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-pink-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Two lists side by side */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <h2 className="text-lg font-semibold mb-3">Contas a Receber</h2>
          <div className="space-y-2">
            {pendingPayments.slice(0, 10).map(p => (
              <div key={p.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{p.contract?.patient?.name || 'Paciente'}</p>
                  <p className="text-xs text-gray-400">{p.dueDate ? formatDate(p.dueDate) : '-'} | {p.method}</p>
                </div>
                <p className="font-bold text-gray-900">{fmt(p.amount)}</p>
              </div>
            ))}
            {pendingPayments.length === 0 && <p className="text-center text-gray-400 py-4 text-sm">Nenhuma conta a receber</p>}
          </div>
        </div>
        <div>
          <h2 className="text-lg font-semibold mb-3">Contas a Pagar</h2>
          <div className="space-y-2">
            {pendingExpenses.slice(0, 10).map(e => (
              <div key={e.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{e.description}</p>
                  <p className="text-xs text-gray-400">{e.dueDate ? formatDate(e.dueDate) : '-'} | {e.category || 'Geral'}</p>
                </div>
                <p className="font-bold text-gray-900">{fmt(e.amount)}</p>
              </div>
            ))}
            {pendingExpenses.length === 0 && <p className="text-center text-gray-400 py-4 text-sm">Nenhuma conta a pagar</p>}
          </div>
        </div>
      </div>

      {/* Stats footer */}
      <div className="mt-8 flex gap-4">
        <div className="bg-white rounded-lg border px-4 py-3 text-center flex-1">
          <p className="text-2xl font-bold text-gray-900">{summary?.contractsActive || 0}</p>
          <p className="text-xs text-gray-400">Contratos Ativos</p>
        </div>
        <div className="bg-white rounded-lg border px-4 py-3 text-center flex-1">
          <p className="text-2xl font-bold text-gray-900">{summary?.contractsCompleted || 0}</p>
          <p className="text-xs text-gray-400">Contratos Concluidos</p>
        </div>
      </div>
    </div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import {
  Building2,
  Users,
  DollarSign,
  FileText,
  FileSignature,
  CheckCircle2,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { adminApi, type AdminStats } from '../../lib/adminApi'

const formatCurrency = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('pt-BR')

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await adminApi.stats()
      setStats(data)
    } catch {
      setError('Erro ao carregar estatisticas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-500">
        <AlertTriangle className="h-10 w-10 text-amber-500" />
        <p>{error}</p>
        <button onClick={loadStats} className="text-sm text-indigo-600 hover:underline">
          Tentar novamente
        </button>
      </div>
    )
  }

  if (!stats) return null

  const kpis = [
    { label: 'Total Clinicas', value: stats.totalCompanies, icon: Building2, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Clinicas Ativas', value: stats.activeCompanies, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Usuarios', value: stats.totalUsers, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Receita Total', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'text-green-600 bg-green-50' },
    { label: 'Templates Globais', value: stats.globalTemplates, icon: FileText, color: 'text-violet-600 bg-violet-50' },
    { label: 'Docs Assinados', value: stats.signedDocuments, icon: FileSignature, color: 'text-amber-600 bg-amber-50' },
  ]

  const planLabel: Record<string, string> = {
    documents: 'Documentos',
    clinic: 'Clinica',
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Admin</h1>
        <p className="text-sm text-slate-500 mt-1">Visao geral da plataforma DocGen</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map(kpi => (
          <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={cn('inline-flex items-center justify-center h-10 w-10 rounded-lg mb-3', kpi.color)}>
              <kpi.icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-slate-500 mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Companies */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Clinicas Recentes</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">Nome</th>
                  <th className="px-5 py-3 font-medium">Plano</th>
                  <th className="px-5 py-3 font-medium text-right">Creditos</th>
                  <th className="px-5 py-3 font-medium text-right">Usuarios</th>
                  <th className="px-5 py-3 font-medium text-right">Criado</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentCompanies?.length ? (
                  stats.recentCompanies.map(c => (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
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
                      <td className="px-5 py-3 text-right text-slate-500">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      Nenhuma clinica cadastrada
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Plan Distribution */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Distribuicao por Plano</h2>
          </div>
          <div className="p-5 space-y-4">
            {stats.planDistribution?.length ? (
              stats.planDistribution.map(item => {
                const total = stats.planDistribution.reduce((s, i) => s + i.count, 0)
                const pct = total > 0 ? Math.round((item.count / total) * 100) : 0
                return (
                  <div key={item.plan}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">
                        {planLabel[item.plan] || item.plan}
                      </span>
                      <span className="text-sm text-slate-500">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          item.plan === 'clinic' ? 'bg-indigo-600' : 'bg-slate-400'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-slate-400 text-center py-6">Sem dados</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

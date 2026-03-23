import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Link2,
  FileSignature,
  Clock,
  Plus,
  ArrowRight,
  TrendingUp,
  Calendar,
  DollarSign,
  Users,
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Stethoscope,
  Crown,
} from 'lucide-react'
import { templatesApi, formsApi, documentsApi, appointmentsApi, contractsApi, financialApi, type FormLink, type Document, type Appointment } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { cn } from '../lib/utils'

// ---- Documents-only dashboard (plan: documents) ----

function DocumentsDashboard() {
  const navigate = useNavigate()
  const { company } = useAuth()
  const [stats, setStats] = useState({ totalTemplates: 0, formLinksSent: 0, documentsSigned: 0, pendingSignatures: 0 })
  const [recentForms, setRecentForms] = useState<FormLink[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([templatesApi.list(), formsApi.list(), documentsApi.list()])
      .then(([templates, forms, documents]) => {
        setStats({
          totalTemplates: templates.length,
          formLinksSent: forms.length,
          documentsSigned: documents.filter((d: Document) => d.status === 'signed').length,
          pendingSignatures: documents.filter((d: Document) => d.status === 'sent').length,
        })
        setRecentForms(forms.slice(0, 5))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const statCards = [
    { label: 'Templates', value: stats.totalTemplates, icon: FileText, bg: 'bg-blue-50', text: 'text-blue-600' },
    { label: 'Formulários Enviados', value: stats.formLinksSent, icon: Link2, bg: 'bg-primary-50', text: 'text-primary-600' },
    { label: 'Documentos Assinados', value: stats.documentsSigned, icon: FileSignature, bg: 'bg-green-50', text: 'text-green-600' },
    { label: 'Aguardando Assinatura', value: stats.pendingSignatures, icon: Clock, bg: 'bg-orange-50', text: 'text-orange-600' },
  ]

  const statusColors: Record<string, string> = { pending: 'badge-pending', filled: 'badge-filled', signed: 'badge-signed', cancelled: 'badge-cancelled' }
  const statusLabels: Record<string, string> = { pending: 'Pendente', filled: 'Preenchido', signed: 'Assinado', cancelled: 'Cancelado' }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Visão geral do sistema de geração de documentos</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${card.text}`} />
                </div>
                <TrendingUp className="w-4 h-4 text-gray-300" />
              </div>
              <div className="text-3xl font-bold text-gray-900">{card.value}</div>
              <div className="text-sm text-gray-500 mt-1">{card.label}</div>
            </div>
          )
        })}
      </div>

      {/* Upgrade Banner */}
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />
        <div className="relative flex items-center justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="w-5 h-5 text-yellow-300" />
              <span className="text-xs font-semibold uppercase tracking-wider text-pink-200">Upgrade disponível</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Transforme sua clínica com a Gestão Completa</h3>
            <p className="text-sm text-pink-100 mb-4 max-w-lg">
              Agenda inteligente, contratos com sessões automáticas, gestão financeira, prontuário eletrônico e muito mais. Tudo integrado com seus documentos.
            </p>
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/settings/plans')}
                className="flex items-center gap-2 px-5 py-2.5 bg-white text-pink-600 rounded-xl text-sm font-bold hover:bg-pink-50 transition-colors shadow-lg"
              >
                <Sparkles className="w-4 h-4" /> Conhecer plano Gestão
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-sm text-pink-200">A partir de <strong className="text-white">R$ 89,90/mês</strong></span>
            </div>
          </div>
          <div className="hidden lg:flex flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5">
              <Calendar className="w-4 h-4" /> Agenda por profissional
            </div>
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5">
              <Stethoscope className="w-4 h-4" /> Gestão de procedimentos
            </div>
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5">
              <DollarSign className="w-4 h-4" /> Financeiro completo
            </div>
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5">
              <ClipboardList className="w-4 h-4" /> Contratos e sessões
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Ações Rápidas</h2>
          <div className="space-y-2">
            <button onClick={() => navigate('/templates/new')} className="w-full flex items-center justify-between px-4 py-3 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-colors text-sm font-medium">
              <span className="flex items-center gap-2"><Plus className="w-4 h-4" />Criar novo template</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => navigate('/forms')} className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium">
              <span className="flex items-center gap-2"><Link2 className="w-4 h-4" />Gerar link de formulário</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => navigate('/templates')} className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium">
              <span className="flex items-center gap-2"><FileText className="w-4 h-4" />Ver todos os templates</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {company && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Sua clínica</h3>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-600 font-bold text-sm">{company.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{company.name}</p>
                  <p className="text-xs text-gray-400">{company.slug}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Formulários Recentes</h2>
            <button onClick={() => navigate('/forms')} className="text-xs text-primary-600 hover:text-primary-700 font-medium">Ver todos</button>
          </div>
          {recentForms.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-36 text-center">
              <Link2 className="w-8 h-8 text-gray-300 mb-2" />
              <p className="text-sm text-gray-500">Nenhum formulário enviado ainda</p>
              <button onClick={() => navigate('/forms')} className="mt-2 text-xs text-primary-600 hover:underline">Criar primeiro formulário</button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentForms.map(form => (
                <div key={form.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800 truncate">{form.recipientName || 'Destinatário não informado'}</p>
                    <p className="text-xs text-gray-400 truncate">{form.template?.name || 'Template removido'}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span className={statusColors[form.status] || 'badge bg-gray-100 text-gray-600'}>{statusLabels[form.status] || form.status}</span>
                    {form.document && (
                      <button onClick={() => navigate(`/documents/${form.document!.id}/view`)} className="text-xs text-primary-600 hover:underline font-medium">Ver</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- Clinic dashboard (plan: clinic) ----

const APPT_STATUS_COLORS: Record<string, string> = {
  scheduled: 'text-blue-500',
  confirmed: 'text-green-500',
  in_progress: 'text-orange-500',
  completed: 'text-green-600',
  cancelled: 'text-red-400',
  no_show: 'text-gray-400',
}

const APPT_STATUS_LABELS: Record<string, string> = {
  scheduled: 'Agendado',
  confirmed: 'Confirmado',
  in_progress: 'Em Atend.',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  no_show: 'Faltou',
}

function ClinicDashboard() {
  const navigate = useNavigate()
  const { company } = useAuth()
  const [loading, setLoading] = useState(true)
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([])
  const [financialSummary, setFinancialSummary] = useState<any>(null)
  const [contractStats, setContractStats] = useState({ active: 0, total: 0 })
  const [docStats, setDocStats] = useState({ pending: 0, signed: 0 })

  useEffect(() => {
    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString()
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString()

    Promise.all([
      appointmentsApi.list({ start, end }).catch(() => []),
      financialApi.summary().catch(() => null),
      contractsApi.list().catch(() => []),
      documentsApi.list().catch(() => []),
    ]).then(([appts, fin, contracts, docs]) => {
      setTodayAppointments((appts as Appointment[]).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()))
      setFinancialSummary(fin)
      const contractList = contracts as any[]
      setContractStats({
        active: contractList.filter(c => c.status === 'active').length,
        total: contractList.length,
      })
      const docList = docs as Document[]
      setDocStats({
        pending: docList.filter(d => d.status === 'sent' || d.status === 'generated').length,
        signed: docList.filter(d => d.status === 'signed').length,
      })
    }).finally(() => setLoading(false))
  }, [])

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>

  const confirmedToday = todayAppointments.filter(a => !['cancelled', 'no_show'].includes(a.status)).length
  const completedToday = todayAppointments.filter(a => a.status === 'completed').length

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Olá, {company?.name}</h1>
          <p className="text-gray-500 mt-1">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/schedule')} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-pink-600 border border-pink-200 rounded-lg hover:bg-pink-50">
            <Calendar className="w-4 h-4" /> Agenda
          </button>
          <button onClick={() => navigate('/contracts/new')} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-pink-600 rounded-lg hover:bg-pink-700">
            <Plus className="w-4 h-4" /> Novo Contrato
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{confirmedToday}</p>
          <p className="text-sm text-gray-500">Agendamentos hoje</p>
          {completedToday > 0 && <p className="text-xs text-green-600 mt-1">{completedToday} concluído(s)</p>}
        </div>

        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{contractStats.active}</p>
          <p className="text-sm text-gray-500">Contratos ativos</p>
          <p className="text-xs text-gray-400 mt-1">{contractStats.total} total</p>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-pink-50 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-pink-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{financialSummary ? fmt(financialSummary.revenue || 0) : 'R$ 0'}</p>
          <p className="text-sm text-gray-500">Receita confirmada</p>
          {financialSummary?.pendingReceivables > 0 && (
            <p className="text-xs text-orange-600 mt-1">{fmt(financialSummary.pendingReceivables)} pendente</p>
          )}
        </div>

        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <FileSignature className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{docStats.signed}</p>
          <p className="text-sm text-gray-500">Docs assinados</p>
          {docStats.pending > 0 && <p className="text-xs text-orange-600 mt-1">{docStats.pending} aguardando</p>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's schedule */}
        <div className="bg-white rounded-xl border">
          <div className="flex items-center justify-between p-5 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Agenda do Dia</h2>
            <button onClick={() => navigate('/schedule')} className="text-xs text-pink-600 hover:text-pink-700 font-medium">Ver completa</button>
          </div>
          <div className="p-5">
            {todayAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum agendamento para hoje</p>
                <button onClick={() => navigate('/schedule')} className="mt-2 text-xs text-pink-600 hover:underline">Abrir agenda</button>
              </div>
            ) : (
              <div className="space-y-3">
                {todayAppointments.map(appt => {
                  const time = new Date(appt.scheduledAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                  const isActive = ['scheduled', 'confirmed', 'in_progress'].includes(appt.status)
                  return (
                    <div key={appt.id} className={cn('flex items-center gap-3 p-3 rounded-lg border', isActive ? 'border-gray-200' : 'border-gray-100 opacity-60')}>
                      <div className="text-center flex-shrink-0 w-14">
                        <p className="text-lg font-bold text-gray-900">{time}</p>
                        <p className="text-[10px] text-gray-400">{appt.durationMinutes}min</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{appt.patient?.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {appt.procedure?.name || 'Consulta'} - {appt.professional?.name}
                        </p>
                      </div>
                      <span className={cn('text-xs font-medium', APPT_STATUS_COLORS[appt.status] || 'text-gray-400')}>
                        {APPT_STATUS_LABELS[appt.status] || appt.status}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Quick actions + recent activity */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Ações Rápidas</h2>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => navigate('/contracts/new')} className="flex items-center gap-2 px-3 py-3 bg-pink-50 text-pink-700 rounded-lg hover:bg-pink-100 text-sm font-medium">
                <ClipboardList className="w-4 h-4" /> Novo Contrato
              </button>
              <button onClick={() => navigate('/schedule')} className="flex items-center gap-2 px-3 py-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm font-medium">
                <Calendar className="w-4 h-4" /> Agendar
              </button>
              <button onClick={() => navigate('/patients/new')} className="flex items-center gap-2 px-3 py-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm font-medium">
                <Users className="w-4 h-4" /> Novo Paciente
              </button>
              <button onClick={() => navigate('/templates/new')} className="flex items-center gap-2 px-3 py-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 text-sm font-medium">
                <FileText className="w-4 h-4" /> Novo Template
              </button>
            </div>
          </div>

          {/* Financial summary */}
          {financialSummary && (
            <div className="bg-white rounded-xl border p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Resumo Financeiro</h2>
                <button onClick={() => navigate('/financial')} className="text-xs text-pink-600 hover:text-pink-700 font-medium">Ver detalhes</button>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-gray-600">Recebido</span>
                  </div>
                  <span className="text-sm font-semibold text-green-600">{fmt(financialSummary.revenue || 0)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-500" />
                    <span className="text-sm text-gray-600">A Receber</span>
                  </div>
                  <span className="text-sm font-semibold text-orange-600">{fmt(financialSummary.pendingReceivables || 0)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500" />
                    <span className="text-sm text-gray-600">Despesas</span>
                  </div>
                  <span className="text-sm font-semibold text-red-600">{fmt(financialSummary.expenses || 0)}</span>
                </div>
                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-900">Saldo</span>
                    <span className={cn('text-sm font-bold', (financialSummary.netResult || 0) >= 0 ? 'text-green-600' : 'text-red-600')}>
                      {fmt(financialSummary.netResult || 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- Main Dashboard Router ----

export default function Dashboard() {
  const { company } = useAuth()
  const plan = company?.plan || 'documents'

  if (plan === 'clinic') return <ClinicDashboard />
  return <DocumentsDashboard />
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check,
  FileText,
  Calendar,
  Users,
  DollarSign,
  Stethoscope,
  ClipboardList,
  Sparkles,
  ArrowRight,
  Crown,
} from 'lucide-react'
import { companiesApi } from '../lib/api'
import { useAuth } from '../contexts/AuthContext'
import { cn } from '../lib/utils'

const PLAN_FEATURES = {
  documents: {
    name: 'Documentos',
    description: 'Gestão de documentos e assinatura digital',
    price: 'R$ 9,90',
    period: '/mês',
    color: 'border-blue-200 bg-blue-50',
    buttonClass: 'bg-blue-600 hover:bg-blue-700',
    features: [
      { icon: FileText, text: 'Templates ilimitados' },
      { icon: FileText, text: 'Formulários dinâmicos' },
      { icon: FileText, text: 'Geração de PDF' },
      { icon: FileText, text: 'Assinatura digital via ZapSign' },
      { icon: Users, text: 'Multi-usuários' },
      { icon: FileText, text: 'Treinamentos em vídeo' },
    ],
  },
  clinic: {
    name: 'Gestão Completa',
    description: 'Documentos + gestão completa da clínica',
    price: 'R$ 89,90',
    period: '/mês',
    color: 'border-pink-300 bg-gradient-to-br from-pink-50 to-rose-50',
    buttonClass: 'bg-pink-600 hover:bg-pink-700',
    features: [
      { icon: Check, text: 'Tudo do plano Documentos' },
      { icon: Calendar, text: 'Agenda inteligente por profissional' },
      { icon: Users, text: 'Cadastro de pacientes' },
      { icon: Stethoscope, text: 'Profissionais e procedimentos' },
      { icon: ClipboardList, text: 'Contratos com sessões automáticas' },
      { icon: FileText, text: 'Documentos automáticos por contrato' },
      { icon: DollarSign, text: 'Gestão financeira completa' },
      { icon: FileText, text: 'Prontuário eletrônico' },
      { icon: Sparkles, text: 'Orientações pré/pós procedimento' },
    ],
  },
}

export default function Plans() {
  const navigate = useNavigate()
  const { company, updateCompany } = useAuth()
  const [upgrading, setUpgrading] = useState(false)
  const [success, setSuccess] = useState(false)

  const currentPlan = company?.plan || 'documents'

  async function handleUpgrade(plan: 'documents' | 'clinic') {
    if (plan === currentPlan) return
    setUpgrading(true)
    try {
      const updated = await companiesApi.upgradePlan(plan)
      updateCompany({ ...company!, plan: updated.plan })
      setSuccess(true)
      setTimeout(() => {
        navigate('/dashboard')
        window.location.reload()
      }, 1500)
    } catch {
      alert('Erro ao alterar plano. Tente novamente.')
    } finally {
      setUpgrading(false)
    }
  }

  if (success) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
          <Check className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Plano atualizado!</h2>
        <p className="text-gray-500 mt-2">Redirecionando para o dashboard...</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Planos</h1>
        <p className="text-gray-500 mt-2">Escolha o plano ideal para sua clínica</p>
        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 text-sm">
          <span className="text-gray-500">Plano atual:</span>
          <span className="font-semibold text-gray-900">{PLAN_FEATURES[currentPlan].name}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {(Object.entries(PLAN_FEATURES) as Array<['documents' | 'clinic', typeof PLAN_FEATURES.documents]>).map(([key, plan]) => {
          const isCurrent = key === currentPlan
          const isUpgrade = key === 'clinic' && currentPlan === 'documents'
          const isDowngrade = key === 'documents' && currentPlan === 'clinic'

          return (
            <div
              key={key}
              className={cn(
                'rounded-2xl border-2 p-6 relative transition-shadow',
                plan.color,
                isUpgrade && 'ring-2 ring-pink-400 shadow-lg',
              )}
            >
              {isUpgrade && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 rounded-full bg-pink-600 text-white text-xs font-semibold">
                  <Crown className="w-3 h-3" /> Recomendado
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-gray-900">{plan.price}</span>
                  <span className="text-gray-500 text-sm">{plan.period}</span>
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feat, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className={cn('w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0', key === 'clinic' ? 'bg-pink-100' : 'bg-blue-100')}>
                      <feat.icon className={cn('w-3 h-3', key === 'clinic' ? 'text-pink-600' : 'text-blue-600')} />
                    </div>
                    <span className="text-sm text-gray-700">{feat.text}</span>
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="w-full py-3 rounded-xl text-center text-sm font-medium bg-gray-100 text-gray-500">
                  Plano Atual
                </div>
              ) : isUpgrade ? (
                <button
                  onClick={() => handleUpgrade('clinic')}
                  disabled={upgrading}
                  className={cn(
                    'w-full py-3 rounded-xl text-center text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50',
                    plan.buttonClass,
                  )}
                >
                  {upgrading ? 'Processando...' : (
                    <>Fazer Upgrade <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              ) : isDowngrade ? (
                <button
                  onClick={() => handleUpgrade('documents')}
                  disabled={upgrading}
                  className="w-full py-3 rounded-xl text-center text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  {upgrading ? 'Processando...' : 'Fazer Downgrade'}
                </button>
              ) : null}
            </div>
          )
        })}
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs text-gray-400">
          Todos os planos incluem suporte por e-mail. Alterações de plano são aplicadas imediatamente.
        </p>
      </div>
    </div>
  )
}

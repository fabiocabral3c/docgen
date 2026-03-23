import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, AlertCircle, Loader2, ChevronRight, ChevronLeft, Sparkles } from 'lucide-react'
import { formsApi, type PublicFormData, type TemplateVariable } from '../lib/api'
import DynamicForm from '../components/DynamicForm'
import { formatDate } from '../lib/utils'

type Step = 'welcome' | 'form' | 'review' | 'success' | 'error' | 'loading'

const FIELDS_PER_STEP = 5

export default function PublicForm() {
  const { token } = useParams<{ token: string }>()
  const [step, setStep] = useState<Step>('loading')
  const [formData, setFormData] = useState<PublicFormData | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [currentPage, setCurrentPage] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitResult, setSubmitResult] = useState<{
    zapSignUrl?: string
    pdfPath?: string
  } | null>(null)

  useEffect(() => {
    if (token) loadForm()
  }, [token])

  async function loadForm() {
    try {
      const data = await formsApi.getPublic(token!)
      setFormData(data)
      // Pre-fill from system data and recipient info
      const initial: Record<string, string> = {}
      if (data.prefilled) {
        for (const [k, v] of Object.entries(data.prefilled)) {
          if (v) initial[k] = v as string
        }
      }
      if (data.recipientName) initial.nome_paciente = data.recipientName
      if (data.recipientEmail) {
        initial.email_paciente = data.recipientEmail
        initial.email = data.recipientEmail
      }
      setValues(prev => ({ ...prev, ...initial }))
      setStep('welcome')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string; status?: string } } }
      const msg = axiosErr?.response?.data?.error || 'Formulário não encontrado ou expirado.'
      setErrorMessage(msg)
      setStep('error')
    }
  }

  const allVariables: (TemplateVariable & { system?: boolean; prefilled?: string })[] = formData?.template?.variables || []

  // Separate pre-filled system vars from manual ones
  const prefilledVars = allVariables.filter(v => v.system && v.prefilled)
  const manualVars = allVariables.filter(v => !(v.system && v.prefilled))
  // Use manual vars for the form pages (user needs to fill these)
  const variables = manualVars

  // Group variables into pages
  const pages: TemplateVariable[][] = []
  for (let i = 0; i < variables.length; i += FIELDS_PER_STEP) {
    pages.push(variables.slice(i, i + FIELDS_PER_STEP))
  }
  const totalPages = pages.length
  const overallProgress =
    totalPages === 0 ? 100 : Math.round(((currentPage + 1) / totalPages) * 100)

  function handleFieldChange(key: string, value: string) {
    setValues(prev => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  function validatePage(pageIndex: number): boolean {
    const pageVars = pages[pageIndex] || []
    const newErrors: Record<string, string> = {}
    for (const v of pageVars) {
      if (v.required && !values[v.key]?.trim()) {
        newErrors[v.key] = 'Este campo é obrigatório'
      }
      if (v.type === 'email' && values[v.key] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values[v.key])) {
        newErrors[v.key] = 'E-mail inválido'
      }
      if (v.type === 'cpf' && values[v.key] && values[v.key].replace(/\D/g, '').length < 11) {
        newErrors[v.key] = 'CPF deve ter 11 dígitos'
      }
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  function handleNextPage() {
    if (!validatePage(currentPage)) return
    if (currentPage < totalPages - 1) {
      setCurrentPage(p => p + 1)
    } else {
      setStep('review')
    }
  }

  function handleBackPage() {
    if (currentPage > 0) {
      setCurrentPage(p => p - 1)
    } else {
      setStep('welcome')
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    try {
      const result = await formsApi.submit(token!, values)
      setSubmitResult(result.document)
      setStep('success')
    } catch (err) {
      setErrorMessage('Erro ao enviar formulário. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  // ---- Render steps ----

  if (step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    )
  }

  if (step === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Formulário indisponível</h2>
          <p className="text-gray-500">{errorMessage}</p>
        </div>
      </div>
    )
  }

  if (!formData) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-pink-50 flex flex-col">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-base leading-none">
                {formData.company.name}
              </span>
            </div>
          </div>
          {step === 'form' && totalPages > 1 && (
            <div className="text-sm text-gray-500">
              Página {currentPage + 1} de {totalPages}
            </div>
          )}
        </div>
      </div>

      {/* Progress bar (form step only) */}
      {step === 'form' && (
        <div className="h-1 bg-gray-200">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      )}

      <div className="flex-1 flex items-start justify-center py-12 px-4">
        <div className="w-full max-w-2xl">

          {/* WELCOME STEP */}
          {step === 'welcome' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-br from-primary-600 to-primary-700 p-8 text-white text-center">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold mb-2">{formData.template.name}</h1>
                <p className="text-primary-100 text-sm">{formData.company.name}</p>
              </div>

              <div className="p-8">
                <div className="space-y-3 mb-8">
                  {formData.template.description && (
                    <p className="text-gray-600">{formData.template.description}</p>
                  )}
                  <p className="text-gray-500 text-sm">
                    Você está prestes a preencher um formulário com{' '}
                    <strong>{variables.length} campos</strong>. O processo leva
                    aproximadamente <strong>2–5 minutos</strong>.
                  </p>

                  {formData.recipientName && (
                    <div className="bg-primary-50 rounded-lg px-4 py-3 text-sm text-primary-700">
                      Olá, <strong>{formData.recipientName}</strong>! Este formulário foi preparado especialmente para você.
                    </div>
                  )}

                  {formData.expiresAt && (
                    <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      Este link expira em {formatDate(formData.expiresAt)}
                    </div>
                  )}
                </div>

                <div className="space-y-3 mb-8">
                  <h3 className="font-medium text-gray-700 text-sm">O que acontece após o preenchimento:</h3>
                  {[
                    'Seus dados serão usados para gerar o documento',
                    'O documento será enviado para assinatura digital',
                    'Você receberá o link de assinatura por e-mail',
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary-600">{i + 1}</span>
                      </div>
                      <p className="text-sm text-gray-600">{item}</p>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => setStep('form')}
                  className="w-full py-3 px-6 bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-xl font-semibold text-base hover:from-primary-700 hover:to-primary-600 transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  Começar preenchimento
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* FORM STEP */}
          {step === 'form' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="px-8 py-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">
                  {totalPages > 1
                    ? `Seção ${currentPage + 1}: Informações ${currentPage === 0 ? 'Pessoais' : currentPage === 1 ? 'do Procedimento' : 'Complementares'}`
                    : 'Preencha os campos abaixo'}
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Os campos marcados com * são obrigatórios
                </p>
              </div>

              <div className="p-8">
                <DynamicForm
                  variables={pages[currentPage] || []}
                  values={values}
                  onChange={handleFieldChange}
                  errors={errors}
                />
              </div>

              <div className="px-8 py-5 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={handleBackPage}
                  className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm font-medium transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Voltar
                </button>

                <button
                  onClick={handleNextPage}
                  className="py-2.5 px-6 bg-primary-600 text-white rounded-xl font-medium text-sm hover:bg-primary-700 transition-colors flex items-center gap-2"
                >
                  {currentPage < totalPages - 1 ? 'Próximo' : 'Revisar'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* REVIEW STEP */}
          {step === 'review' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="px-8 py-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">Revise suas informações</h2>
                <p className="text-sm text-gray-400 mt-1">
                  Confirme os dados antes de enviar
                </p>
              </div>

              <div className="p-8">
                {/* Pre-filled system data (read-only) */}
                {prefilledVars.length > 0 && (
                  <div className="mb-6">
                    <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-3">Dados do sistema</p>
                    <div className="bg-indigo-50 rounded-xl p-4 space-y-2">
                      {prefilledVars.map(v => (
                        <div key={v.key} className="flex items-start gap-3">
                          <div className="min-w-[140px] flex-shrink-0">
                            <p className="text-xs font-medium text-indigo-500">{v.label}</p>
                          </div>
                          <p className="text-sm text-indigo-800">{values[v.key] || v.prefilled || '—'}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual fields */}
                <div className="space-y-3">
                  {variables.map(variable => (
                    <div
                      key={variable.key}
                      className="flex items-start gap-3 py-2.5 border-b border-gray-50 last:border-0"
                    >
                      <div className="min-w-[140px] flex-shrink-0">
                        <p className="text-xs font-medium text-gray-500">{variable.label}</p>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-800">
                          {values[variable.key] || (
                            <span className="text-gray-300 italic">Não preenchido</span>
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-8 py-5 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => {
                    setCurrentPage(totalPages - 1)
                    setStep('form')
                  }}
                  className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm font-medium transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Editar
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="py-3 px-8 bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-xl font-semibold text-sm hover:from-primary-700 hover:to-primary-600 transition-all shadow-sm flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      Confirmar e enviar
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {errorMessage && (
                <div className="mx-8 mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {errorMessage}
                </div>
              )}
            </div>
          )}

          {/* SUCCESS STEP */}
          {step === 'success' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden text-center">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-10 text-white">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Formulário enviado!</h2>
                <p className="text-green-100">Seu documento foi gerado com sucesso</p>
              </div>

              <div className="p-8">
                <div className="space-y-4 mb-6">
                  <p className="text-gray-600">
                    Seu documento foi gerado e está pronto. Verifique seu e-mail para receber o
                    link de assinatura digital.
                  </p>

                  {submitResult?.zapSignUrl && (
                    <div className="bg-primary-50 rounded-xl p-4 text-left">
                      <p className="text-sm font-medium text-primary-700 mb-2">
                        Assine agora pelo link abaixo:
                      </p>
                      <a
                        href={submitResult.zapSignUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-primary-600 hover:underline break-all"
                      >
                        {submitResult.zapSignUrl}
                      </a>
                    </div>
                  )}

                  {!submitResult?.zapSignUrl && (
                    <div className="bg-blue-50 rounded-xl p-4 text-left">
                      <p className="text-sm text-blue-700">
                        O documento foi gerado. A assinatura digital será configurada em breve.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Você pode fechar esta janela
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

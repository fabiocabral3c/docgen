import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, ExternalLink, CheckCircle, Clock, FileText, Loader2, AlertCircle } from 'lucide-react'
import { documentsApi, type Document, type FormLink } from '../lib/api'

interface DocumentWithFormLink extends Document {
  formLink?: FormLink & {
    template?: { name: string }
    company?: { name: string }
  }
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  generated: {
    label: 'Gerado',
    color: 'bg-blue-100 text-blue-700',
    icon: <FileText className="w-4 h-4" />,
  },
  sent: {
    label: 'Enviado para Assinatura',
    color: 'bg-orange-100 text-orange-700',
    icon: <Clock className="w-4 h-4" />,
  },
  signed: {
    label: 'Assinado',
    color: 'bg-green-100 text-green-700',
    icon: <CheckCircle className="w-4 h-4" />,
  },
  cancelled: {
    label: 'Cancelado',
    color: 'bg-red-100 text-red-700',
    icon: <AlertCircle className="w-4 h-4" />,
  },
}

const timelineSteps = [
  { key: 'generated', label: 'Documento Gerado' },
  { key: 'sent', label: 'Enviado para Assinatura' },
  { key: 'signed', label: 'Assinado' },
]

const stepOrder = ['generated', 'sent', 'signed']

export default function DocumentViewer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [doc, setDoc] = useState<DocumentWithFormLink | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pdfLoading, setPdfLoading] = useState(true)
  const [pdfError, setPdfError] = useState(false)

  useEffect(() => {
    if (!id) return
    loadDocument()
  }, [id])

  async function loadDocument() {
    try {
      const data = await documentsApi.get(id!)
      setDoc(data as DocumentWithFormLink)
    } catch (err) {
      setError('Documento não encontrado')
    } finally {
      setLoading(false)
    }
  }

  function getPdfUrl(): string {
    if (!doc) return ''
    // pdfPath may be a full path like ./uploads/file.pdf or just a filename
    const filename = doc.pdfPath.split('/').pop()
    return `/uploads/${filename}`
  }

  function getDownloadUrl(): string {
    return getPdfUrl()
  }

  const currentStepIndex = doc ? stepOrder.indexOf(doc.status) : -1

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    )
  }

  if (error || !doc) {
    return (
      <div className="p-8 flex flex-col items-center justify-center h-64">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h2 className="text-lg font-semibold text-gray-700">{error || 'Documento não encontrado'}</h2>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-pink-600 hover:underline text-sm flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>
      </div>
    )
  }

  const statusInfo = statusConfig[doc.status] || statusConfig['generated']
  const formLink = doc.formLink

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-5 border-b border-gray-100">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-500 hover:text-gray-800 text-sm transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <h1 className="text-base font-bold text-gray-900">Visualizar Documento</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Status</p>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusInfo.color}`}>
              {statusInfo.icon}
              {statusInfo.label}
            </span>
          </div>

          {/* Recipient */}
          {formLink && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Destinatário</p>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm font-medium text-gray-800">
                  {formLink.recipientName || <span className="text-gray-400 italic">Não informado</span>}
                </p>
                {formLink.recipientEmail && (
                  <p className="text-xs text-gray-500 mt-0.5">{formLink.recipientEmail}</p>
                )}
              </div>
            </div>
          )}

          {/* Template */}
          {formLink?.template && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Template</p>
              <p className="text-sm text-gray-700">{formLink.template.name}</p>
            </div>
          )}

          {/* Company */}
          {formLink?.company && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Clínica</p>
              <p className="text-sm text-gray-700">{formLink.company.name}</p>
            </div>
          )}

          {/* Dates */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Datas</p>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Gerado em</span>
                <span className="text-gray-700">{new Date(doc.createdAt).toLocaleDateString('pt-BR')}</span>
              </div>
              {doc.signedAt && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Assinado em</span>
                  <span className="text-green-700 font-medium">{new Date(doc.signedAt).toLocaleDateString('pt-BR')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Histórico</p>
            <div className="space-y-0">
              {timelineSteps.map((step, index) => {
                const isDone = currentStepIndex >= index
                const isCurrent = currentStepIndex === index
                const isLast = index === timelineSteps.length - 1
                return (
                  <div key={step.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isDone
                          ? isCurrent
                            ? 'bg-pink-500'
                            : 'bg-green-500'
                          : 'bg-gray-200'
                      }`}>
                        {isDone && (
                          <div className="w-2 h-2 bg-white rounded-full" />
                        )}
                      </div>
                      {!isLast && (
                        <div className={`w-px flex-1 my-1 ${isDone && currentStepIndex > index ? 'bg-green-300' : 'bg-gray-200'}`} style={{ minHeight: '16px' }} />
                      )}
                    </div>
                    <div className={`pb-3 ${isLast ? '' : ''}`}>
                      <p className={`text-xs font-medium ${isDone ? isCurrent ? 'text-pink-600' : 'text-green-700' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ZapSign URL */}
          {doc.zapSignUrl && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Assinatura</p>
              <a
                href={doc.zapSignUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-3 py-2 bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors text-sm font-medium"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir no ZapSign
              </a>
            </div>
          )}
        </div>

        {/* Download button */}
        <div className="p-5 border-t border-gray-100">
          <a
            href={getDownloadUrl()}
            download
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-xl hover:from-pink-600 hover:to-rose-700 transition-all font-medium text-sm"
          >
            <Download className="w-4 h-4" />
            Baixar PDF
          </a>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 bg-gray-100 flex flex-col">
        <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-2">
          <FileText className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-600">
            {formLink?.template?.name || 'Documento'} — {formLink?.recipientName || 'Destinatário não informado'}
          </span>
        </div>

        <div className="flex-1 relative">
          {pdfLoading && !pdfError && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-pink-500 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Carregando documento...</p>
              </div>
            </div>
          )}

          {pdfError && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-gray-600 mb-1">PDF não disponível para visualização</p>
                <p className="text-xs text-gray-400 mb-4">O documento pode estar sendo processado</p>
                <a
                  href={getDownloadUrl()}
                  download
                  className="inline-flex items-center gap-2 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors text-sm"
                >
                  <Download className="w-4 h-4" />
                  Baixar PDF
                </a>
              </div>
            </div>
          )}

          <iframe
            src={getPdfUrl()}
            className={`w-full h-full border-0 ${pdfLoading || pdfError ? 'opacity-0' : 'opacity-100'}`}
            title="Documento PDF"
            onLoad={() => setPdfLoading(false)}
            onError={() => { setPdfLoading(false); setPdfError(true) }}
          />
        </div>
      </div>
    </div>
  )
}

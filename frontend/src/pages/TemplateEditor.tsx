import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Eye, EyeOff, Loader2, ChevronDown, Zap } from 'lucide-react'
import { templatesApi, companiesApi, type TemplateVariable, type Company } from '../lib/api'
import TemplatePreview from '../components/TemplatePreview'
import { buildVariablesFromContent } from '../utils/templateParser'

export default function TemplateEditor() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEditing = Boolean(id)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState(DEFAULT_CONTENT)
  const [variables, setVariables] = useState<TemplateVariable[]>([])
  const [companyId, setCompanyId] = useState('')
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(true)
  const [showSysVars, setShowSysVars] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const SYSTEM_VARS = [
    { key: 'sys_paciente_nome', label: 'Nome do Paciente', group: 'Paciente' },
    { key: 'sys_paciente_cpf', label: 'CPF do Paciente', group: 'Paciente' },
    { key: 'sys_paciente_email', label: 'E-mail do Paciente', group: 'Paciente' },
    { key: 'sys_paciente_telefone', label: 'Telefone do Paciente', group: 'Paciente' },
    { key: 'sys_paciente_endereco', label: 'Endereço do Paciente', group: 'Paciente' },
    { key: 'sys_paciente_nascimento', label: 'Data de Nascimento', group: 'Paciente' },
    { key: 'sys_contrato_valor', label: 'Valor do Contrato', group: 'Contrato' },
    { key: 'sys_contrato_forma_pagamento', label: 'Forma de Pagamento', group: 'Contrato' },
    { key: 'sys_contrato_data', label: 'Data do Contrato', group: 'Contrato' },
    { key: 'sys_procedimento_nome', label: 'Procedimento/Pacote', group: 'Procedimento' },
    { key: 'sys_procedimento_descricao', label: 'Descrição', group: 'Procedimento' },
    { key: 'sys_total_sessoes', label: 'Total de Sessões', group: 'Procedimento' },
    { key: 'sys_profissional_nome', label: 'Nome do Profissional', group: 'Profissional' },
    { key: 'sys_profissional_registro', label: 'Registro Profissional', group: 'Profissional' },
    { key: 'sys_clinica_nome', label: 'Nome da Clínica', group: 'Clínica' },
    { key: 'sys_data_atual', label: 'Data Atual', group: 'Geral' },
  ]

  function insertSystemVar(key: string) {
    setContent(prev => prev + `{{${key}}}`)
    handleContentChange(content + `{{${key}}}`)
  }

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadInitialData()
  }, [id])

  async function loadInitialData() {
    setLoading(true)
    try {
      const compList = await companiesApi.list()
      setCompanies(compList)
      if (compList.length > 0) setCompanyId(compList[0].id)

      if (isEditing && id) {
        const template = await templatesApi.get(id)
        setName(template.name)
        setDescription(template.description || '')
        setContent(template.content)
        setCompanyId(template.companyId || '')
        try {
          setVariables(JSON.parse(template.variables || '[]'))
        } catch {
          setVariables(buildVariablesFromContent(template.content))
        }
      } else {
        setVariables(buildVariablesFromContent(DEFAULT_CONTENT))
      }
    } catch (err) {
      setError('Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  const handleContentChange = useCallback((newContent: string) => {
    setContent(newContent)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      const extracted = buildVariablesFromContent(newContent)
      setVariables(prev => {
        // Merge: keep existing variable configs, add new ones
        const existingMap = new Map(prev.map(v => [v.key, v]))
        return extracted.map(v => existingMap.get(v.key) || v)
      })
    }, 400)
  }, [])

  async function handleSave() {
    if (!name.trim()) {
      setError('Nome do template é obrigatório')
      return
    }
    if (!companyId) {
      setError('Selecione uma empresa')
      return
    }

    setSaving(true)
    setError(null)
    try {
      if (isEditing && id) {
        await templatesApi.update(id, { name, description, content, variables })
      } else {
        await templatesApi.create({ name, description, content, variables })
      }
      navigate('/templates')
    } catch (err) {
      setError('Erro ao salvar template')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/templates')}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-gray-600" />
          </button>
          <div>
            <h1 className="text-base font-semibold text-gray-900">
              {isEditing ? 'Editar Template' : 'Novo Template'}
            </h1>
            <p className="text-xs text-gray-400">Use {'{{nome_variavel}}'} para criar campos dinâmicos</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(p => !p)}
            className="btn-secondary"
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPreview ? 'Ocultar preview' : 'Mostrar preview'}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-3 px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex justify-between">
          {error}
          <button onClick={() => setError(null)} className="underline">fechar</button>
        </div>
      )}

      {/* Main editor area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Form + Editor */}
        <div className={`flex flex-col ${showPreview ? 'w-1/2' : 'w-full'} border-r border-gray-200`}>
          {/* Metadata fields */}
          <div className="p-4 bg-gray-50 border-b border-gray-200 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Nome do Template *</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="input"
                  placeholder="Ex: Contrato de Serviços"
                />
              </div>
              <div>
                <label className="label">Empresa *</label>
                <select
                  value={companyId}
                  onChange={e => setCompanyId(e.target.value)}
                  className="input"
                  disabled={isEditing}
                >
                  <option value="">Selecione...</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Descrição (opcional)</label>
              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="input"
                placeholder="Breve descrição do documento"
              />
            </div>
          </div>

          {/* HTML content editor */}
          <div className="flex-1 flex flex-col">
            {/* System Variables Panel */}
            <div className="border-b border-gray-100">
              <button
                type="button"
                onClick={() => setShowSysVars(!showSysVars)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Variáveis do Sistema (preenchimento automático)
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSysVars ? '' : '-rotate-90'}`} />
              </button>
              {showSysVars && (
                <div className="px-4 pb-3">
                  <p className="text-[11px] text-gray-400 mb-2">
                    Clique para inserir. Variáveis <code className="text-indigo-500">sys_</code> são preenchidas automaticamente quando o documento é gerado a partir de um contrato.
                    No plano Documentos, o paciente preenche manualmente.
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {SYSTEM_VARS.map(v => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => insertSystemVar(v.key)}
                        className="text-left px-2 py-1.5 text-[11px] rounded hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-colors group"
                        title={`Inserir {{${v.key}}}`}
                      >
                        <span className="text-indigo-600 font-mono group-hover:font-semibold">{`{{${v.key}}}`}</span>
                        <span className="block text-gray-400 truncate">{v.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 pt-3 pb-1 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Conteúdo HTML
              </span>
              <span className="text-xs text-gray-400">
                Sintaxe: <code className="bg-gray-100 px-1 rounded">{'{{variavel}}'}</code>
              </span>
            </div>
            <textarea
              value={content}
              onChange={e => handleContentChange(e.target.value)}
              className="flex-1 w-full p-4 font-mono text-sm text-gray-800 bg-white resize-none focus:outline-none focus:ring-0 border-0"
              spellCheck={false}
              style={{ fontFamily: "'Fira Code', 'Cascadia Code', monospace" }}
            />
          </div>
        </div>

        {/* Right: Variable preview */}
        {showPreview && (
          <div className="w-1/2 flex flex-col overflow-hidden">
            <div className="px-5 pt-4 pb-1">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Variáveis Detectadas
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <TemplatePreview
                variables={variables}
                onChange={setVariables}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


const DEFAULT_CONTENT = `<div class="document-header">
  <h1>Título do Documento</h1>
  <p>Documento gerado em {{data_contrato}}</p>
</div>

<div class="section">
  <h2>1. Identificação</h2>
  <p>Nome: <strong>{{nome_paciente}}</strong></p>
  <p>CPF: {{cpf_paciente}}</p>
  <p>E-mail: {{email}}</p>
  <p>Telefone: {{telefone}}</p>
</div>

<div class="section">
  <h2>2. Objeto</h2>
  <p>Procedimento: {{procedimento}}</p>
  <p>Descrição: {{descricao_procedimento}}</p>
</div>

<div class="signature-block">
  <div style="text-align:center;">
    <div style="border-top:1px solid #374151;width:200px;padding-top:8px;margin-top:60px;">
      <p>{{nome_paciente}}</p>
      <p>Paciente</p>
    </div>
  </div>
</div>
`

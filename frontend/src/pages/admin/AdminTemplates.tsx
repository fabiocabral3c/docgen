import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Plus,
  FileText,
  Pencil,
  Trash2,
  X,
  Loader2,
  Save,
  AlertTriangle,
  Code2,
  Zap,
  ChevronDown,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { adminApi, type AdminTemplate } from '../../lib/adminApi'

const formatDate = (d: string) => new Date(d).toLocaleDateString('pt-BR')

const categories = [
  { value: 'contrato', label: 'Contrato' },
  { value: 'consentimento', label: 'Consentimento' },
  { value: 'anamnese', label: 'Anamnese' },
  { value: 'outro', label: 'Outro' },
]

const categoryColors: Record<string, string> = {
  contrato: 'bg-indigo-50 text-indigo-700',
  consentimento: 'bg-amber-50 text-amber-700',
  anamnese: 'bg-emerald-50 text-emerald-700',
  outro: 'bg-slate-100 text-slate-700',
}

function extractVariables(content: string): string[] {
  const matches = content.match(/\{\{(\w+)\}\}/g)
  if (!matches) return []
  const unique = [...new Set(matches.map(m => m.replace(/\{\{|\}\}/g, '')))]
  return unique
}

interface TemplateFormData {
  name: string
  description: string
  category: string
  content: string
}

const emptyForm: TemplateFormData = {
  name: '',
  description: '',
  category: 'contrato',
  content: '',
}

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
  { key: 'sys_procedimento_descricao', label: 'Descrição do Procedimento', group: 'Procedimento' },
  { key: 'sys_total_sessoes', label: 'Total de Sessões', group: 'Procedimento' },
  { key: 'sys_profissional_nome', label: 'Nome do Profissional', group: 'Profissional' },
  { key: 'sys_profissional_registro', label: 'Registro Profissional', group: 'Profissional' },
  { key: 'sys_clinica_nome', label: 'Nome da Clínica', group: 'Clínica' },
  { key: 'sys_data_atual', label: 'Data Atual', group: 'Geral' },
]

const SYS_GROUPS = [...new Set(SYSTEM_VARS.map(v => v.group))]

export default function AdminTemplates() {
  const [templates, setTemplates] = useState<AdminTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<TemplateFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  const [showSysVars, setShowSysVars] = useState(true)

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  function insertVar(key: string) {
    setForm(prev => ({ ...prev, content: prev.content + `{{${key}}}` }))
  }

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true)
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (categoryFilter) params.category = categoryFilter
      const data = await adminApi.templates(params)
      setTemplates(data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [search, categoryFilter])

  useEffect(() => {
    const timeout = setTimeout(loadTemplates, 300)
    return () => clearTimeout(timeout)
  }, [loadTemplates])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (t: AdminTemplate) => {
    setEditingId(t.id)
    setForm({
      name: t.name,
      description: t.description || '',
      category: t.category,
      content: t.content,
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleSave = async () => {
    if (!form.name || !form.content) return
    try {
      setSaving(true)
      const variables = extractVariables(form.content).map(key => ({ key, label: key, type: 'text', required: true }))
      const payload = { ...form, variables, isGlobal: true }

      if (editingId) {
        await adminApi.updateTemplate(editingId, payload)
      } else {
        await adminApi.createTemplate(payload)
      }
      closeModal()
      loadTemplates()
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      setDeleting(true)
      await adminApi.deleteTemplate(deleteId)
      setDeleteId(null)
      loadTemplates()
    } catch {
      // silent
    } finally {
      setDeleting(false)
    }
  }

  const extractedVars = extractVariables(form.content)

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Templates Globais</h1>
          <p className="text-sm text-slate-500 mt-1">Templates disponibilizados para todas as clinicas</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Novo Template
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar templates..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Todas as categorias</option>
          {categories.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 bg-slate-50 border-b border-slate-200">
                  <th className="px-5 py-3 font-medium">Nome</th>
                  <th className="px-5 py-3 font-medium">Categoria</th>
                  <th className="px-5 py-3 font-medium text-right">Variaveis</th>
                  <th className="px-5 py-3 font-medium text-right">Criado</th>
                  <th className="px-5 py-3 font-medium text-right">Acoes</th>
                </tr>
              </thead>
              <tbody>
                {templates.length ? (
                  templates.map(t => {
                    const vars = (() => {
                      try {
                        return JSON.parse(t.variables)
                      } catch {
                        return []
                      }
                    })()
                    return (
                      <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-indigo-50 flex items-center justify-center">
                              <FileText className="h-4 w-4 text-indigo-600" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{t.name}</p>
                              {t.description && (
                                <p className="text-xs text-slate-500 truncate max-w-xs">{t.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', categoryColors[t.category] || categoryColors.outro)}>
                            {categories.find(c => c.value === t.category)?.label || t.category}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right text-slate-600">{vars.length}</td>
                        <td className="px-5 py-3 text-right text-slate-500">{formatDate(t.createdAt)}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(t)}
                              className="p-2 hover:bg-indigo-50 rounded-lg text-slate-500 hover:text-indigo-600 transition-colors"
                              title="Editar"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteId(t.id)}
                              className="p-2 hover:bg-red-50 rounded-lg text-slate-500 hover:text-red-600 transition-colors"
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                      Nenhum template encontrado
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={closeModal} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingId ? 'Editar Template' : 'Novo Template'}
                </h2>
                <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-lg">
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Nome do template"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Descricao</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Descricao breve"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Categoria</label>
                  <select
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {categories.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                {/* System Variables Catalog */}
                <div className="border border-indigo-200 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowSysVars(!showSysVars)}
                    className="w-full px-4 py-3 flex items-center justify-between bg-indigo-50 hover:bg-indigo-100 transition-colors"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-indigo-700">
                      <Zap className="w-4 h-4" />
                      Catálogo de Variáveis do Sistema
                    </span>
                    <ChevronDown className={cn('w-4 h-4 text-indigo-500 transition-transform', !showSysVars && '-rotate-90')} />
                  </button>
                  {showSysVars && (
                    <div className="p-4 bg-white border-t border-indigo-100">
                      <p className="text-xs text-slate-500 mb-3">
                        Clique em uma variável para inseri-la no conteúdo. Variáveis <code className="text-indigo-600 font-semibold">sys_</code> são
                        preenchidas automaticamente com dados do sistema quando o documento é gerado a partir de um contrato.
                        No plano Documentos (sem gestão), o paciente preenche manualmente.
                      </p>
                      <div className="space-y-3">
                        {SYS_GROUPS.map(group => (
                          <div key={group}>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{group}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {SYSTEM_VARS.filter(v => v.group === group).map(v => {
                                const isUsed = form.content.includes(`{{${v.key}}}`)
                                return (
                                  <button
                                    key={v.key}
                                    type="button"
                                    onClick={() => insertVar(v.key)}
                                    className={cn(
                                      'inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono border transition-colors',
                                      isUsed
                                        ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600'
                                    )}
                                    title={v.label}
                                  >
                                    {isUsed && <span className="text-indigo-500">✓</span>}
                                    {`{{${v.key}}}`}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Conteúdo (HTML)
                  </label>
                  <textarea
                    value={form.content}
                    onChange={e => setForm({ ...form, content: e.target.value })}
                    rows={12}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                    placeholder={'<p>Eu, {{sys_paciente_nome}}, CPF {{sys_paciente_cpf}}, autorizo...</p>'}
                  />
                </div>

                {/* Auto-extracted variables */}
                {extractedVars.length > 0 && (
                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Code2 className="h-4 w-4 text-indigo-600" />
                      <p className="text-sm font-medium text-slate-700">
                        Variáveis detectadas ({extractedVars.length})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {extractedVars.map(v => {
                        const isSys = v.startsWith('sys_')
                        const sysInfo = SYSTEM_VARS.find(sv => sv.key === v)
                        return (
                          <span
                            key={v}
                            className={cn(
                              'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono',
                              isSys ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'
                            )}
                            title={sysInfo ? `${sysInfo.label} (auto-preenchido)` : 'Campo manual'}
                          >
                            {isSys && <Zap className="w-3 h-3 mr-1" />}
                            {`{{${v}}}`}
                          </span>
                        )
                      })}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                      <span className="inline-flex items-center gap-1"><Zap className="w-3 h-3 text-indigo-500" /> = auto-preenchido pelo sistema</span>
                      {' · '}
                      <span className="text-amber-500">■</span> = preenchido pelo paciente
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200">
                <button
                  onClick={closeModal}
                  className="px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !form.name || !form.content}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {editingId ? 'Salvar' : 'Criar Template'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDeleteId(null)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center" onClick={e => e.stopPropagation()}>
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-red-50 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Desativar Template</h3>
              <p className="text-sm text-slate-500 mb-6">
                O template será desativado e não ficará mais visível para as clínicas. Documentos já gerados não serão afetados.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setDeleteId(null)}
                  className="px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Excluir
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

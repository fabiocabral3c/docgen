import { TemplateVariable } from '../lib/api'

// System variables metadata (mirrors backend)
const SYSTEM_VARIABLE_MAP: Record<string, { label: string; type: TemplateVariable['type'] }> = {
  sys_paciente_nome: { label: 'Nome do Paciente', type: 'text' },
  sys_paciente_cpf: { label: 'CPF do Paciente', type: 'cpf' },
  sys_paciente_email: { label: 'E-mail do Paciente', type: 'email' },
  sys_paciente_telefone: { label: 'Telefone do Paciente', type: 'phone' },
  sys_paciente_endereco: { label: 'Endereço do Paciente', type: 'text' },
  sys_paciente_nascimento: { label: 'Data de Nascimento', type: 'date' },
  sys_contrato_valor: { label: 'Valor do Contrato', type: 'text' },
  sys_contrato_forma_pagamento: { label: 'Forma de Pagamento', type: 'text' },
  sys_contrato_data: { label: 'Data do Contrato', type: 'date' },
  sys_procedimento_nome: { label: 'Procedimento/Pacote', type: 'text' },
  sys_procedimento_descricao: { label: 'Descrição do Procedimento', type: 'textarea' },
  sys_total_sessoes: { label: 'Total de Sessões', type: 'text' },
  sys_profissional_nome: { label: 'Nome do Profissional', type: 'text' },
  sys_profissional_registro: { label: 'Registro Profissional', type: 'text' },
  sys_clinica_nome: { label: 'Nome da Clínica', type: 'text' },
  sys_data_atual: { label: 'Data Atual', type: 'date' },
}

export function extractVariableKeys(content: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g
  const keys = new Set<string>()
  let match
  while ((match = regex.exec(content)) !== null) {
    keys.add(match[1].trim())
  }
  return Array.from(keys)
}

export function inferVariableType(key: string): TemplateVariable['type'] {
  const lower = key.toLowerCase()
  if (lower.includes('email')) return 'email'
  if (lower.includes('telefone') || lower.includes('celular') || lower.includes('phone')) return 'phone'
  if (lower.includes('data') || lower.includes('date') || lower.includes('nascimento')) return 'date'
  if (lower.includes('cpf') || lower.includes('cnpj')) return 'cpf'
  if (lower.includes('observa') || lower.includes('descri') || lower.includes('nota')) return 'textarea'
  return 'text'
}

export function inferVariableLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase())
}

export function buildVariablesFromContent(content: string): TemplateVariable[] {
  const keys = extractVariableKeys(content)
  return keys.map(key => {
    const sysMeta = SYSTEM_VARIABLE_MAP[key]
    if (sysMeta) {
      return { key, label: sysMeta.label, type: sysMeta.type, required: true, system: true }
    }
    return { key, label: inferVariableLabel(key), type: inferVariableType(key), required: true }
  })
}

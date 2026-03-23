export interface TemplateVariable {
  key: string
  label: string
  type: 'text' | 'email' | 'phone' | 'date' | 'cpf' | 'select' | 'textarea'
  required: boolean
  options?: string[] // for select type
  system?: boolean // true = auto-filled from system data when available
}

// System variables that can be auto-filled from contract/patient data
export const SYSTEM_VARIABLES: TemplateVariable[] = [
  // Patient
  { key: 'sys_paciente_nome', label: 'Nome do Paciente', type: 'text', required: true, system: true },
  { key: 'sys_paciente_cpf', label: 'CPF do Paciente', type: 'cpf', required: false, system: true },
  { key: 'sys_paciente_email', label: 'E-mail do Paciente', type: 'email', required: false, system: true },
  { key: 'sys_paciente_telefone', label: 'Telefone do Paciente', type: 'phone', required: false, system: true },
  { key: 'sys_paciente_endereco', label: 'Endereço do Paciente', type: 'text', required: false, system: true },
  { key: 'sys_paciente_nascimento', label: 'Data de Nascimento', type: 'date', required: false, system: true },
  // Contract
  { key: 'sys_contrato_valor', label: 'Valor do Contrato', type: 'text', required: false, system: true },
  { key: 'sys_contrato_forma_pagamento', label: 'Forma de Pagamento', type: 'text', required: false, system: true },
  { key: 'sys_contrato_data', label: 'Data do Contrato', type: 'date', required: false, system: true },
  // Procedure/Package
  { key: 'sys_procedimento_nome', label: 'Nome do Procedimento/Pacote', type: 'text', required: false, system: true },
  { key: 'sys_procedimento_descricao', label: 'Descrição do Procedimento', type: 'textarea', required: false, system: true },
  { key: 'sys_total_sessoes', label: 'Total de Sessões', type: 'text', required: false, system: true },
  // Professional
  { key: 'sys_profissional_nome', label: 'Nome do Profissional', type: 'text', required: false, system: true },
  { key: 'sys_profissional_registro', label: 'Registro Profissional', type: 'text', required: false, system: true },
  // Company
  { key: 'sys_clinica_nome', label: 'Nome da Clínica', type: 'text', required: false, system: true },
  { key: 'sys_data_atual', label: 'Data Atual', type: 'date', required: false, system: true },
]

export function isSystemVariable(key: string): boolean {
  return key.startsWith('sys_')
}

export function getSystemVariablesMeta(): TemplateVariable[] {
  return SYSTEM_VARIABLES
}

export function extractVariables(content: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g
  const matches = new Set<string>()
  let match
  while ((match = regex.exec(content)) !== null) {
    matches.add(match[1].trim())
  }
  return Array.from(matches)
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
  const keys = extractVariables(content)
  return keys.map(key => {
    // Check if it's a known system variable
    const sysVar = SYSTEM_VARIABLES.find(sv => sv.key === key)
    if (sysVar) return { ...sysVar }
    return {
      key,
      label: inferVariableLabel(key),
      type: inferVariableType(key),
      required: true,
    }
  })
}

export function renderTemplate(content: string, data: Record<string, string>): string {
  return content.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return data[trimmedKey] || match
  })
}

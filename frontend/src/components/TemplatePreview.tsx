import { TemplateVariable } from '../lib/api'
import { cn } from '../lib/utils'

interface TemplatePreviewProps {
  variables: TemplateVariable[]
  onChange?: (variables: TemplateVariable[]) => void
  readOnly?: boolean
}

const typeLabels: Record<string, string> = {
  text: 'Texto',
  email: 'E-mail',
  phone: 'Telefone',
  date: 'Data',
  cpf: 'CPF',
  textarea: 'Texto longo',
  select: 'Seleção',
}

const typeColors: Record<string, string> = {
  text: 'bg-gray-100 text-gray-600',
  email: 'bg-blue-100 text-blue-700',
  phone: 'bg-green-100 text-green-700',
  date: 'bg-orange-100 text-orange-700',
  cpf: 'bg-purple-100 text-purple-700',
  textarea: 'bg-yellow-100 text-yellow-700',
  select: 'bg-pink-100 text-pink-700',
}

export default function TemplatePreview({ variables, onChange, readOnly = false }: TemplatePreviewProps) {
  const handleChange = (index: number, field: keyof TemplateVariable, value: unknown) => {
    if (!onChange) return
    const updated = [...variables]
    updated[index] = { ...updated[index], [field]: value }
    onChange(updated)
  }

  if (variables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center px-6">
        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
          <span className="text-2xl">{'{ }'}</span>
        </div>
        <p className="text-sm font-medium text-gray-600">Nenhuma variável detectada</p>
        <p className="text-xs text-gray-400 mt-1">
          Use <code className="bg-gray-100 px-1 rounded">{'{{nome_variavel}}'}</code> no template
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">
        {variables.length} variável(eis) detectada(s)
      </p>

      {variables.map((variable, index) => (
        <div
          key={variable.key}
          className="border border-gray-200 rounded-lg p-3 bg-white hover:border-primary-200 transition-colors"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <code className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono truncate max-w-[140px]">
                {`{{${variable.key}}}`}
              </code>
              <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium', typeColors[variable.type] || typeColors.text)}>
                {typeLabels[variable.type] || variable.type}
              </span>
            </div>
            {!readOnly && (
              <label className="flex items-center gap-1 text-xs text-gray-500 cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={variable.required}
                  onChange={e => handleChange(index, 'required', e.target.checked)}
                  className="rounded"
                />
                Obrigatório
              </label>
            )}
          </div>

          {readOnly ? (
            <p className="text-sm font-medium text-gray-800">{variable.label}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Label</label>
                <input
                  type="text"
                  value={variable.label}
                  onChange={e => handleChange(index, 'label', e.target.value)}
                  className="w-full px-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-400"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Tipo</label>
                <select
                  value={variable.type}
                  onChange={e => handleChange(index, 'type', e.target.value)}
                  className="w-full px-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-400"
                >
                  <option value="text">Texto</option>
                  <option value="email">E-mail</option>
                  <option value="phone">Telefone</option>
                  <option value="date">Data</option>
                  <option value="cpf">CPF</option>
                  <option value="textarea">Texto longo</option>
                  <option value="select">Seleção</option>
                </select>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

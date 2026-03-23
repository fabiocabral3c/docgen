import { TemplateVariable } from '../lib/api'
import { formatCPF, formatPhone, cn } from '../lib/utils'

interface DynamicFormProps {
  variables: TemplateVariable[]
  values: Record<string, string>
  onChange: (key: string, value: string) => void
  errors?: Record<string, string>
  disabled?: boolean
}

export default function DynamicForm({
  variables,
  values,
  onChange,
  errors = {},
  disabled = false,
}: DynamicFormProps) {
  return (
    <div className="space-y-4">
      {variables.map(variable => (
        <FieldRenderer
          key={variable.key}
          variable={variable}
          value={values[variable.key] || ''}
          onChange={val => onChange(variable.key, val)}
          error={errors[variable.key]}
          disabled={disabled}
        />
      ))}
    </div>
  )
}

interface FieldRendererProps {
  variable: TemplateVariable
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}

function FieldRenderer({ variable, value, onChange, error, disabled }: FieldRendererProps) {
  const baseInputClass = cn(
    'w-full px-3 py-2.5 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2',
    error
      ? 'border-red-400 focus:ring-red-300'
      : 'border-gray-300 focus:ring-primary-400 focus:border-transparent',
    disabled ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : 'bg-white'
  )

  const renderField = () => {
    switch (variable.type) {
      case 'textarea':
        return (
          <textarea
            id={variable.key}
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            rows={3}
            className={cn(baseInputClass, 'resize-none')}
            placeholder={`Digite ${variable.label.toLowerCase()}...`}
          />
        )

      case 'select':
        return (
          <select
            id={variable.key}
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
          >
            <option value="">Selecione...</option>
            {(variable.options || []).map(opt => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )

      case 'date':
        return (
          <input
            id={variable.key}
            type="date"
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
          />
        )

      case 'email':
        return (
          <input
            id={variable.key}
            type="email"
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
            placeholder="exemplo@email.com"
          />
        )

      case 'phone':
        return (
          <input
            id={variable.key}
            type="tel"
            value={value}
            onChange={e => onChange(formatPhone(e.target.value))}
            disabled={disabled}
            className={baseInputClass}
            placeholder="(00) 00000-0000"
            maxLength={15}
          />
        )

      case 'cpf':
        return (
          <input
            id={variable.key}
            type="text"
            value={value}
            onChange={e => onChange(formatCPF(e.target.value))}
            disabled={disabled}
            className={baseInputClass}
            placeholder="000.000.000-00"
            maxLength={14}
          />
        )

      default:
        return (
          <input
            id={variable.key}
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseInputClass}
            placeholder={`Digite ${variable.label.toLowerCase()}...`}
          />
        )
    }
  }

  return (
    <div>
      <label htmlFor={variable.key} className="block text-sm font-medium text-gray-700 mb-1.5">
        {variable.label}
        {variable.required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {renderField()}
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

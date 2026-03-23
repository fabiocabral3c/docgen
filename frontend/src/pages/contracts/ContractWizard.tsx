import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Search, X, Plus } from 'lucide-react'
import { patientsApi, packagesApi, proceduresApi, professionalsApi, contractsApi, Patient, Package, Procedure, Professional } from '../../lib/api'
import { cn, formatCPF } from '../../lib/utils'

type Step = 0 | 1 | 2 | 3

export default function ContractWizard() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const prePatientId = searchParams.get('patientId')

  const [step, setStep] = useState<Step>(0)
  const [patients, setPatients] = useState<Patient[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null)
  const [patientSearch, setPatientSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [serviceMode, setServiceMode] = useState<'package' | 'custom'>('package')
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null)
  const [customItems, setCustomItems] = useState<Array<{ procedureId: string; quantity: number; unitPrice: number }>>([])
  const [totalAmount, setTotalAmount] = useState(0)
  const [payments, setPayments] = useState<Array<{ amount: number; method: string; dueDate: string }>>([{ amount: 0, method: 'pix', dueDate: '' }])
  const [saving, setSaving] = useState(false)
  const [notes, setNotes] = useState('')

  const loadData = useCallback(async () => {
    const [pkgs, procs, profs] = await Promise.all([packagesApi.list(), proceduresApi.list(), professionalsApi.list()])
    setPackages(pkgs)
    setProcedures(procs)
    setProfessionals(profs)
    if (prePatientId) {
      try {
        const p = await patientsApi.get(prePatientId)
        setSelectedPatient(p)
        setStep(1)
      } catch { /* ignore */ }
    }
  }, [prePatientId])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    if (patientSearch.length >= 2) {
      patientsApi.list(patientSearch).then(setPatients).catch(() => {})
    } else {
      setPatients([])
    }
  }, [patientSearch])

  useEffect(() => {
    if (serviceMode === 'package' && selectedPackage) {
      setTotalAmount(selectedPackage.totalPrice)
    } else if (serviceMode === 'custom') {
      const total = customItems.reduce((s, it) => s + it.unitPrice * it.quantity, 0)
      setTotalAmount(total)
    }
  }, [serviceMode, selectedPackage, customItems])

  useEffect(() => {
    if (payments.length === 1) {
      setPayments([{ ...payments[0], amount: totalAmount }])
    }
  }, [totalAmount]) // eslint-disable-line react-hooks/exhaustive-deps

  function addCustomItem() { setCustomItems([...customItems, { procedureId: '', quantity: 1, unitPrice: 0 }]) }
  function removeCustomItem(i: number) { setCustomItems(customItems.filter((_, idx) => idx !== i)) }
  function updateCustomItem(i: number, field: string, value: string | number) {
    setCustomItems(customItems.map((it, idx) => {
      if (idx !== i) return it
      const updated = { ...it, [field]: value }
      if (field === 'procedureId') {
        const proc = procedures.find(p => p.id === value)
        if (proc) updated.unitPrice = proc.price
      }
      return updated
    }))
  }

  function addPayment() {
    if (payments.length >= 12) return
    setPayments([...payments, { amount: 0, method: 'pix', dueDate: '' }])
  }
  function removePayment(i: number) { setPayments(payments.filter((_, idx) => idx !== i)) }
  function updatePayment(i: number, field: string, value: string | number) {
    setPayments(payments.map((p, idx) => idx === i ? { ...p, [field]: value } : p))
  }

  const canNext = () => {
    if (step === 0) return !!selectedPatient
    if (step === 1) return serviceMode === 'package' ? !!selectedPackage : customItems.some(it => it.procedureId)
    if (step === 2) return totalAmount > 0
    return true
  }

  async function handleCreate() {
    if (!selectedPatient) return
    setSaving(true)
    try {
      const body: any = {
        patientId: selectedPatient.id,
        professionalId: selectedProfessional?.id || undefined,
        totalAmount,
        notes,
      }
      if (serviceMode === 'package' && selectedPackage) {
        body.packageId = selectedPackage.id
      } else {
        body.items = customItems.filter(it => it.procedureId)
      }
      if (payments.length > 0 && payments[0].amount > 0) {
        body.initialPayment = {
          amount: payments[0].amount,
          method: payments[0].method,
          dueDate: payments[0].dueDate || undefined,
        }
      }
      const contract = await contractsApi.create(body)
      navigate(`/contracts/${contract.id}`)
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Erro ao criar contrato')
    } finally { setSaving(false) }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const totalSessions = serviceMode === 'package' && selectedPackage
    ? (selectedPackage.items || []).reduce((s, i) => s + i.quantity, 0)
    : customItems.reduce((s, i) => s + i.quantity, 0)

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <h1 className="text-2xl font-bold text-gray-900 mb-2">Novo Contrato</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {['Paciente', 'Serviços', 'Pagamento', 'Confirmação'].map((label, i) => (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
              i <= step ? 'bg-pink-600 text-white' : 'bg-gray-200 text-gray-500'
            )}>{i < step ? <Check className="w-4 h-4" /> : i + 1}</div>
            <span className={cn('text-xs font-medium hidden sm:block', i <= step ? 'text-pink-600' : 'text-gray-400')}>{label}</span>
            {i < 3 && <div className={cn('flex-1 h-0.5', i < step ? 'bg-pink-500' : 'bg-gray-200')} />}
          </div>
        ))}
      </div>

      {/* Step 0: Patient */}
      {step === 0 && (
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Selecionar Paciente</h2>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Buscar por nome ou CPF..." value={patientSearch} onChange={e => setPatientSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
          </div>
          {selectedPatient && (
            <div className="flex items-center justify-between p-3 bg-pink-50 rounded-lg mb-4">
              <div>
                <p className="font-medium text-pink-700">{selectedPatient.name}</p>
                <p className="text-xs text-pink-500">{selectedPatient.cpf ? formatCPF(selectedPatient.cpf) : ''} {selectedPatient.phone || ''}</p>
              </div>
              <button onClick={() => setSelectedPatient(null)} className="text-pink-400 hover:text-pink-600"><X className="w-4 h-4" /></button>
            </div>
          )}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {patients.filter(p => p.id !== selectedPatient?.id).map(p => (
              <button key={p.id} onClick={() => { setSelectedPatient(p); setPatientSearch('') }} className="w-full text-left p-3 rounded-lg border hover:bg-pink-50 hover:border-pink-200 transition-colors">
                <p className="font-medium text-gray-900">{p.name}</p>
                <p className="text-xs text-gray-400">{p.cpf ? formatCPF(p.cpf) : ''} {p.phone || ''}</p>
              </button>
            ))}
          </div>
          <button onClick={() => navigate('/patients/new')} className="mt-3 text-sm text-pink-600 hover:text-pink-700 font-medium">+ Cadastrar novo paciente</button>
        </div>
      )}

      {/* Step 1: Services */}
      {step === 1 && (
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Selecionar Servicos</h2>
          <div className="flex gap-2 mb-6">
            <button onClick={() => setServiceMode('package')} className={cn('flex-1 py-2 rounded-lg text-sm font-medium border', serviceMode === 'package' ? 'bg-pink-50 border-pink-300 text-pink-700' : 'border-gray-200 text-gray-500')}>Pacote</button>
            <button onClick={() => setServiceMode('custom')} className={cn('flex-1 py-2 rounded-lg text-sm font-medium border', serviceMode === 'custom' ? 'bg-pink-50 border-pink-300 text-pink-700' : 'border-gray-200 text-gray-500')}>Servicos Avulsos</button>
          </div>

          {/* Professional selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Profissional Responsável</label>
            <select
              value={selectedProfessional?.id || ''}
              onChange={e => setSelectedProfessional(professionals.find(p => p.id === e.target.value) || null)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              <option value="">Selecionar profissional (opcional)...</option>
              {professionals.map(p => (
                <option key={p.id} value={p.id}>{p.name} - {p.specialty}</option>
              ))}
            </select>
            {selectedProfessional && selectedProfessional.procedures && selectedProfessional.procedures.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Procedimentos: {selectedProfessional.procedures.map(pp => pp.procedure.name).join(', ')}
              </p>
            )}
          </div>

          {serviceMode === 'package' && (
            <div className="grid gap-3 md:grid-cols-2">
              {packages.map(pkg => (
                <button key={pkg.id} onClick={() => setSelectedPackage(pkg)} className={cn(
                  'text-left p-4 rounded-lg border transition-all',
                  selectedPackage?.id === pkg.id ? 'border-pink-400 bg-pink-50 ring-1 ring-pink-400' : 'border-gray-200 hover:border-pink-200'
                )}>
                  <p className="font-medium text-gray-900">{pkg.name}</p>
                  <p className="text-lg font-bold text-pink-600 mt-1">{fmt(pkg.totalPrice)}</p>
                  <div className="mt-2 space-y-0.5">
                    {(pkg.items || []).map(it => (
                      <p key={it.id} className="text-xs text-gray-500">{it.procedure?.name} x{it.quantity}</p>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}

          {serviceMode === 'custom' && (
            <div className="space-y-3">
              {customItems.map((it, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select value={it.procedureId} onChange={e => updateCustomItem(idx, 'procedureId', e.target.value)} className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
                    <option value="">Selecionar procedimento...</option>
                    {procedures.map(p => <option key={p.id} value={p.id}>{p.name} ({fmt(p.price)})</option>)}
                  </select>
                  <input type="number" min={1} value={it.quantity} onChange={e => updateCustomItem(idx, 'quantity', Number(e.target.value))} className="w-16 px-2 py-2 border rounded-lg text-sm text-center focus:ring-2 focus:ring-pink-500" />
                  <input type="number" step={0.01} value={it.unitPrice} onChange={e => updateCustomItem(idx, 'unitPrice', Number(e.target.value))} className="w-24 px-2 py-2 border rounded-lg text-sm text-center focus:ring-2 focus:ring-pink-500" placeholder="Preco" />
                  <button onClick={() => removeCustomItem(idx)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
                </div>
              ))}
              <button onClick={addCustomItem} className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium">
                <Plus className="w-4 h-4" /> Adicionar procedimento
              </button>
            </div>
          )}
          <p className="mt-4 text-sm font-medium text-gray-900">Total: {fmt(totalAmount)}</p>
        </div>
      )}

      {/* Step 2: Payment */}
      {step === 2 && (
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Pagamento</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Valor Total</label>
            <input type="number" step={0.01} value={totalAmount} onChange={e => setTotalAmount(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
          </div>
          <div className="space-y-3">
            {payments.map((p, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input type="number" step={0.01} value={p.amount} onChange={e => updatePayment(idx, 'amount', Number(e.target.value))} placeholder="Valor" className="w-28 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
                <select value={p.method} onChange={e => updatePayment(idx, 'method', e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
                  <option value="pix">PIX</option>
                  <option value="credit_card">Cartao Credito</option>
                  <option value="debit_card">Cartao Debito</option>
                  <option value="cash">Dinheiro</option>
                  <option value="boleto">Boleto</option>
                </select>
                <input type="date" value={p.dueDate} onChange={e => updatePayment(idx, 'dueDate', e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
                {idx > 0 && <button onClick={() => removePayment(idx)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>}
              </div>
            ))}
          </div>
          <button onClick={addPayment} className="mt-3 text-sm text-pink-600 hover:text-pink-700 font-medium">+ Adicionar parcela</button>
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Observacoes</label>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
          </div>
        </div>
      )}

      {/* Step 3: Confirmation */}
      {step === 3 && (
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Confirmacao</h2>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Paciente</p>
              <p className="font-medium">{selectedPatient?.name}</p>
            </div>
            {selectedProfessional && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-400 mb-1">Profissional</p>
                <p className="font-medium">{selectedProfessional.name} - {selectedProfessional.specialty}</p>
              </div>
            )}
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Servico</p>
              <p className="font-medium">{serviceMode === 'package' ? selectedPackage?.name : 'Servicos Avulsos'}</p>
              <p className="text-sm text-gray-500 mt-1">{totalSessions} sessoes - {fmt(totalAmount)}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Pagamento</p>
              {payments.map((p, i) => (
                <p key={i} className="text-sm">{fmt(p.amount)} - {p.method} {p.dueDate && `(${p.dueDate})`}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-6">
        <button onClick={() => step > 0 ? setStep((step - 1) as Step) : navigate(-1)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">
          <ArrowLeft className="w-4 h-4" /> {step > 0 ? 'Voltar' : 'Cancelar'}
        </button>
        {step < 3 ? (
          <button onClick={() => setStep((step + 1) as Step)} disabled={!canNext()} className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 disabled:opacity-50 font-medium">
            Proximo <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={handleCreate} disabled={saving} className="flex items-center gap-2 px-6 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 disabled:opacity-50 font-medium">
            <Check className="w-4 h-4" /> {saving ? 'Criando...' : 'Confirmar e criar contrato'}
          </button>
        )}
      </div>
    </div>
  )
}

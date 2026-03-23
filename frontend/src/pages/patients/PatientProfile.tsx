import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit2, Plus, FileText, Calendar, CreditCard, ClipboardList } from 'lucide-react'
import { patientsApi, recordsApi, professionalsApi, Patient, Contract, Appointment, MedicalRecord, Payment, Professional } from '../../lib/api'
import { cn, formatDate, formatDateTime, formatCPF } from '../../lib/utils'

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
  paused: 'bg-orange-100 text-orange-700',
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-green-100 text-green-700',
  in_progress: 'bg-yellow-100 text-yellow-700',
  no_show: 'bg-orange-100 text-orange-700',
  pending: 'bg-gray-100 text-gray-600',
}

const tabs = ['Dados', 'Contratos', 'Agenda', 'Prontuario', 'Financeiro']

export default function PatientProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [contracts, setContracts] = useState<Contract[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState(0)
  const [newRecord, setNewRecord] = useState({ title: '', content: '', professionalId: '' })
  const [showRecordForm, setShowRecordForm] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const [p, c, a, r, profs] = await Promise.all([
        patientsApi.get(id),
        patientsApi.contracts(id),
        patientsApi.appointments(id),
        patientsApi.records(id),
        professionalsApi.list(),
      ])
      setPatient(p)
      setContracts(c)
      setAppointments(a)
      setRecords(r)
      setProfessionals(profs)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [id])

  useEffect(() => { load() }, [load])

  async function submitRecord(e: React.FormEvent) {
    e.preventDefault()
    if (!id) return
    try {
      await recordsApi.create({ patientId: id, ...newRecord })
      setShowRecordForm(false)
      setNewRecord({ title: '', content: '', professionalId: '' })
      const r = await patientsApi.records(id)
      setRecords(r)
    } catch { alert('Erro ao criar prontuario') }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
  if (!patient) return <div className="p-8 text-center text-red-500">Paciente nao encontrado</div>

  // Gather all payments from contracts for the financial tab
  const allPayments: Payment[] = contracts.flatMap(c => c.payments || [])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <button onClick={() => navigate('/patients')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xl font-bold">
              {patient.name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                {patient.cpf && <span>CPF: {formatCPF(patient.cpf)}</span>}
                {patient.phone && <span>{patient.phone}</span>}
                {patient.email && <span>{patient.email}</span>}
              </div>
            </div>
          </div>
          <button onClick={() => navigate(`/patients/${id}/edit`)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50">
            <Edit2 className="w-4 h-4" /> Editar
          </button>
        </div>
      </div>

      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1">
        {tabs.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} className={cn(
            'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
            tab === i ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          )}>{t}</button>
        ))}
      </div>

      {/* Tab: Dados */}
      {tab === 0 && (
        <div className="bg-white rounded-xl border p-6">
          <div className="grid grid-cols-2 gap-6">
            <div><p className="text-xs text-gray-400 mb-1">Nome</p><p className="font-medium">{patient.name}</p></div>
            <div><p className="text-xs text-gray-400 mb-1">CPF</p><p className="font-medium">{patient.cpf ? formatCPF(patient.cpf) : '-'}</p></div>
            <div><p className="text-xs text-gray-400 mb-1">Data de Nascimento</p><p className="font-medium">{patient.birthDate ? formatDate(patient.birthDate) : '-'}</p></div>
            <div><p className="text-xs text-gray-400 mb-1">Genero</p><p className="font-medium">{patient.gender || '-'}</p></div>
            <div><p className="text-xs text-gray-400 mb-1">Telefone</p><p className="font-medium">{patient.phone || '-'}</p></div>
            <div><p className="text-xs text-gray-400 mb-1">E-mail</p><p className="font-medium">{patient.email || '-'}</p></div>
            <div className="col-span-2"><p className="text-xs text-gray-400 mb-1">Endereco</p><p className="font-medium">{patient.address || '-'}</p></div>
            {patient.notes && <div className="col-span-2"><p className="text-xs text-gray-400 mb-1">Observacoes</p><p className="text-sm text-gray-600">{patient.notes}</p></div>}
          </div>
        </div>
      )}

      {/* Tab: Contratos */}
      {tab === 1 && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => navigate(`/contracts/new?patientId=${id}`)} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
              <Plus className="w-4 h-4" /> Novo Contrato
            </button>
          </div>
          {contracts.map(c => {
            const totalSessions = c._count?.sessions || 0
            const completedSessions = (c.sessions || []).filter(s => s.status === 'completed').length
            const progress = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0
            return (
              <div key={c.id} onClick={() => navigate(`/contracts/${c.id}`)} className="bg-white rounded-xl border p-4 hover:shadow-md cursor-pointer transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-pink-500" />
                    <div>
                      <p className="font-medium text-gray-900">{c.package?.name || 'Servicos Avulsos'}</p>
                      <p className="text-xs text-gray-400">{formatDate(c.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-gray-900">{fmt(c.totalAmount)}</p>
                    <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[c.status] || 'bg-gray-100 text-gray-600')}>{c.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-pink-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-xs text-gray-500">{completedSessions}/{totalSessions}</span>
                </div>
              </div>
            )
          })}
          {contracts.length === 0 && <p className="text-center text-gray-400 py-8">Nenhum contrato</p>}
        </div>
      )}

      {/* Tab: Agenda */}
      {tab === 2 && (
        <div className="space-y-3">
          {appointments.map(a => (
            <div key={a.id} className="bg-white rounded-xl border p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="font-medium text-gray-900">{a.procedure?.name || 'Atendimento'}</p>
                  <p className="text-xs text-gray-500">{formatDateTime(a.scheduledAt)} - {a.professional?.name}</p>
                </div>
              </div>
              <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[a.status] || 'bg-gray-100 text-gray-600')}>{a.status}</span>
            </div>
          ))}
          {appointments.length === 0 && <p className="text-center text-gray-400 py-8">Nenhum agendamento</p>}
        </div>
      )}

      {/* Tab: Prontuario */}
      {tab === 3 && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowRecordForm(!showRecordForm)} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
              <Plus className="w-4 h-4" /> Novo Registro
            </button>
          </div>
          {showRecordForm && (
            <form onSubmit={submitRecord} className="bg-white rounded-xl border p-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Profissional *</label>
                <select required value={newRecord.professionalId} onChange={e => setNewRecord({ ...newRecord, professionalId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
                  <option value="">Selecionar...</option>
                  {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titulo</label>
                <input value={newRecord.title} onChange={e => setNewRecord({ ...newRecord, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Conteudo *</label>
                <textarea required rows={4} value={newRecord.content} onChange={e => setNewRecord({ ...newRecord, content: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowRecordForm(false)} className="px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700">Salvar</button>
              </div>
            </form>
          )}
          {records.map(r => (
            <div key={r.id} className="bg-white rounded-xl border p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-pink-500" />
                  <span className="font-medium text-gray-900">{r.title || 'Registro'}</span>
                </div>
                <div className="text-xs text-gray-400">
                  {formatDateTime(r.createdAt)} - {r.professional?.name}
                </div>
              </div>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{r.content}</p>
            </div>
          ))}
          {records.length === 0 && !showRecordForm && <p className="text-center text-gray-400 py-8">Nenhum registro</p>}
        </div>
      )}

      {/* Tab: Financeiro */}
      {tab === 4 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border p-4">
              <p className="text-xs text-gray-400 mb-1">Total Pago</p>
              <p className="text-2xl font-bold text-green-600">{fmt(allPayments.filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0))}</p>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <p className="text-xs text-gray-400 mb-1">Total Pendente</p>
              <p className="text-2xl font-bold text-orange-600">{fmt(allPayments.filter(p => p.status === 'pending').reduce((s, p) => s + p.amount, 0))}</p>
            </div>
          </div>
          {allPayments.map(p => (
            <div key={p.id} className="bg-white rounded-xl border p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium text-gray-900">{fmt(p.amount)}</p>
                  <p className="text-xs text-gray-500">{p.method} - {p.dueDate ? formatDate(p.dueDate) : formatDate(p.createdAt)}</p>
                </div>
              </div>
              <span className={cn('px-2 py-0.5 text-xs rounded-full font-medium', STATUS_BADGE[p.status] || 'bg-gray-100 text-gray-600')}>{p.status}</span>
            </div>
          ))}
          {allPayments.length === 0 && <p className="text-center text-gray-400 py-8">Nenhum pagamento</p>}
        </div>
      )}
    </div>
  )
}

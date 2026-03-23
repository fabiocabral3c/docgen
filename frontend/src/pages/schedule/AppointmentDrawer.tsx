import { useState, useEffect, useRef } from 'react'
import { X, Trash2, Loader2 } from 'lucide-react'
import { appointmentsApi, patientsApi, proceduresApi, professionalsApi, Appointment, Patient, Procedure, Professional, ContractSession, AvailabilityResponse } from '../../lib/api'
import { cn } from '../../lib/utils'

interface Props {
  appointment: Appointment | null
  professionals: Professional[]
  selectedProfessionalId: string
  prefill: { date?: string; contractSessionId?: string; patientId?: string; professionalId?: string }
  onClose: () => void
}

const STATUS_TRANSITIONS: Record<string, Array<{ value: string; label: string }>> = {
  scheduled: [
    { value: 'confirmed', label: 'Confirmar' },
    { value: 'cancelled', label: 'Cancelar' },
    { value: 'no_show', label: 'Faltou' },
  ],
  confirmed: [
    { value: 'in_progress', label: 'Iniciar' },
    { value: 'cancelled', label: 'Cancelar' },
    { value: 'no_show', label: 'Faltou' },
  ],
  in_progress: [
    { value: 'completed', label: 'Concluir' },
  ],
}

export default function AppointmentDrawer({ appointment, professionals, selectedProfessionalId, prefill, onClose }: Props) {
  const isEdit = Boolean(appointment)
  const [patients, setPatients] = useState<Patient[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [professionalProcedureIds, setProfessionalProcedureIds] = useState<string[]>([])
  const [patientSessions, setPatientSessions] = useState<ContractSession[]>([])
  const [patientSearch, setPatientSearch] = useState('')
  const [prefilledPatientName, setPrefilledPatientName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Availability state (new appointments only)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [slotsError, setSlotsError] = useState('')
  const fetchRef = useRef(0)

  const [form, setForm] = useState({
    date: '',
    professionalId: selectedProfessionalId,
    patientId: '',
    procedureId: '',
    durationMinutes: 60,
    contractSessionId: '',
    notes: '',
  })

  useEffect(() => {
    proceduresApi.list().then(setProcedures).catch(() => {})
  }, [])

  // Load which procedures this professional can do
  useEffect(() => {
    if (form.professionalId) {
      professionalsApi.getProcedures(form.professionalId).then(procs => {
        setProfessionalProcedureIds(procs.map(p => p.id))
      }).catch(() => setProfessionalProcedureIds([]))
    } else {
      setProfessionalProcedureIds([])
    }
  }, [form.professionalId])

  useEffect(() => {
    if (appointment) {
      const d = new Date(appointment.scheduledAt)
      setForm({
        date: d.toISOString().slice(0, 16),
        professionalId: appointment.professionalId,
        patientId: appointment.patientId,
        procedureId: appointment.procedureId || '',
        durationMinutes: appointment.durationMinutes,
        contractSessionId: appointment.contractSession?.id || '',
        notes: appointment.notes || '',
      })
    } else {
      const prefillDate = prefill.date || ''
      const dateOnly = prefillDate ? prefillDate.slice(0, 10) : ''
      const timeOnly = prefillDate && prefillDate.length > 10 ? prefillDate.slice(11, 16) : ''

      setSelectedDate(dateOnly)
      setSelectedTime(timeOnly)

      setForm(f => ({
        ...f,
        date: prefillDate,
        professionalId: prefill.professionalId || selectedProfessionalId,
        patientId: prefill.patientId || '',
        contractSessionId: prefill.contractSessionId || '',
      }))

      // Load patient name when prefilled
      if (prefill.patientId) {
        patientsApi.get(prefill.patientId).then(p => {
          setPrefilledPatientName(p.name)
        }).catch(() => {})
      }
    }
  }, [appointment, prefill, selectedProfessionalId])

  useEffect(() => {
    if (patientSearch.length >= 2) {
      patientsApi.list(patientSearch).then(setPatients).catch(() => {})
    }
  }, [patientSearch])

  useEffect(() => {
    if (form.patientId) {
      // Load pending sessions for this patient
      patientsApi.contracts(form.patientId).then(contracts => {
        const sessions: ContractSession[] = []
        for (const c of contracts) {
          if (c.sessions) {
            for (const s of c.sessions) {
              if (s.status === 'pending') sessions.push(s)
            }
          }
        }
        setPatientSessions(sessions)
      }).catch(() => {})
    }
  }, [form.patientId])

  useEffect(() => {
    if (form.procedureId) {
      const proc = procedures.find(p => p.id === form.procedureId)
      if (proc) setForm(f => ({ ...f, durationMinutes: proc.durationMinutes }))
    }
  }, [form.procedureId, procedures])

  // Fetch availability when date, professional, or duration changes (new appointments only)
  useEffect(() => {
    if (isEdit) return
    if (!selectedDate || !form.professionalId) {
      setAvailableSlots([])
      setSlotsError('')
      return
    }

    const currentFetch = ++fetchRef.current
    setLoadingSlots(true)
    setSlotsError('')
    setAvailableSlots([])

    professionalsApi
      .getAvailability(form.professionalId, {
        date: selectedDate,
        duration: form.durationMinutes,
      })
      .then((res: AvailabilityResponse) => {
        if (currentFetch !== fetchRef.current) return
        setAvailableSlots(res.slots || [])
        if (!res.available && res.reason) {
          setSlotsError(res.reason)
        }
      })
      .catch(() => {
        if (currentFetch !== fetchRef.current) return
        setSlotsError('Erro ao buscar horarios disponiveis')
      })
      .finally(() => {
        if (currentFetch !== fetchRef.current) return
        setLoadingSlots(false)
      })
  }, [isEdit, selectedDate, form.professionalId, form.durationMinutes])

  // Sync selectedDate + selectedTime back into form.date for new appointments
  useEffect(() => {
    if (isEdit) return
    if (selectedDate && selectedTime) {
      setForm(f => ({ ...f, date: `${selectedDate}T${selectedTime}` }))
    } else if (selectedDate) {
      // Clear datetime if time not yet selected
      setForm(f => ({ ...f, date: '' }))
    }
  }, [isEdit, selectedDate, selectedTime])

  function handleSelectSlot(slot: string) {
    setSelectedTime(slot)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (isEdit && appointment) {
        await appointmentsApi.update(appointment.id, {
          scheduledAt: form.date,
          professionalId: form.professionalId,
          durationMinutes: form.durationMinutes,
          notes: form.notes,
          procedureId: form.procedureId || null,
        })
      } else {
        await appointmentsApi.create({
          patientId: form.patientId,
          professionalId: form.professionalId,
          procedureId: form.procedureId || undefined,
          contractSessionId: form.contractSessionId || undefined,
          scheduledAt: new Date(form.date).toISOString(),
          durationMinutes: form.durationMinutes,
          notes: form.notes || undefined,
        })
      }
      onClose()
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erro ao salvar')
    } finally { setSaving(false) }
  }

  async function handleStatusChange(newStatus: string) {
    if (!appointment) return
    try {
      await appointmentsApi.updateStatus(appointment.id, { status: newStatus })
      onClose()
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erro ao atualizar status')
    }
  }

  async function handleDelete() {
    if (!appointment || !confirm('Cancelar este agendamento?')) return
    try {
      await appointmentsApi.delete(appointment.id)
      onClose()
    } catch { setError('Erro ao cancelar') }
  }

  const transitions = appointment ? STATUS_TRANSITIONS[appointment.status] || [] : []

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white shadow-xl flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-lg font-semibold">{isEdit ? 'Agendamento' : 'Novo Agendamento'}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>

        {error && <div className="mx-5 mt-3 p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

        {/* Status actions */}
        {isEdit && transitions.length > 0 && (
          <div className="flex gap-2 px-5 pt-4">
            {transitions.map(t => (
              <button
                key={t.value}
                onClick={() => handleStatusChange(t.value)}
                className={cn(
                  'flex-1 py-2 text-xs font-medium rounded-lg border transition-colors',
                  t.value === 'cancelled' || t.value === 'no_show'
                    ? 'border-red-200 text-red-600 hover:bg-red-50'
                    : 'border-green-200 text-green-700 hover:bg-green-50'
                )}
              >{t.label}</button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 flex-1">
          {/* 1. Profissional — primeiro porque afeta horários disponíveis */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Profissional *</label>
            <select required value={form.professionalId} onChange={e => { setForm({ ...form, professionalId: e.target.value, procedureId: '' }); setSelectedTime('') }} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
              <option value="">Selecionar...</option>
              {professionals.map(p => <option key={p.id} value={p.id}>{p.name} - {p.specialty}</option>)}
            </select>
          </div>

          {/* 2. Paciente */}
          {!isEdit && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Paciente *</label>
              {form.patientId ? (
                <div className="flex items-center justify-between p-2 bg-pink-50 rounded-lg">
                  <span className="text-sm font-medium text-pink-700">
                    {patients.find(p => p.id === form.patientId)?.name || prefilledPatientName || 'Paciente selecionado'}
                  </span>
                  <button type="button" onClick={() => { setForm({ ...form, patientId: '' }); setPrefilledPatientName('') }} className="text-pink-400"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <>
                  <input type="text" placeholder="Buscar paciente..." value={patientSearch} onChange={e => setPatientSearch(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
                  {patients.length > 0 && (
                    <div className="mt-1 border rounded-lg max-h-32 overflow-y-auto">
                      {patients.map(p => (
                        <button key={p.id} type="button" onClick={() => { setForm({ ...form, patientId: p.id }); setPatientSearch(''); setPrefilledPatientName(p.name) }} className="w-full text-left px-3 py-2 text-sm hover:bg-pink-50 border-b last:border-b-0">
                          {p.name}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* 3. Data & Horário */}
          {isEdit ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data e Hora *</label>
              <input required type="datetime-local" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data *</label>
                <input
                  required
                  type="date"
                  value={selectedDate}
                  onChange={e => { setSelectedDate(e.target.value); setSelectedTime('') }}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Horário *</label>
                {!selectedDate || !form.professionalId ? (
                  <p className="text-sm text-gray-400">Selecione o profissional e a data para ver horários disponíveis</p>
                ) : loadingSlots ? (
                  <div className="flex items-center gap-2 py-3 text-sm text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Carregando horários...
                  </div>
                ) : slotsError && availableSlots.length === 0 ? (
                  <p className="text-sm text-red-500">{slotsError}</p>
                ) : availableSlots.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhum horário disponível</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                    {availableSlots.map(slot => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handleSelectSlot(slot)}
                        className={cn(
                          'py-2 px-1 text-sm rounded-lg border transition-colors font-medium',
                          selectedTime === slot
                            ? 'bg-pink-600 text-white border-pink-600'
                            : 'border-gray-200 text-gray-700 hover:border-pink-300 hover:bg-pink-50'
                        )}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Procedimento</label>
            <select value={form.procedureId} onChange={e => setForm({ ...form, procedureId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
              <option value="">Nenhum</option>
              {procedures
                .filter(p => !professionalProcedureIds.length || professionalProcedureIds.includes(p.id))
                .map(p => <option key={p.id} value={p.id}>{p.name} ({p.durationMinutes}min)</option>)}
            </select>
            {form.professionalId && professionalProcedureIds.length > 0 && (
              <p className="text-xs text-gray-400 mt-1">Mostrando apenas procedimentos deste profissional</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duracao (min)</label>
            <input type="number" min={5} value={form.durationMinutes} onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
          </div>

          {!isEdit && patientSessions.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vincular sessao de contrato</label>
              <select value={form.contractSessionId} onChange={e => setForm({ ...form, contractSessionId: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
                <option value="">Nenhuma</option>
                {patientSessions.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.contractItem?.procedure?.name || 'Sessao'} #{s.sessionNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Observacoes</label>
            <textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500" />
          </div>

          <div className="flex justify-between pt-4">
            {isEdit && (
              <button type="button" onClick={handleDelete} className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700">
                <Trash2 className="w-4 h-4" /> Cancelar
              </button>
            )}
            <div className="flex gap-2 ml-auto">
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Fechar</button>
              <button type="submit" disabled={saving || (!isEdit && !selectedTime)} className="px-4 py-2 text-sm text-white bg-pink-600 rounded-lg hover:bg-pink-700 disabled:opacity-50 font-medium">
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

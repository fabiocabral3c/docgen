import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { appointmentsApi, professionalsApi, Appointment, Professional } from '../../lib/api'
import { cn } from '../../lib/utils'
import AppointmentDrawer from './AppointmentDrawer'

function getWeekStart(date: Date): Date {
  const d = new Date(date)
  d.setDate(d.getDate() - d.getDay() + 1) // Monday
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function formatTime(h: number, m: number) {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 border-blue-300 text-blue-800',
  confirmed: 'bg-green-100 border-green-300 text-green-800',
  in_progress: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  completed: 'bg-gray-100 border-gray-300 text-gray-600',
  cancelled: 'bg-red-50 border-red-200 text-red-400 line-through',
  no_show: 'bg-orange-100 border-orange-300 text-orange-700',
}

const DAY_NAMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom']
const START_HOUR = 8
const END_HOUR = 20
const SLOT_HEIGHT = 48 // px per 30min

export default function Schedule() {
  const [searchParams] = useSearchParams()
  const preContractSessionId = searchParams.get('contractSessionId')
  const prePatientId = searchParams.get('patientId')
  const preProfessionalId = searchParams.get('professionalId')

  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()))
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [selectedProfessional, setSelectedProfessional] = useState('')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null)
  const [prefill, setPrefill] = useState<{ date?: string; contractSessionId?: string; patientId?: string; professionalId?: string }>({})

  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart])

  const loadProfessionals = useCallback(async () => {
    try {
      const profs = await professionalsApi.list()
      setProfessionals(profs)
      if (profs.length > 0 && !selectedProfessional) setSelectedProfessional(profs[0].id)
    } catch { /* ignore */ }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true)
      const data = await appointmentsApi.list({
        start: weekStart.toISOString(),
        end: weekEnd.toISOString(),
        professionalId: selectedProfessional || undefined,
      })
      setAppointments(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [weekStart, weekEnd, selectedProfessional])

  useEffect(() => { loadProfessionals() }, [loadProfessionals])
  useEffect(() => { if (selectedProfessional) loadAppointments() }, [loadAppointments, selectedProfessional])

  useEffect(() => {
    if (preContractSessionId) {
      setPrefill({ contractSessionId: preContractSessionId, patientId: prePatientId || undefined, professionalId: preProfessionalId || undefined })
      if (preProfessionalId) setSelectedProfessional(preProfessionalId)
      setDrawerOpen(true)
    }
  }, [preContractSessionId, prePatientId, preProfessionalId])

  function prevWeek() { setWeekStart(addDays(weekStart, -7)) }
  function nextWeek() { setWeekStart(addDays(weekStart, 7)) }
  function goToday() { setWeekStart(getWeekStart(new Date())) }

  function openSlot(dayOffset: number, hour: number, minute: number) {
    const d = addDays(weekStart, dayOffset)
    d.setHours(hour, minute, 0, 0)
    setPrefill({ date: d.toISOString().slice(0, 16) })
    setEditingAppointment(null)
    setDrawerOpen(true)
  }

  function openAppointment(appt: Appointment) {
    setEditingAppointment(appt)
    setPrefill({})
    setDrawerOpen(true)
  }

  function handleDrawerClose() {
    setDrawerOpen(false)
    setEditingAppointment(null)
    setPrefill({})
    loadAppointments()
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const slots = Array.from({ length: (END_HOUR - START_HOUR) * 2 }, (_, i) => {
    const h = START_HOUR + Math.floor(i / 2)
    const m = (i % 2) * 30
    return { h, m, label: formatTime(h, m) }
  })

  const todayStr = new Date().toDateString()
  const monthYear = weekStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <div className="p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
          <p className="text-sm text-gray-500 capitalize">{monthYear}</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedProfessional} onChange={e => setSelectedProfessional(e.target.value)} className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-pink-500">
            {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="flex items-center gap-1">
            <button onClick={prevWeek} className="p-2 rounded-lg hover:bg-gray-100"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={goToday} className="px-3 py-1.5 text-sm font-medium text-pink-600 border border-pink-200 rounded-lg hover:bg-pink-50">Hoje</button>
            <button onClick={nextWeek} className="p-2 rounded-lg hover:bg-gray-100"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {loading && <div className="flex justify-center py-4"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500" /></div>}

      {/* Calendar Grid */}
      <div className="flex-1 overflow-auto bg-white rounded-xl border">
        <div className="min-w-[700px]">
          {/* Day headers */}
          <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b bg-gray-50 sticky top-0 z-10">
            <div className="p-2" />
            {days.map((day, i) => {
              const isToday = day.toDateString() === todayStr
              return (
                <div key={i} className={cn('p-2 text-center border-l', isToday && 'bg-pink-50')}>
                  <p className="text-xs text-gray-400">{DAY_NAMES[i]}</p>
                  <p className={cn('text-lg font-bold', isToday ? 'text-pink-600' : 'text-gray-900')}>{day.getDate()}</p>
                </div>
              )
            })}
          </div>

          {/* Time slots */}
          <div className="relative">
            {slots.map((slot, slotIdx) => (
              <div key={slotIdx} className="grid grid-cols-[60px_repeat(7,1fr)]" style={{ height: SLOT_HEIGHT }}>
                <div className="text-xs text-gray-400 text-right pr-2 pt-1 border-r">
                  {slot.m === 0 ? slot.label : ''}
                </div>
                {days.map((day, dayIdx) => {
                  const isToday = day.toDateString() === todayStr
                  return (
                    <div
                      key={dayIdx}
                      onClick={() => openSlot(dayIdx, slot.h, slot.m)}
                      className={cn(
                        'border-l border-b border-gray-100 cursor-pointer hover:bg-pink-50/50 transition-colors relative',
                        isToday && 'bg-pink-50/20',
                        slot.m === 0 && 'border-t border-gray-200'
                      )}
                    />
                  )
                })}
              </div>
            ))}

            {/* Appointment overlays */}
            {appointments.map(appt => {
              const apptDate = new Date(appt.scheduledAt)
              const dayIdx = Math.round((apptDate.getTime() - weekStart.getTime()) / (86400000))
              if (dayIdx < 0 || dayIdx > 6) return null
              const startMinutes = apptDate.getHours() * 60 + apptDate.getMinutes()
              const slotStart = START_HOUR * 60
              if (startMinutes < slotStart) return null
              const top = ((startMinutes - slotStart) / 30) * SLOT_HEIGHT
              const height = Math.max((appt.durationMinutes / 30) * SLOT_HEIGHT, SLOT_HEIGHT / 2)

              return (
                <div
                  key={appt.id}
                  onClick={e => { e.stopPropagation(); openAppointment(appt) }}
                  className={cn(
                    'absolute rounded-md border px-1.5 py-0.5 text-xs cursor-pointer overflow-hidden z-20 mx-0.5',
                    STATUS_COLORS[appt.status] || 'bg-gray-100 border-gray-300'
                  )}
                  style={{
                    top: `${top}px`,
                    height: `${height - 2}px`,
                    left: `calc(60px + ${dayIdx} * ((100% - 60px) / 7) + 2px)`,
                    width: `calc((100% - 60px) / 7 - 4px)`,
                  }}
                >
                  <p className="font-medium truncate">{appt.patient?.name}</p>
                  <p className="truncate opacity-75">{appt.procedure?.name || ''}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Drawer */}
      {drawerOpen && (
        <AppointmentDrawer
          appointment={editingAppointment}
          professionals={professionals}
          selectedProfessionalId={selectedProfessional}
          prefill={prefill}
          onClose={handleDrawerClose}
        />
      )}
    </div>
  )
}

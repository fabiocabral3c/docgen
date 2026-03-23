import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Users, FileText, Calendar } from 'lucide-react'
import { patientsApi, Patient } from '../../lib/api'
import { formatCPF } from '../../lib/utils'

export default function Patients() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await patientsApi.list(debouncedSearch || undefined)
      setPatients(data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [debouncedSearch])

  useEffect(() => { load() }, [load])

  const activeContracts = patients.reduce((s, p) => s + (p._count?.contracts || 0), 0)

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pacientes</h1>
          <p className="text-sm text-gray-500 mt-1">{patients.length} pacientes cadastrados</p>
        </div>
        <button onClick={() => navigate('/patients/new')} className="flex items-center gap-2 bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Novo Paciente
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pink-100 flex items-center justify-center"><Users className="w-5 h-5 text-pink-600" /></div>
          <div><p className="text-2xl font-bold text-gray-900">{patients.length}</p><p className="text-xs text-gray-500">Total de pacientes</p></div>
        </div>
        <div className="bg-white rounded-xl border p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center"><FileText className="w-5 h-5 text-green-600" /></div>
          <div><p className="text-2xl font-bold text-gray-900">{activeContracts}</p><p className="text-xs text-gray-500">Contratos ativos</p></div>
        </div>
        <div className="bg-white rounded-xl border p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center"><Calendar className="w-5 h-5 text-blue-600" /></div>
          <div><p className="text-2xl font-bold text-gray-900">{patients.reduce((s, p) => s + (p._count?.appointments || 0), 0)}</p><p className="text-xs text-gray-500">Total agendamentos</p></div>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder="Buscar por nome ou CPF..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500" />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" /></div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Paciente</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">CPF</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Telefone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Contratos</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Agendamentos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {patients.map(p => (
                <tr key={p.id} onClick={() => navigate(`/patients/${p.id}`)} className="hover:bg-pink-50 cursor-pointer transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xs font-bold">
                        {p.name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{p.name}</p>
                        {p.email && <p className="text-xs text-gray-400">{p.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.cpf ? formatCPF(p.cpf) : '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{p.phone || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{p._count?.contracts || 0}</td>
                  <td className="px-4 py-3 text-gray-600">{p._count?.appointments || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {patients.length === 0 && <p className="text-center text-gray-400 py-12">Nenhum paciente encontrado</p>}
        </div>
      )}
    </div>
  )
}

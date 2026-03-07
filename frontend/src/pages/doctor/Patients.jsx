import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Eye, FileText, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { STATUS_LABELS } from '../../lib/constants'
import StatusBadge from '../../components/shared/StatusBadge'

export default function Patients() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase.from('patients').select('*').order('created_at', { ascending: false })
      setPatients(data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = patients.filter(p => {
    const matchSearch = (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.uhid || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.chiefComplaint || p.chief_complaint || '').toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || p.status === statusFilter
    return matchSearch && matchStatus
  })

  const statuses = ['all', ...new Set(patients.map(p => p.status).filter(Boolean))]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">{patients.length} total patients</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => navigate('/doctor/register')} className="btn btn-primary">
            <Plus className="w-4 h-4" /> New Patient
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, UHID, complaint..."
            className="input pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {statuses.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === s ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'
              }`}>
              {s === 'all' ? 'All' : STATUS_LABELS[s] || s}
            </button>
          ))}
        </div>
      </div>

      {/* Patients Table */}
      <div className="card">
        {loading ? (
          <div className="p-12 text-center text-text-secondary">Loading patients...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>UHID</th>
                  <th>Age/Gender</th>
                  <th>Chief Complaint</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(patient => (
                  <tr key={patient.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center text-xs font-bold text-sky-700">
                          {(patient.name || 'P').split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <div className="font-medium text-sm text-text">{patient.name}</div>
                          <div className="text-xs text-text-muted">{patient.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm font-mono">{patient.uhid}</td>
                    <td className="text-sm">{patient.age}/{patient.gender}</td>
                    <td className="text-sm max-w-[200px] truncate">{patient.chiefComplaint || patient.chief_complaint}</td>
                    <td><StatusBadge status={patient.status} /></td>
                    <td className="text-sm">{patient.assignedTo || patient.assigned_to}</td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={() => navigate(`/doctor/patients/${patient.id}`)}
                          className="btn btn-ghost btn-sm" title="View Profile">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => navigate('/doctor/case-history')}
                          className="btn btn-ghost btn-sm" title="Case Sheet">
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="p-12 text-center text-text-secondary">
            No patients found matching your criteria
          </div>
        )}
      </div>
    </div>
  )
}

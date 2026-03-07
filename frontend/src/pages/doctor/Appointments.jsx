import { useState, useEffect } from 'react'
import { Calendar, Clock, Search, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export default function Appointments() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('list')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase.from('staff_appointments').select('*').order('appointment_date', { ascending: false }).order('appointment_time')
      setAppointments(data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = appointments.filter(a => {
    const name = a.patientName || a.patient_name || ''
    const doc = a.doctor || a.doctor_name || ''
    const matchSearch = name.toLowerCase().includes(search.toLowerCase()) || doc.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || a.status === filter
    return matchSearch && matchFilter
  })

  const statusBadge = (status) => {
    const map = { waiting: 'badge-pending', in_progress: 'badge-treatment', completed: 'badge-completed' }
    const labels = { waiting: 'Waiting', in_progress: 'In Progress', completed: 'Completed' }
    return <span className={`badge ${map[status] || 'badge-draft'}`}>{labels[status] || status}</span>
  }

  const today = new Date()
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay()

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Calendar className="w-6 h-6" /> Appointments</h1>
          <p className="page-subtitle">Manage today's and upcoming appointments</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="flex bg-surface-alt rounded-lg p-0.5">
            <button onClick={() => setView('list')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${view === 'list' ? 'bg-white shadow-sm' : ''}`}>List</button>
            <button onClick={() => setView('calendar')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${view === 'calendar' ? 'bg-white shadow-sm' : ''}`}>Calendar</button>
          </div>
        </div>
      </div>

      {view === 'list' ? (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="input pl-9" />
            </div>
            <div className="flex gap-2">
              {['all', 'waiting', 'in_progress', 'completed'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filter === f ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'}`}>
                  {f === 'all' ? 'All' : f === 'waiting' ? 'Waiting' : f === 'in_progress' ? 'Active' : 'Done'}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            {loading ? (
              <div className="p-12 text-center text-text-secondary">Loading appointments...</div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Type</th>
                      <th>Department</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => (
                      <tr key={a.id}>
                        <td className="text-sm font-medium">{a.time || a.appointment_time}</td>
                        <td>
                          <div className="font-medium text-sm">{a.patientName || a.patient_name}</div>
                          <div className="text-xs text-text-muted">{a.patientId || a.patient_id}</div>
                        </td>
                        <td className="text-sm">{a.doctor || a.doctor_name}</td>
                        <td><span className="badge badge-review">{a.type || a.appointment_type}</span></td>
                        <td className="text-sm">{a.department}</td>
                        <td>{statusBadge(a.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="p-8 text-center text-text-muted text-sm">No appointments found</div>
            )}
          </div>
        </>
      ) : (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <button className="btn btn-ghost btn-sm"><ChevronLeft className="w-4 h-4" /></button>
            <h3 className="font-semibold text-text">{today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
            <button className="btn btn-ghost btn-sm"><ChevronRight className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center text-xs font-semibold text-text-muted py-2">{d}</div>
            ))}
            {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const isToday = day === today.getDate()
              const hasAppt = appointments.some(a => {
                const d = (a.date || a.appointment_date || '')
                return parseInt(d.split('-')[2]) === day
              })
              return (
                <div key={day}
                  className={`text-center py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                    isToday ? 'bg-primary text-white font-bold' :
                    hasAppt ? 'bg-primary/10 text-primary font-medium hover:bg-primary/20' :
                    'hover:bg-gray-100'
                  }`}>
                  {day}
                  {hasAppt && !isToday && <div className="w-1 h-1 bg-primary rounded-full mx-auto mt-0.5" />}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

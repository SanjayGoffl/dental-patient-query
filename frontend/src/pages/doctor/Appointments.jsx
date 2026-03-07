import { useState, useEffect } from 'react'
import {
  Calendar, Search, RefreshCw, ChevronLeft, ChevronRight,
  CheckCircle, XCircle, Clock, UserCheck, ShieldCheck, AlertTriangle
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const STATUS_CONFIG = {
  scheduled:   { label: 'Scheduled',    cls: 'badge-approved' },
  waiting:     { label: 'Waiting',      cls: 'badge-pending' },
  in_progress: { label: 'Active',       cls: 'badge-treatment' },
  completed:   { label: 'Completed',    cls: 'badge-completed' },
  not_visited: { label: 'Not Visited',  cls: 'badge-rejected' },
  cancelled:   { label: 'Cancelled',    cls: 'badge-closed' },
  pending_approval: { label: 'Pending', cls: 'badge-draft' },
}

export default function Appointments() {
  const { user } = useAuthStore()
  const role = user?.role
  const isReception = role === 'reception'
  const isDoctorView = role === 'senior_resident' || role === 'hod'

  const getWeekWindow = () => {
    const now = new Date()
    const start = new Date(now)
    const end = new Date(now)
    start.setDate(now.getDate() - 7)
    end.setDate(now.getDate() + 7)
    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
    }
  }

  const sortByDateTimeDesc = (rows) => {
    return [...rows].sort((a, b) => {
      const aTs = `${a.appointment_date || a.date || ''}T${a.appointment_time || a.time || '00:00'}`
      const bTs = `${b.appointment_date || b.date || ''}T${b.appointment_time || b.time || '00:00'}`
      return new Date(bTs) - new Date(aTs)
    })
  }

  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(isReception ? 'scheduled' : 'all')
  const [view, setView] = useState('list')
  const [verifying, setVerifying] = useState(null) // appointment being ID-verified

  const today = new Date()
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay()

  const load = async () => {
    setLoading(true)
    try {
      // Reception sees portal appointments (scheduled/waiting/completed)
      // Other staff see staff_appointments
      if (isDoctorView) {
        const [portalRes, staffRes] = await Promise.all([
          supabase
            .from('appointments')
            .select('*')
            .order('appointment_date', { ascending: false })
            .order('appointment_time'),
          supabase
            .from('staff_appointments')
            .select('*')
            .order('appointment_date', { ascending: false })
            .order('appointment_time'),
        ])

        const portal = (portalRes.data || []).map(a => ({ ...a, _source: 'portal' }))
        const staff = (staffRes.data || []).map(a => ({ ...a, _source: 'staff' }))
        const seen = new Set(
          portal.map(a => `${a.patient_name}|${a.appointment_date}|${a.appointment_time}|${a.department}`)
        )
        const dedupedStaff = staff.filter(
          a => !seen.has(`${a.patient_name}|${a.appointment_date}|${a.appointment_time}|${a.department}`)
        )

        setAppointments(sortByDateTimeDesc([...portal, ...dedupedStaff]))
      } else if (isReception) {
        const { start, end } = getWeekWindow()
        const q = supabase
          .from('appointments')
          .select('*')
          .gte('appointment_date', start)
          .lte('appointment_date', end)
          .order('appointment_date', { ascending: false })
          .order('appointment_time')
        const { data } = await q
        setAppointments(data || [])
      } else {
        const { start, end } = getWeekWindow()
        const { data } = await supabase
          .from('staff_appointments')
          .select('*')
          .gte('appointment_date', start)
          .lte('appointment_date', end)
          .order('appointment_date', { ascending: false })
          .order('appointment_time')
        setAppointments(data || [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const changeStatus = async (apptId, newStatus) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status: newStatus })
      .eq('id', apptId)
    if (error) { toast.error('Failed to update status'); return }
    setAppointments(prev => prev.map(a => a.id === apptId ? { ...a, status: newStatus } : a))
    toast.success(`Status updated to: ${STATUS_CONFIG[newStatus]?.label || newStatus}`)
  }

  const markWaiting = (apptId) => changeStatus(apptId, 'waiting')
  const markCompleted = (apptId) => changeStatus(apptId, 'completed')
  const markNotVisited = (apptId) => changeStatus(apptId, 'not_visited')

  const verifyId = (appt) => setVerifying(appt)
  const confirmVerify = () => {
    toast.success(`Patient ID verified: ${verifying.patient_name}`)
    setVerifying(null)
  }

  const filtered = appointments.filter(a => {
    const name = (a.patient_name || a.patientName || '').toLowerCase()
    const doc = (a.doctor_name || a.doctor || '').toLowerCase()
    const matchSearch = name.includes(search.toLowerCase()) || doc.includes(search.toLowerCase())
    const matchFilter = filter === 'all' || a.status === filter
    return matchSearch && matchFilter
  })

  const filterOptions = isReception
    ? ['all', 'scheduled', 'waiting', 'completed', 'not_visited']
    : isDoctorView
      ? ['all', 'pending_approval', 'scheduled', 'waiting', 'in_progress', 'completed', 'cancelled', 'not_visited']
      : ['all', 'scheduled', 'waiting', 'in_progress', 'completed', 'cancelled']

  const filterLabel = { all: 'All', scheduled: 'Scheduled', waiting: 'Waiting', completed: 'Completed', not_visited: 'Not Visited', in_progress: 'Active', cancelled: 'Cancelled' }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Calendar className="w-6 h-6" /> Appointments</h1>
          <p className="page-subtitle">
            {isReception ? 'Manage patient check-in and appointment status' : 'View upcoming and past appointments'}
          </p>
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
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patient or doctor..." className="input pl-9" />
            </div>
            <div className="flex flex-wrap gap-2">
              {filterOptions.map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filter === f ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'}`}>
                  {filterLabel[f] || f}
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
                      <th>Date / Time</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Type</th>
                      <th>Status</th>
                      {isReception && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => {
                      const sc = STATUS_CONFIG[a.status] || { label: a.status, cls: 'badge-draft' }
                      return (
                        <tr key={a.id}>
                          <td>
                            <div className="text-sm font-medium">{a.appointment_date || a.date}</div>
                            <div className="text-xs text-text-muted">{a.appointment_time || a.time}</div>
                          </td>
                          <td>
                            <div className="font-medium text-sm">{a.patient_name || a.patientName}</div>
                            <div className="text-xs text-text-muted">{a.department}</div>
                          </td>
                          <td className="text-sm">{a.doctor_name || a.doctor || '—'}</td>
                          <td><span className="badge badge-review">{a.appointment_type || a.type}</span></td>
                          <td><span className={`badge ${sc.cls}`}>{sc.label}</span></td>
                          {isReception && (
                            <td>
                              <div className="flex items-center gap-1 flex-wrap">
                                {a.status === 'scheduled' && (
                                  <>
                                    <button
                                      onClick={() => verifyId(a)}
                                      title="Verify Patient ID"
                                      className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                                    >
                                      <ShieldCheck className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => markWaiting(a.id)}
                                      title="Mark as Waiting"
                                      className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100"
                                    >
                                      <Clock className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => markNotVisited(a.id)}
                                      title="Mark Not Visited"
                                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                {a.status === 'waiting' && (
                                  <>
                                    <button
                                      onClick={() => markCompleted(a.id)}
                                      title="Mark Completed"
                                      className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => markNotVisited(a.id)}
                                      title="Mark Not Visited"
                                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      )
                    })}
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
        /* Calendar view */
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
                const d = (a.appointment_date || a.date || '')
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

      {/* ID Verification Modal */}
      {verifying && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-text">ID Verification</h3>
                <p className="text-xs text-text-secondary">Verify patient identity</p>
              </div>
            </div>
            <div className="space-y-2 mb-6">
              <div className="p-3 bg-surface-alt rounded-xl">
                <div className="text-xs text-text-muted">Patient Name</div>
                <div className="font-semibold text-text">{verifying.patient_name}</div>
              </div>
              <div className="p-3 bg-surface-alt rounded-xl">
                <div className="text-xs text-text-muted">Appointment Date &amp; Time</div>
                <div className="font-semibold text-text">{verifying.appointment_date} at {verifying.appointment_time}</div>
              </div>
              <div className="p-3 bg-surface-alt rounded-xl">
                <div className="text-xs text-text-muted">Type</div>
                <div className="font-semibold text-text">{verifying.appointment_type}</div>
              </div>
              {verifying.reason && (
                <div className="p-3 bg-surface-alt rounded-xl">
                  <div className="text-xs text-text-muted">Reason</div>
                  <div className="text-sm text-text">{verifying.reason}</div>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setVerifying(null)} className="btn btn-secondary flex-1">Cancel</button>
              <button onClick={confirmVerify} className="btn btn-primary flex-1 flex items-center gap-2">
                <UserCheck className="w-4 h-4" /> Confirm ID
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

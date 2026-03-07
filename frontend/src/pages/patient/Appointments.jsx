import { useState, useEffect } from 'react'
import { Calendar, Clock, Plus, MapPin, User, RefreshCw, CheckCircle, XCircle, HourglassIcon } from 'lucide-react'
import { DEPARTMENTS } from '../../lib/constants'
import Modal from '../../components/shared/Modal'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

const STATUS_CONFIG = {
  pending_approval: {
    label: 'Awaiting Approval',
    badge: 'badge-pending',
    icon: HourglassIcon,
    desc: 'Your request is waiting for staff review.',
  },
  scheduled: {
    label: 'Confirmed',
    badge: 'badge-completed',
    icon: CheckCircle,
    desc: 'Your appointment is confirmed.',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'badge-rejected',
    icon: XCircle,
    desc: 'This appointment was not approved.',
  },
  completed: {
    label: 'Completed',
    badge: 'badge-completed',
    icon: CheckCircle,
    desc: 'Appointment completed.',
  },
  // legacy fallback
  waiting: { label: 'Scheduled', badge: 'badge-pending', icon: HourglassIcon, desc: '' },
  in_progress: { label: 'In Progress', badge: 'badge-treatment', icon: HourglassIcon, desc: '' },
}

export default function Appointments() {
  const { user } = useAuthStore()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBooking, setShowBooking] = useState(false)
  const [filter, setFilter] = useState('all')
  const [submitting, setSubmitting] = useState(false)
  const [bookingForm, setBookingForm] = useState({
    department: '', date: '', time: '', type: 'New', reason: '',
  })

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      setAppointments(data || [])
    } catch (err) {
      console.error(err)
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user])

  const FILTERS = ['all', 'pending_approval', 'scheduled', 'completed', 'cancelled']

  const filtered = filter === 'all'
    ? appointments
    : appointments.filter(a => a.status === filter)

  const handleBook = async () => {
    if (!bookingForm.department || !bookingForm.date || !bookingForm.time) {
      toast.error('Please fill department, date and time')
      return
    }
    setSubmitting(true)
    try {
      const patientName = user?.name || 'Patient'

      // 1. Insert appointment with pending_approval status
      const { data: apptData, error: apptErr } = await supabase
        .from('appointments')
        .insert({
          patient_id: user.id,
          patient_name: patientName,
          department: bookingForm.department,
          appointment_date: bookingForm.date,
          appointment_time: bookingForm.time,
          appointment_type: bookingForm.type,
          reason: bookingForm.reason,
          doctor_name: 'Pending Assignment',
          status: 'pending_approval',
        })
        .select()
        .single()

      if (apptErr) throw apptErr

      // 2. Insert into approval_queue so staff can see and act on it
      const { error: aqErr } = await supabase.from('approval_queue').insert({
        patient_name: patientName,
        approval_type: 'Appointment Request',
        submitted_by_name: patientName,
        priority: 'normal',
        notes: [
          `Department: ${bookingForm.department}`,
          `Date: ${bookingForm.date} at ${bookingForm.time}`,
          `Type: ${bookingForm.type} Visit`,
          bookingForm.reason ? `Reason: ${bookingForm.reason}` : '',
        ].filter(Boolean).join('\n'),
        status: 'pending',
        // Store the appointment id so we can link back on approval
        appointment_id: apptData?.id || null,
        patient_id: null, // no patients table FK for portal patients
      })

      if (aqErr) {
        // If approval_queue insert fails (e.g. missing column), still succeed for patient
        console.warn('approval_queue insert warn:', aqErr.message)
      }

      toast.success('Appointment request sent! Awaiting staff approval.')
      setShowBooking(false)
      setBookingForm({ department: '', date: '', time: '', type: 'New', reason: '' })
      load()
    } catch (err) {
      console.error(err)
      toast.error('Failed to submit appointment request')
    } finally {
      setSubmitting(false)
    }
  }

  const statusBadge = (status) => {
    const cfg = STATUS_CONFIG[status] || { label: status, badge: 'badge-draft' }
    return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
  }

  const filterLabel = (f) => {
    if (f === 'all') return 'All'
    return STATUS_CONFIG[f]?.label || f
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">Book and track your dental appointments</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => setShowBooking(true)} className="btn btn-primary">
            <Plus className="w-4 h-4" /> Book Appointment
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'
            }`}>
            {filterLabel(f)}
          </button>
        ))}
      </div>

      {loading && (
        <div className="card p-8 text-center text-text-secondary">Loading appointments...</div>
      )}

      {/* Appointments List */}
      {!loading && (
        <div className="space-y-3">
          {filtered.length > 0 ? filtered.map(apt => {
            const cfg = STATUS_CONFIG[apt.status] || { label: apt.status, badge: 'badge-draft', desc: '' }
            return (
              <div key={apt.id} className={`card p-5 border-l-4 ${
                apt.status === 'scheduled' ? 'border-success' :
                apt.status === 'cancelled' ? 'border-danger' :
                apt.status === 'pending_approval' ? 'border-warning' :
                'border-primary'
              }`}>
                <div className="flex items-start gap-4">
                  {/* Date block */}
                  <div className="w-14 h-14 bg-primary/10 rounded-xl flex flex-col items-center justify-center shrink-0">
                    <div className="text-lg font-bold text-primary">
                      {(apt.appointment_date || '').split('-')[2] || '--'}
                    </div>
                    <div className="text-[10px] text-primary/70 font-medium uppercase">
                      {apt.appointment_date
                        ? new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })
                        : ''}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h3 className="font-semibold text-text">
                        {apt.department}
                        {apt.doctor_name && apt.doctor_name !== 'Pending Assignment' && (
                          <span className="text-text-secondary font-normal text-sm ml-2">— {apt.doctor_name}</span>
                        )}
                      </h3>
                      {statusBadge(apt.status)}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-text-secondary">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {apt.appointment_time}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> {apt.appointment_type} Visit
                      </span>
                    </div>

                    {apt.reason && (
                      <p className="text-xs text-text-muted mt-1 truncate">Reason: {apt.reason}</p>
                    )}

                    {/* Status message */}
                    {cfg.desc && (
                      <p className={`text-xs mt-2 font-medium ${
                        apt.status === 'scheduled' ? 'text-success' :
                        apt.status === 'cancelled' ? 'text-danger' :
                        'text-warning'
                      }`}>
                        {cfg.desc}
                        {apt.status === 'cancelled' && apt.rejection_reason && (
                          <span className="text-text-muted font-normal ml-1">— {apt.rejection_reason}</span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          }) : (
            <div className="card p-12 text-center">
              <Calendar className="w-12 h-12 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary font-medium">No appointments found</p>
              <p className="text-sm text-text-muted mt-1">Book an appointment to get started</p>
            </div>
          )}
        </div>
      )}

      {/* Booking Modal */}
      <Modal open={showBooking} onClose={() => setShowBooking(false)} title="Request an Appointment" size="lg">
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
            Your request will be reviewed by our staff and confirmed shortly.
          </div>

          <div>
            <label className="label">Department *</label>
            <select
              value={bookingForm.department}
              onChange={e => setBookingForm(p => ({ ...p, department: e.target.value }))}
              className="input"
            >
              <option value="">Select department</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Preferred Date *</label>
              <input
                type="date"
                value={bookingForm.date}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setBookingForm(p => ({ ...p, date: e.target.value }))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Preferred Time *</label>
              <select
                value={bookingForm.time}
                onChange={e => setBookingForm(p => ({ ...p, time: e.target.value }))}
                className="input"
              >
                <option value="">Select time</option>
                {['09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30'].map(t =>
                  <option key={t} value={t}>{t}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Visit Type</label>
            <select
              value={bookingForm.type}
              onChange={e => setBookingForm(p => ({ ...p, type: e.target.value }))}
              className="input"
            >
              <option value="New">New Consultation</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>

          <div>
            <label className="label">Reason for Visit</label>
            <textarea
              value={bookingForm.reason}
              onChange={e => setBookingForm(p => ({ ...p, reason: e.target.value }))}
              className="input min-h-[80px]"
              placeholder="Briefly describe your concern..."
            />
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button onClick={() => setShowBooking(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleBook} className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Submitting...
                </span>
              ) : 'Submit Request'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

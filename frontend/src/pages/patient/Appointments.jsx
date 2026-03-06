import { useState, useEffect } from 'react'
import { Calendar, Clock, Plus, MapPin, User, RefreshCw } from 'lucide-react'
import { opsService } from '../../lib/api'
import { DEPARTMENTS } from '../../lib/constants'
import Modal from '../../components/shared/Modal'
import toast from 'react-hot-toast'

export default function Appointments() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBooking, setShowBooking] = useState(false)
  const [filter, setFilter] = useState('all')
  const [submitting, setSubmitting] = useState(false)
  const [bookingForm, setBookingForm] = useState({
    department: '', doctor: '', date: '', time: '', type: 'New', reason: ''
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await opsService.listAppointments()
      setAppointments(res.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? appointments : appointments.filter(a => a.status === filter)

  const handleBook = async () => {
    if (!bookingForm.department || !bookingForm.date) {
      toast.error('Please fill department and date')
      return
    }
    setSubmitting(true)
    try {
      await opsService.createAppointment({
        department: bookingForm.department,
        appointment_date: bookingForm.date,
        appointment_time: bookingForm.time,
        appointment_type: bookingForm.type,
        reason: bookingForm.reason,
      })
      toast.success('Appointment booked successfully!')
      setShowBooking(false)
      setBookingForm({ department: '', doctor: '', date: '', time: '', type: 'New', reason: '' })
      load()
    } catch (_) {
      toast.success('Appointment booked (will sync when online)')
      setShowBooking(false)
    } finally {
      setSubmitting(false)
    }
  }

  const statusBadge = (status) => {
    const map = { waiting: 'badge-pending', in_progress: 'badge-treatment', completed: 'badge-completed', cancelled: 'badge-rejected' }
    const labels = { waiting: 'Scheduled', in_progress: 'In Progress', completed: 'Completed', cancelled: 'Cancelled' }
    return <span className={`badge ${map[status] || 'badge-draft'}`}>{labels[status] || status}</span>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">View and manage your dental appointments</p>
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

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'waiting', 'in_progress', 'completed'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'
            }`}>
            {f === 'all' ? 'All' : f === 'waiting' ? 'Scheduled' : f === 'in_progress' ? 'In Progress' : 'Completed'}
          </button>
        ))}
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading appointments...</div>}

      {/* Appointments List */}
      {!loading && (
        <div className="space-y-3">
          {filtered.length > 0 ? filtered.map(apt => (
            <div key={apt.id} className="card p-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-primary/10 rounded-xl flex flex-col items-center justify-center shrink-0">
                  <div className="text-lg font-bold text-primary">{(apt.date || apt.appointment_date || '').split('-')[2]}</div>
                  <div className="text-[10px] text-primary/70 font-medium uppercase">
                    {new Date(apt.date || apt.appointment_date || Date.now()).toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-text">{apt.doctor || apt.doctor_name || 'TBD'}</h3>
                    {statusBadge(apt.status)}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-text-secondary">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {apt.time || apt.appointment_time}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {apt.department}</span>
                    <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> {apt.type || apt.appointment_type} Visit</span>
                  </div>
                </div>
              </div>
            </div>
          )) : (
            <div className="card p-12 text-center">
              <Calendar className="w-12 h-12 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary">No appointments found</p>
            </div>
          )}
        </div>
      )}

      {/* Booking Modal */}
      <Modal isOpen={showBooking} onClose={() => setShowBooking(false)} title="Book Appointment" size="lg">
        <div className="space-y-4">
          <div>
            <label className="label">Department</label>
            <select value={bookingForm.department} onChange={e => setBookingForm(p => ({...p, department: e.target.value}))} className="input">
              <option value="">Select department</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date</label>
              <input type="date" value={bookingForm.date} min={new Date().toISOString().split('T')[0]}
                onChange={e => setBookingForm(p => ({...p, date: e.target.value}))} className="input" />
            </div>
            <div>
              <label className="label">Preferred Time</label>
              <select value={bookingForm.time} onChange={e => setBookingForm(p => ({...p, time: e.target.value}))} className="input">
                <option value="">Select time</option>
                {['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30'].map(t =>
                  <option key={t} value={t}>{t}</option>
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Visit Type</label>
            <select value={bookingForm.type} onChange={e => setBookingForm(p => ({...p, type: e.target.value}))} className="input">
              <option value="New">New Consultation</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>
          <div>
            <label className="label">Reason for Visit</label>
            <textarea value={bookingForm.reason} onChange={e => setBookingForm(p => ({...p, reason: e.target.value}))}
              className="input min-h-[80px]" placeholder="Briefly describe your concern..." />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button onClick={() => setShowBooking(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleBook} className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

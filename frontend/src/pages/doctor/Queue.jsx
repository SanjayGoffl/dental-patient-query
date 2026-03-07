import { useState, useEffect } from 'react'
import { Kanban, Clock, UserCheck, CheckCircle, ArrowRight, User, RefreshCw, UserPlus, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function Queue() {
  const { user } = useAuthStore()
  const isReception = user?.role === 'reception'

  const [queue, setQueue] = useState({ waiting: [], inConsultation: [], completed: [] })
  const [loading, setLoading] = useState(true)
  const [showRegModal, setShowRegModal] = useState(false)
  const [regForm, setRegForm] = useState({ name: '', phone: '', age: '', gender: 'M', chief_complaint: '', doctor_name: '' })
  const [registering, setRegistering] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const { data } = await supabase.from('queue_entries').select('*').eq('queue_date', today).order('created_at')
      const all = data || []
      setQueue({
        waiting: all.filter(e => e.status === 'waiting'),
        inConsultation: all.filter(e => e.status === 'in_consultation'),
        completed: all.filter(e => e.status === 'completed'),
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const callNext = async () => {
    if (queue.waiting.length === 0) { toast.error('No patients waiting'); return }
    const next = queue.waiting[0]
    const { error } = await supabase.from('queue_entries').update({ status: 'in_consultation' }).eq('id', next.id)
    if (error) { toast.error('Failed to update queue'); return }
    setQueue(prev => ({
      ...prev,
      waiting: prev.waiting.slice(1),
      inConsultation: [...prev.inConsultation, { ...next, status: 'in_consultation' }],
    }))
    toast.success(`${next.name} called for consultation`)
  }

  const completeConsultation = async (id) => {
    const patient = queue.inConsultation.find(p => p.id === id)
    const { error } = await supabase.from('queue_entries').update({ status: 'completed' }).eq('id', id)
    if (error) { toast.error('Failed to update'); return }
    setQueue(prev => ({
      ...prev,
      inConsultation: prev.inConsultation.filter(p => p.id !== id),
      completed: [{ ...patient, status: 'completed' }, ...prev.completed],
    }))
    toast.success('Consultation completed')
  }

  // Register offline (walk-in) patient — auto-accepted, goes straight to queue
  const handleOfflineRegister = async (e) => {
    e.preventDefault()
    if (!regForm.name || !regForm.phone) { toast.error('Name and phone are required'); return }
    setRegistering(true)
    try {
      // Generate UHID
      const uhid = 'VIT-' + Date.now().toString().slice(-6)
      const token = 'T' + (queue.waiting.length + queue.inConsultation.length + 1).toString().padStart(2, '0')
      const today = new Date().toISOString().split('T')[0]

      // Insert into patients table
      const { data: patientData, error: patError } = await supabase.from('patients').insert({
        uhid,
        name: regForm.name,
        phone: regForm.phone,
        age: parseInt(regForm.age) || null,
        gender: regForm.gender,
        chief_complaint: regForm.chief_complaint,
        status: 'waiting',
        assigned_to: regForm.doctor_name || null,
      }).select().single()

      if (patError) throw patError

      // Insert directly into queue_entries (auto-accepted, no approval needed)
      const { data: qEntry, error: qError } = await supabase.from('queue_entries').insert({
        patient_id: patientData.id,
        name: regForm.name,
        uhid,
        token,
        queue_type: 'Walk-in',
        status: 'waiting',
        priority: 'normal',
        doctor_name: regForm.doctor_name || 'Unassigned',
        queue_date: today,
      }).select().single()

      if (qError) throw qError

      toast.success(`Walk-in patient registered: ${regForm.name} (Token: ${token})`)
      setQueue(prev => ({ ...prev, waiting: [...prev.waiting, qEntry] }))
      setShowRegModal(false)
      setRegForm({ name: '', phone: '', age: '', gender: 'M', chief_complaint: '', doctor_name: '' })
    } catch (err) {
      toast.error('Registration failed: ' + (err.message || 'Unknown error'))
    }
    setRegistering(false)
  }

  const Section = ({ title, icon: Icon, color, count, children }) => (
    <div className="card">
      <div className="card-header flex items-center justify-between">
        <h3 className="font-semibold text-text flex items-center gap-2">
          <Icon className={`w-5 h-5 ${color}`} /> {title}
        </h3>
        <span className={`badge ${color.includes('warning') ? 'badge-pending' : color.includes('success') ? 'badge-completed' : 'badge-treatment'}`}>
          {count}
        </span>
      </div>
      <div className="card-body">{children}</div>
    </div>
  )

  const { waiting, inConsultation, completed } = queue

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Kanban className="w-6 h-6" /> Patient Queue</h1>
          <p className="page-subtitle">Real-time patient queue management</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {isReception && (
            <button onClick={() => setShowRegModal(true)} className="btn btn-secondary flex items-center gap-2">
              <UserPlus className="w-4 h-4" /> Walk-in Patient
            </button>
          )}
          <button onClick={callNext} className="btn btn-primary">
            <ArrowRight className="w-4 h-4" /> Call Next Patient
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-warning">{waiting.length}</div>
          <div className="text-xs text-text-secondary">Waiting</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-primary">{inConsultation.length}</div>
          <div className="text-xs text-text-secondary">In Consultation</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-success">{completed.length}</div>
          <div className="text-xs text-text-secondary">Completed</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Waiting */}
        <Section title="Waiting" icon={Clock} color="text-warning" count={waiting.length}>
          <div className="space-y-2">
            {waiting.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-warning/5 border border-warning/20">
                <span className="text-lg font-bold text-warning">{i + 1}</span>
                <div className="flex-1">
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-xs text-text-muted">{p.uhid} | Token: {p.token}</div>
                  <div className="text-xs text-text-muted">{p.queue_type} | Wait: {p.wait_time || '-'}</div>
                </div>
                {p.priority === 'urgent' && <span className="badge badge-rejected">Urgent</span>}
              </div>
            ))}
            {waiting.length === 0 && <p className="text-sm text-text-muted text-center py-4">No patients waiting</p>}
          </div>
        </Section>

        {/* In Consultation */}
        <Section title="In Consultation" icon={UserCheck} color="text-primary" count={inConsultation.length}>
          <div className="space-y-2">
            {inConsultation.map(p => (
              <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-xs text-text-muted">{p.uhid} | {p.doctor_name}</div>
                </div>
                <button onClick={() => completeConsultation(p.id)} className="btn btn-success btn-sm">Done</button>
              </div>
            ))}
            {inConsultation.length === 0 && <p className="text-sm text-text-muted text-center py-4">No active consultations</p>}
          </div>
        </Section>

        {/* Completed */}
        <Section title="Completed" icon={CheckCircle} color="text-success" count={completed.length}>
          <div className="space-y-2">
            {completed.map(p => (
              <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-success/5 border border-success/20">
                <div className="w-8 h-8 bg-success/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-success" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-xs text-text-muted">{p.uhid} | {p.doctor_name || p.queue_type}</div>
                </div>
              </div>
            ))}
            {completed.length === 0 && <p className="text-sm text-text-muted text-center py-4">None completed yet</p>}
          </div>
        </Section>
      </div>

      {/* Walk-in Registration Modal */}
      {showRegModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-text">Walk-in Registration</h3>
                  <p className="text-xs text-text-secondary">Auto-accepted, added to queue immediately</p>
                </div>
              </div>
              <button onClick={() => setShowRegModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>
            <form onSubmit={handleOfflineRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Full Name *</label>
                  <input
                    value={regForm.name}
                    onChange={e => setRegForm(p => ({ ...p, name: e.target.value }))}
                    className="input"
                    placeholder="Patient name"
                    required
                  />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input
                    value={regForm.phone}
                    onChange={e => setRegForm(p => ({ ...p, phone: e.target.value }))}
                    className="input"
                    placeholder="+91 98765..."
                    required
                  />
                </div>
                <div>
                  <label className="label">Age</label>
                  <input
                    type="number"
                    value={regForm.age}
                    onChange={e => setRegForm(p => ({ ...p, age: e.target.value }))}
                    className="input"
                    placeholder="Age"
                    min={0}
                  />
                </div>
                <div>
                  <label className="label">Gender</label>
                  <select
                    value={regForm.gender}
                    onChange={e => setRegForm(p => ({ ...p, gender: e.target.value }))}
                    className="input"
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="O">Other</option>
                  </select>
                </div>
                <div>
                  <label className="label">Assign Doctor</label>
                  <input
                    value={regForm.doctor_name}
                    onChange={e => setRegForm(p => ({ ...p, doctor_name: e.target.value }))}
                    className="input"
                    placeholder="Doctor name"
                  />
                </div>
                <div className="col-span-2">
                  <label className="label">Chief Complaint</label>
                  <input
                    value={regForm.chief_complaint}
                    onChange={e => setRegForm(p => ({ ...p, chief_complaint: e.target.value }))}
                    className="input"
                    placeholder="Main complaint"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowRegModal(false)} className="btn btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={registering} className="btn btn-primary flex-1">
                  {registering ? 'Registering...' : 'Register & Add to Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

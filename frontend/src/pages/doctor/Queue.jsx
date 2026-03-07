import { useState, useEffect } from 'react'
import { Kanban, Clock, UserCheck, CheckCircle, ArrowRight, User, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

export default function Queue() {
  const [queue, setQueue] = useState({ waiting: [], inConsultation: [], completed: [] })
  const [loading, setLoading] = useState(true)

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
    </div>
  )
}

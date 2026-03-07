import { useState, useEffect } from 'react'
import { Send, MessageSquare, Clock, CheckCircle, ArrowRight, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function AskDoctor() {
  const { user } = useAuthStore()
  const [queries, setQueries] = useState([])
  const [loading, setLoading] = useState(true)
  const [newQuery, setNewQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [expanded, setExpanded] = useState(null)

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('patient_queries')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      if (data) setQueries(data)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load queries')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user])

  const handleSubmit = async () => {
    if (!newQuery.trim() || !user) return
    setSubmitting(true)
    try {
      const { data, error } = await supabase
        .from('patient_queries')
        .insert([{
          patient_id: user.id,
          question: newQuery.trim(),
          status: 'pending',
          current_level: 'junior_resident'
        }])
        .select('*')
        .single()

      if (error) throw error

      setQueries(prev => [data, ...prev])
      setNewQuery('')
      toast.success('Query submitted! Routed to the appropriate doctor.')
    } catch (err) {
      console.error(err)
      toast.error('Failed to submit query. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ask a Doctor</h1>
          <p className="page-subtitle">Submit questions that route through the medical hierarchy</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Routing Info */}
      <div className="card p-4">
        <p className="text-sm font-medium text-text mb-2">Query Routing Path:</p>
        <div className="flex items-center gap-2 text-xs text-text-secondary flex-wrap">
          <span className="bg-primary/10 text-primary px-2 py-1 rounded font-medium">You</span>
          <ArrowRight className="w-3 h-3" />
          <span className="bg-violet-100 text-violet-700 px-2 py-1 rounded font-medium">AI Triage</span>
          <ArrowRight className="w-3 h-3" />
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded font-medium">Junior Resident</span>
          <ArrowRight className="w-3 h-3" />
          <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded font-medium">Senior Resident</span>
          <ArrowRight className="w-3 h-3" />
          <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded font-medium">Asst. Professor</span>
        </div>
      </div>

      {/* New Query */}
      <div className="card p-6">
        <h3 className="font-semibold text-text mb-3">Ask a New Question</h3>
        <div className="flex gap-3">
          <textarea value={newQuery} onChange={e => setNewQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) handleSubmit() }}
            className="input flex-1 min-h-[80px]" placeholder="Describe your concern or question... (Ctrl+Enter to submit)" />
        </div>
        <div className="flex justify-end mt-3">
          <button onClick={handleSubmit} disabled={!newQuery.trim() || submitting} className="btn btn-primary">
            <Send className="w-4 h-4" /> {submitting ? 'Submitting...' : 'Submit Query'}
          </button>
        </div>
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading queries...</div>}

      {/* Query History */}
      {!loading && (
        <div className="space-y-3">
          <h3 className="font-semibold text-text">Your Queries</h3>
          {queries.length === 0 && (
            <div className="card p-8 text-center text-text-muted text-sm">No queries yet. Ask your first question above.</div>
          )}
          {queries.map(q => (
            <div key={q.id} className="card overflow-hidden">
              <div className="p-5 cursor-pointer" onClick={() => setExpanded(expanded === q.id ? null : q.id)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-text text-sm">{q.question}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {q.created_at?.split('T')[0] || new Date().toISOString().split('T')[0]}</span>
                        {q.current_level && <span>Assigned: {q.current_level.replace('_', ' ')}</span>}
                      </div>
                    </div>
                  </div>
                  <span className={`badge ${q.status === 'answered' ? 'badge-completed' : 'badge-pending'}`}>
                    {q.status === 'answered' ? 'Answered' : 'Pending'}
                  </span>
                </div>
              </div>
              {expanded === q.id && (q.answer) && (
                <div className="px-5 pb-5 border-t border-border pt-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-text leading-relaxed">{q.answer}</p>
                      <p className="text-xs text-text-muted mt-2">Answered by: {q.answered_by_name || 'Doctor'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

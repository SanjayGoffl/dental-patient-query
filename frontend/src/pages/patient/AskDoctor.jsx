import { useState, useEffect } from 'react'
import { Send, MessageSquare, Clock, CheckCircle, ArrowRight, RefreshCw } from 'lucide-react'
import { aiService } from '../../lib/api'
import toast from 'react-hot-toast'

export default function AskDoctor() {
  const [queries, setQueries] = useState([])
  const [loading, setLoading] = useState(true)
  const [newQuery, setNewQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [expanded, setExpanded] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await aiService.listQueries()
      setQueries(res.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async () => {
    if (!newQuery.trim()) return
    setSubmitting(true)
    try {
      const result = await aiService.submitQuery(newQuery)
      const newQ = {
        id: result.id || `Q${Date.now()}`,
        question: newQuery,
        date: new Date().toISOString().split('T')[0],
        status: result.status || 'pending',
        assignedTo: result.current_level === 'junior_resident' ? 'Junior Resident' : 'AI Triage',
        answer: result.answer || null,
        answeredBy: result.answered_by_name || null,
      }
      setQueries(prev => [newQ, ...prev])
      setNewQuery('')
      if (result.answer) {
        toast.success('Answered automatically by AI!')
      } else {
        toast.success('Query submitted! Routed to the appropriate doctor.')
      }
    } catch (_) {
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
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {q.date || q.created_at?.split('T')[0]}</span>
                        {(q.assignedTo || q.current_level) && <span>Assigned: {q.assignedTo || q.current_level}</span>}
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
                      <p className="text-xs text-text-muted mt-2">Answered by: {q.answeredBy || q.answered_by_name}</p>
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

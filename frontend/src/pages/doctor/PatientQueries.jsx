import { useEffect, useState } from 'react'
import { MessageSquare, CheckCircle, Clock, Send, User } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function PatientQueries() {
  const { user } = useAuthStore()
  const [queries, setQueries] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending') // 'pending' | 'answered' | 'all'
  const [selected, setSelected] = useState(null)
  const [answer, setAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchQueries()
  }, [filter])

  const fetchQueries = async () => {
    setLoading(true)
    let q = supabase.from('patient_queries').select('*').order('created_at', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    const { data, error } = await q
    if (!error) setQueries(data || [])
    setLoading(false)
  }

  const handleAnswer = async () => {
    if (!answer.trim()) { toast.error('Please type an answer'); return }
    setSubmitting(true)
    const { error } = await supabase.from('patient_queries').update({
      answer: answer.trim(),
      answered_by_name: user?.name || 'Doctor',
      status: 'answered',
    }).eq('id', selected.id)

    if (error) {
      toast.error('Failed to save answer')
    } else {
      toast.success('Answer submitted — patient will see it in their portal')
      setQueries(prev => prev.map(q =>
        q.id === selected.id
          ? { ...q, answer: answer.trim(), answered_by_name: user?.name || 'Doctor', status: 'answered' }
          : q
      ))
      setSelected(prev => ({ ...prev, answer: answer.trim(), status: 'answered' }))
      setAnswer('')
    }
    setSubmitting(false)
  }

  const formatDate = (d) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

  const filtered = queries.filter(q => filter === 'all' ? true : q.status === filter)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Patient Queries</h1>
          <p className="text-sm text-text-secondary mt-0.5">Review and answer questions from patients</p>
        </div>
        <div className="flex gap-2">
          {['pending', 'answered', 'all'].map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setSelected(null) }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                filter === f ? 'bg-primary text-white' : 'bg-surface-alt text-text-secondary hover:text-text'
              }`}
            >
              {f === 'pending' ? 'Pending' : f === 'answered' ? 'Answered' : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4 h-[calc(100vh-200px)]">
        {/* Query List */}
        <div className="w-80 shrink-0 overflow-y-auto space-y-2">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="card p-4 animate-pulse h-24" />
            ))
          ) : filtered.length === 0 ? (
            <div className="card p-8 text-center">
              <MessageSquare className="w-10 h-10 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary text-sm">No {filter === 'all' ? '' : filter} queries</p>
            </div>
          ) : (
            filtered.map(q => (
              <div
                key={q.id}
                onClick={() => { setSelected(q); setAnswer('') }}
                className={`card p-4 cursor-pointer hover:shadow-md transition-shadow ${selected?.id === q.id ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-text truncate">Patient Query</span>
                  </div>
                  {q.status === 'answered' ? (
                    <CheckCircle className="w-4 h-4 text-success shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-warning shrink-0" />
                  )}
                </div>
                <p className="text-sm text-text line-clamp-2">{q.question}</p>
                <p className="text-[10px] text-text-muted mt-2">{formatDate(q.created_at)}</p>
                {q.mode && (
                  <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 bg-surface-alt rounded text-text-secondary capitalize">
                    {q.mode}
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        {/* Detail Panel */}
        <div className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="card h-full flex flex-col items-center justify-center text-center p-8">
              <MessageSquare className="w-16 h-16 text-text-muted mb-4" />
              <p className="text-text-secondary">Select a query to view and respond</p>
            </div>
          ) : (
            <div className="card p-6 space-y-6">
              {/* Meta */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-text-muted">Submitted</div>
                  <div className="text-sm font-medium text-text">{formatDate(selected.created_at)}</div>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                  selected.status === 'answered' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                }`}>
                  {selected.status === 'answered' ? 'Answered' : 'Pending'}
                </span>
              </div>

              {/* Question */}
              <div>
                <div className="label mb-2">Patient Question</div>
                <div className="bg-surface-alt rounded-xl p-4 text-sm text-text leading-relaxed">
                  {selected.question}
                </div>
              </div>

              {/* Existing answer */}
              {selected.status === 'answered' && selected.answer && (
                <div>
                  <div className="label mb-2">Your Answer</div>
                  <div className="bg-success/5 border border-success/20 rounded-xl p-4 text-sm text-text leading-relaxed">
                    {selected.answer}
                  </div>
                  {selected.answered_by_name && (
                    <p className="text-xs text-text-muted mt-1">Answered by: {selected.answered_by_name}</p>
                  )}
                </div>
              )}

              {/* Answer Input */}
              {selected.status !== 'answered' && (
                <div>
                  <div className="label mb-2">Your Answer</div>
                  <textarea
                    rows={5}
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    placeholder="Type your answer to the patient's question..."
                    className="input resize-none"
                  />
                  <button
                    onClick={handleAnswer}
                    disabled={submitting || !answer.trim()}
                    className="btn btn-primary mt-3 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Submitting...' : 'Submit Answer'}
                  </button>
                </div>
              )}

              {/* Re-answer option */}
              {selected.status === 'answered' && (
                <div>
                  <div className="label mb-2">Update Answer (optional)</div>
                  <textarea
                    rows={4}
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    placeholder="Type to revise your answer..."
                    className="input resize-none"
                  />
                  {answer.trim() && (
                    <button
                      onClick={handleAnswer}
                      disabled={submitting}
                      className="btn btn-primary mt-3 flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? 'Updating...' : 'Update Answer'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

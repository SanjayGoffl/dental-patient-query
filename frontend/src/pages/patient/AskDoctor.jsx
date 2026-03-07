import { useState, useEffect } from 'react'
import { Send, MessageSquare, Clock, CheckCircle, ArrowRight, RefreshCw, Paperclip, X, FileText } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const ATTACHMENT_MARKER = '[Attachment]'

const parseAttachmentFromQuestion = (question = '') => {
  const markerIndex = question.indexOf(ATTACHMENT_MARKER)
  if (markerIndex === -1) return { text: question, attachment: null }
  const text = question.slice(0, markerIndex).trim()
  const raw = question.slice(markerIndex + ATTACHMENT_MARKER.length).trim()
  const [namePart, urlPart] = raw.split('::').map(v => (v || '').trim())
  if (!urlPart) return { text: question, attachment: null }
  return {
    text,
    attachment: {
      name: namePart || 'Attachment',
      url: urlPart,
    },
  }
}

const withAttachment = (question, attachment) => {
  if (!attachment) return question
  const base = (question || '').trim()
  return `${base}${base ? '\n\n' : ''}${ATTACHMENT_MARKER} ${attachment.name} :: ${attachment.url}`
}

export default function AskDoctor() {
  const { user } = useAuthStore()
  const [queries, setQueries] = useState([])
  const [loading, setLoading] = useState(true)
  const [newQuery, setNewQuery] = useState('')
  const [attachment, setAttachment] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [expanded, setExpanded] = useState(null)

  const uploadAttachment = async (file) => {
    if (!user?.id || !file) return null
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `doctor-queries/${user.id}/${Date.now()}-${safeName}`
    const { error } = await supabase.storage.from('dental-reports').upload(path, file)
    if (error) throw error
    const { data } = supabase.storage.from('dental-reports').getPublicUrl(path)
    return { name: file.name, url: data?.publicUrl, path }
  }

  const handlePickAttachment = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Max file size is 10MB')
      e.target.value = ''
      return
    }
    setUploading(true)
    try {
      const uploaded = await uploadAttachment(file)
      if (!uploaded?.url) throw new Error('No file URL returned')
      setAttachment(uploaded)
      toast.success('File attached')
    } catch (err) {
      console.error(err)
      toast.error('Failed to upload file')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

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
    if ((!newQuery.trim() && !attachment) || !user || uploading) return
    setSubmitting(true)
    try {
      const queryText = withAttachment(newQuery.trim(), attachment)
      const { data, error } = await supabase
        .from('patient_queries')
        .insert([{
          patient_id: user.id,
          question: queryText,
          status: 'pending',
          current_level: 'senior_resident'
        }])
        .select('*')
        .single()

      if (error) throw error

      setQueries(prev => [data, ...prev])
      setNewQuery('')
      setAttachment(null)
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
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded font-medium">Senior Resident</span>
          <ArrowRight className="w-3 h-3" />
          <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded font-medium">HOD</span>
        </div>
      </div>

      {/* New Query */}
      <div className="card p-6">
        <h3 className="font-semibold text-text mb-3">Ask a New Question</h3>
        <input
          id="patient-query-file"
          type="file"
          className="hidden"
          onChange={handlePickAttachment}
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
        />
        <div className="flex gap-3">
          <textarea value={newQuery} onChange={e => setNewQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) handleSubmit() }}
            className="input flex-1 min-h-[80px]" placeholder="Describe your concern or question... (Ctrl+Enter to submit)" />
        </div>
        {attachment && (
          <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-surface-alt px-2 py-1 text-xs text-text-secondary">
            <FileText className="w-3.5 h-3.5" />
            <span className="max-w-[240px] truncate">{attachment.name}</span>
            <button onClick={() => setAttachment(null)} className="hover:text-danger" title="Remove attachment">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {uploading && <p className="text-xs text-text-muted mt-2">Uploading attachment...</p>}
        <div className="flex justify-end mt-3">
          <label htmlFor="patient-query-file" className="btn btn-secondary mr-2 cursor-pointer">
            <Paperclip className="w-4 h-4" /> Attach File
          </label>
          <button onClick={handleSubmit} disabled={(!newQuery.trim() && !attachment) || submitting || uploading} className="btn btn-primary">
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
                {(() => {
                  const parsed = parseAttachmentFromQuestion(q.question)
                  return (
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-text text-sm">{parsed.text}</p>
                      {parsed.attachment?.url && (
                        <a
                          href={parsed.attachment.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs bg-surface-alt text-primary hover:bg-gray-100"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {parsed.attachment.name}
                        </a>
                      )}
                        <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {q.created_at?.split('T')[0] || new Date().toISOString().split('T')[0]}</span>
                            {q.current_level && <span>Assigned: {q.current_level.replace(/_/g, ' ')}</span>}
                          </div>
                    </div>
                  </div>
                  <span className={`badge ${q.status === 'answered' ? 'badge-completed' : 'badge-pending'}`}>
                    {q.status === 'answered' ? 'Answered' : 'Pending'}
                  </span>
                </div>
                  )
                })()}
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

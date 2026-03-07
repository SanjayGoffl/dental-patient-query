import { useState, useEffect } from 'react'
import { ScanSearch, Upload, CheckCircle, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import Modal from '../../components/shared/Modal'
import toast from 'react-hot-toast'

export default function RadiologyQueue() {
  const [investigations, setInvestigations] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedInv, setSelectedInv] = useState(null)

  const load = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('investigations')
      .select('*')
      .order('created_at', { ascending: false })
    setInvestigations(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleStart = async (id) => {
    await supabase.from('investigations').update({ status: 'in_progress' }).eq('id', id)
    setInvestigations(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'in_progress' } : inv))
    toast.success('Investigation started')
  }

  const handleComplete = async (id) => {
    await supabase.from('investigations').update({ status: 'completed' }).eq('id', id)
    setInvestigations(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'completed' } : inv))
    toast.success('Report uploaded and sent to requesting doctor')
    setSelectedInv(null)
  }

  const statusBadge = (status) => {
    const map = { requested: 'badge-pending', in_progress: 'badge-treatment', completed: 'badge-completed' }
    const labels = { requested: 'Requested', in_progress: 'In Progress', completed: 'Completed' }
    return <span className={`badge ${map[status] || 'badge-draft'}`}>{labels[status] || status}</span>
  }

  const pending = investigations.filter(i => i.status !== 'completed')
  const completed = investigations.filter(i => i.status === 'completed')

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><ScanSearch className="w-6 h-6" /> Radiology Queue</h1>
          <p className="page-subtitle">{pending.length} pending imaging requests</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading...</div>}

      {/* Pending Requests */}
      {!loading && (
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-text">Pending Requests</h3>
          </div>
          {pending.length > 0 ? (
            <div className="divide-y divide-border">
              {pending.map(inv => (
                <div key={inv.id} className="p-5 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    inv.urgency === 'Urgent' ? 'bg-danger/10' : 'bg-primary/10'
                  }`}>
                    <ScanSearch className={`w-5 h-5 ${inv.urgency === 'Urgent' ? 'text-danger' : 'text-primary'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-text">{inv.patient_name}</span>
                      <span className="badge badge-review">{inv.type}</span>
                      {inv.urgency === 'Urgent' && <span className="badge badge-rejected">Urgent</span>}
                    </div>
                    <div className="text-xs text-text-muted mt-1">
                      Tooth: {inv.tooth || 'N/A'} | Indication: {inv.indication} | By: {inv.requested_by}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {statusBadge(inv.status)}
                    {inv.status === 'requested' && (
                      <button onClick={() => handleStart(inv.id)} className="btn btn-primary btn-sm">Start</button>
                    )}
                    {inv.status === 'in_progress' && (
                      <button onClick={() => setSelectedInv(inv)} className="btn btn-success btn-sm">
                        <Upload className="w-3.5 h-3.5" /> Upload Report
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <CheckCircle className="w-12 h-12 text-success mx-auto mb-3" />
              <p className="text-text-secondary">All requests completed</p>
            </div>
          )}
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-text">Completed Reports</h3>
          </div>
          <div className="divide-y divide-border">
            {completed.map(inv => (
              <div key={inv.id} className="p-5 flex items-center gap-4">
                <CheckCircle className="w-5 h-5 text-success" />
                <div className="flex-1">
                  <span className="font-medium text-sm">{inv.patient_name}</span>
                  <span className="text-sm text-text-secondary ml-2">- {inv.type}</span>
                </div>
                {statusBadge(inv.status)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={!!selectedInv} onClose={() => setSelectedInv(null)} title="Upload Report">
        {selectedInv && (
          <div className="space-y-4">
            <div className="text-sm">
              <p><span className="text-text-secondary">Patient:</span> {selectedInv.patient_name}</p>
              <p><span className="text-text-secondary">Type:</span> {selectedInv.type}</p>
              <p><span className="text-text-secondary">Indication:</span> {selectedInv.indication}</p>
            </div>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors">
              <Upload className="w-8 h-8 text-text-muted mx-auto mb-2" />
              <p className="text-sm text-text-secondary">Click to upload report image/PDF</p>
            </div>
            <div>
              <label className="label">Findings</label>
              <textarea className="input min-h-[80px]" placeholder="Radiographic findings..." />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setSelectedInv(null)} className="btn btn-secondary">Cancel</button>
              <button onClick={() => handleComplete(selectedInv.id)} className="btn btn-success">
                <CheckCircle className="w-4 h-4" /> Complete & Send
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

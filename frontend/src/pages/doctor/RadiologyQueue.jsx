import { useState, useEffect, useRef } from 'react'
import { ScanSearch, Upload, CheckCircle, RefreshCw, FileText, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import Modal from '../../components/shared/Modal'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const BUCKET = 'dental-reports'

export default function RadiologyQueue() {
  const { user } = useAuthStore()
  const [investigations, setInvestigations] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedInv, setSelectedInv] = useState(null)
  const [file, setFile] = useState(null)
  const [findings, setFindings] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef()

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

  const openUploadModal = (inv) => {
    setSelectedInv(inv)
    setFile(null)
    setFindings('')
  }

  const handleComplete = async () => {
    if (!file) { toast.error('Please select a file to upload'); return }
    setUploading(true)

    try {
      // 1. Upload file to Supabase Storage
      const ext = file.name.split('.').pop()
      const filePath = `radiology/${selectedInv.id}_${Date.now()}.${ext}`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      // 2. Get public URL
      const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(filePath)

      // 3. Mark investigation as completed
      await supabase.from('investigations').update({
        status: 'completed',
        findings: findings || null,
        report_file_url: publicUrl,
        completed_at: new Date().toISOString(),
      }).eq('id', selectedInv.id)

      // 4. Save to patient_reports — link via patient email if available
      // Try to find portal patient by email
      let portalPatientId = null
      if (selectedInv.patient_id) {
        // investigations.patient_id references patients table
        const { data: pat } = await supabase
          .from('patients')
          .select('email')
          .eq('id', selectedInv.patient_id)
          .single()

        if (pat?.email) {
          // Look up in profiles table (portal auth account)
          const { data: portalProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', pat.email)
            .eq('role', 'patient')
            .single()
          portalPatientId = portalProfile?.id
        }
      }

      if (portalPatientId) {
        await supabase.from('patient_reports').insert({
          patient_id: portalPatientId,
          file_name: `${selectedInv.type} — ${selectedInv.patient_name} (${new Date().toLocaleDateString('en-IN')})`,
          file_url: publicUrl,
          file_type: ext,
          category: 'radiology',
          notes: findings || null,
        })
        toast.success('Report uploaded — patient and doctor can now view it')
      } else {
        toast.success('Report uploaded and investigation marked complete')
      }

      setInvestigations(prev => prev.map(inv =>
        inv.id === selectedInv.id ? { ...inv, status: 'completed' } : inv
      ))
      setSelectedInv(null)
      setFile(null)
      setFindings('')
    } catch (err) {
      toast.error('Upload failed: ' + (err.message || 'Unknown error'))
    }
    setUploading(false)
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
                      Tooth: {inv.tooth || 'N/A'} | Indication: {inv.indication} | By: {inv.requested_by_name || 'Doctor'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {statusBadge(inv.status)}
                    {inv.status === 'requested' && (
                      <button onClick={() => handleStart(inv.id)} className="btn btn-primary btn-sm">Start</button>
                    )}
                    {inv.status === 'in_progress' && (
                      <button onClick={() => openUploadModal(inv)} className="btn btn-success btn-sm">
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
                   <span className="text-sm text-text-secondary ml-2">— {inv.type}</span>
                   {inv.findings && <div className="text-xs text-text-muted mt-0.5">{inv.findings}</div>}
                   {inv.report_file_url && (
                     <a href={inv.report_file_url} target="_blank" rel="noopener noreferrer"
                       className="text-xs text-primary underline mt-0.5 block">View Report</a>
                   )}
                 </div>
                {statusBadge(inv.status)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={!!selectedInv} onClose={() => setSelectedInv(null)} title="Upload Radiology Report">
        {selectedInv && (
          <div className="space-y-4">
            <div className="p-3 bg-surface-alt rounded-xl text-sm space-y-1">
              <p><span className="text-text-secondary">Patient:</span> <strong>{selectedInv.patient_name}</strong></p>
              <p><span className="text-text-secondary">Type:</span> {selectedInv.type}</p>
              <p><span className="text-text-secondary">Indication:</span> {selectedInv.indication}</p>
              {selectedInv.tooth && <p><span className="text-text-secondary">Tooth:</span> {selectedInv.tooth}</p>}
            </div>

            {/* File input */}
            <div>
              <label className="label">Report File (image or PDF) *</label>
              <div
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  file ? 'border-success bg-success/5' : 'border-border hover:border-primary/50'
                }`}
              >
                {file ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="w-6 h-6 text-success" />
                    <div className="text-left">
                      <div className="text-sm font-medium text-text">{file.name}</div>
                      <div className="text-xs text-text-muted">{(file.size / 1024).toFixed(1)} KB</div>
                    </div>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setFile(null) }}
                      className="ml-2 p-1 rounded-lg hover:bg-gray-100"
                    >
                      <X className="w-4 h-4 text-text-muted" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-text-muted mx-auto mb-2" />
                    <p className="text-sm text-text-secondary">Click to select report file</p>
                    <p className="text-xs text-text-muted mt-1">JPEG, PNG, PDF accepted</p>
                  </>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={e => setFile(e.target.files?.[0] || null)}
              />
            </div>

            <div>
              <label className="label">Radiographic Findings</label>
              <textarea
                value={findings}
                onChange={e => setFindings(e.target.value)}
                className="input min-h-[80px]"
                placeholder="Describe radiographic findings..."
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setSelectedInv(null)} className="btn btn-secondary">Cancel</button>
              <button
                onClick={handleComplete}
                disabled={uploading || !file}
                className="btn btn-success flex items-center gap-2"
              >
                {uploading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" /> Complete & Upload
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

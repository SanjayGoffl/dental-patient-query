import { useState, useEffect } from 'react'
import { ClipboardCheck, Check, X, Eye, RefreshCw, Calendar } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import Modal from '../../components/shared/Modal'
import toast from 'react-hot-toast'

export default function Approvals() {
  const { user } = useAuthStore()
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewApproval, setViewApproval] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(null)
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('approval_queue')
        .select('*')
        .order('created_at', { ascending: false })
      setApprovals(data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // When a staff member approves an appointment request:
  // 1. Mark approval_queue row as approved
  // 2. If linked to an appointments row, set its status to 'scheduled'
  // 3. Create a notification for the patient
  const handleApprove = async (a) => {
    setActing(true)
    try {
      // Update approval queue status
      const { error: aqErr } = await supabase
        .from('approval_queue')
        .update({ status: 'approved' })
        .eq('id', a.id)
      if (aqErr) throw aqErr

      // If this is an appointment request, update the appointments table
      if (a.appointment_id) {
        const { error: apptErr } = await supabase
          .from('appointments')
          .update({
            status: 'scheduled',
            doctor_name: user?.name || 'Staff',
            notes: `Approved by ${user?.name || 'staff'} on ${new Date().toLocaleDateString()}`,
          })
          .eq('id', a.appointment_id)
        if (apptErr) console.warn('appointments update warn:', apptErr.message)

        // Get the patient_id from the appointment to send a notification
        const { data: apptRow } = await supabase
          .from('appointments')
          .select('patient_id, appointment_date, appointment_time, department')
          .eq('id', a.appointment_id)
          .single()

        if (apptRow?.patient_id) {
          await supabase.from('notifications').insert({
            patient_id: apptRow.patient_id,
            title: 'Appointment Confirmed',
            message: `Your appointment request for ${apptRow.department} on ${apptRow.appointment_date} at ${apptRow.appointment_time} has been approved.`,
            type: 'appointment',
            is_read: false,
          })
        }
      }

      toast.success('Approved successfully')
      setApprovals(prev => prev.map(x => x.id === a.id ? { ...x, status: 'approved' } : x))
      setViewApproval(null)
    } catch (err) {
      toast.error('Failed to approve: ' + err.message)
    } finally {
      setActing(false)
    }
  }

  // When rejected:
  // 1. Mark approval_queue as rejected
  // 2. Set appointments.status to 'cancelled' with reason
  // 3. Notify patient
  const handleReject = async (a) => {
    if (!rejectReason.trim()) { toast.error('Please provide a reason'); return }
    setActing(true)
    try {
      const { error: aqErr } = await supabase
        .from('approval_queue')
        .update({ status: 'rejected', notes: (a.notes ? a.notes + '\n\nRejection reason: ' : 'Rejection reason: ') + rejectReason })
        .eq('id', a.id)
      if (aqErr) throw aqErr

      if (a.appointment_id) {
        const { error: apptErr } = await supabase
          .from('appointments')
          .update({
            status: 'cancelled',
            rejection_reason: rejectReason,
          })
          .eq('id', a.appointment_id)
        if (apptErr) console.warn('appointments update warn:', apptErr.message)

        const { data: apptRow } = await supabase
          .from('appointments')
          .select('patient_id, appointment_date, appointment_time, department')
          .eq('id', a.appointment_id)
          .single()

        if (apptRow?.patient_id) {
          await supabase.from('notifications').insert({
            patient_id: apptRow.patient_id,
            title: 'Appointment Not Approved',
            message: `Your appointment request for ${apptRow.department} on ${apptRow.appointment_date} could not be confirmed. Reason: ${rejectReason}`,
            type: 'appointment',
            is_read: false,
          })
        }
      }

      toast.success('Rejected with feedback')
      setApprovals(prev => prev.map(x => x.id === a.id ? { ...x, status: 'rejected' } : x))
      setShowReject(null)
      setRejectReason('')
    } catch (err) {
      toast.error('Failed to reject: ' + err.message)
    } finally {
      setActing(false)
    }
  }

  const pending = approvals.filter(a => a.status === 'pending')
  const resolved = approvals.filter(a => a.status !== 'pending')

  const isApptRequest = (a) => a.approval_type === 'Appointment Request'

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6" /> Approvals
          </h1>
          <p className="page-subtitle">{pending.length} pending approval{pending.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading approvals...</div>}

      {/* Pending Section */}
      {!loading && pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-text-muted">Pending Review</h3>
          {pending.map(a => (
            <div key={a.id} className="card p-5 border-l-4 border-warning">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {isApptRequest(a) && (
                      <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                        <Calendar className="w-3 h-3" /> Appointment Request
                      </span>
                    )}
                    <span className="font-semibold text-text">{a.patient_name}</span>
                    {a.uhid && <span className="text-xs font-mono text-text-muted">{a.uhid}</span>}
                    <span className={`badge ${a.priority === 'urgent' ? 'badge-rejected' : 'badge-draft'}`}>
                      {a.priority || 'Normal'}
                    </span>
                  </div>

                  {a.notes && (
                    <p className="text-sm text-text-secondary whitespace-pre-line line-clamp-3">{a.notes}</p>
                  )}

                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-text-muted">
                    {a.approval_type && <span>Type: <span className="font-medium text-text-secondary">{a.approval_type}</span></span>}
                    {a.submitted_by_name && <span>From: <span className="font-medium text-text-secondary">{a.submitted_by_name}</span></span>}
                    <span>{new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex gap-2 shrink-0">
                  <button onClick={() => setViewApproval(a)} className="btn btn-secondary btn-sm">
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleApprove(a)}
                    disabled={acting}
                    className="btn btn-success btn-sm"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => { setShowReject(a); setRejectReason('') }}
                    disabled={acting}
                    className="btn btn-danger btn-sm"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && pending.length === 0 && (
        <div className="card p-12 text-center">
          <Check className="w-12 h-12 text-success mx-auto mb-3" />
          <p className="text-text-secondary font-medium">All caught up!</p>
          <p className="text-sm text-text-muted">No pending approvals</p>
        </div>
      )}

      {/* Resolved Section */}
      {resolved.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-text-muted">Resolved</h3>
          {resolved.map(a => (
            <div key={a.id} className={`card p-4 border-l-4 ${a.status === 'approved' ? 'border-success' : 'border-danger'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    {isApptRequest(a) && <Calendar className="w-3.5 h-3.5 text-text-muted" />}
                    <span className="font-medium text-text text-sm">{a.patient_name}</span>
                    <span className="text-xs text-text-muted">— {a.approval_type}</span>
                  </div>
                  <p className="text-xs text-text-muted mt-0.5">{new Date(a.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`badge ${a.status === 'approved' ? 'badge-completed' : 'badge-rejected'}`}>
                  {a.status === 'approved' ? 'Approved' : 'Rejected'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Detail Modal */}
      <Modal open={!!viewApproval} onClose={() => setViewApproval(null)} title="Review Details" size="lg">
        {viewApproval && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-text-secondary">Patient:</span> <span className="font-medium ml-1">{viewApproval.patient_name}</span></div>
              {viewApproval.uhid && <div><span className="text-text-secondary">UHID:</span> <span className="font-medium ml-1">{viewApproval.uhid}</span></div>}
              <div><span className="text-text-secondary">Type:</span> <span className="font-medium ml-1">{viewApproval.approval_type}</span></div>
              <div><span className="text-text-secondary">Priority:</span> <span className="font-medium ml-1">{viewApproval.priority || 'Normal'}</span></div>
              {viewApproval.submitted_by_name && (
                <div><span className="text-text-secondary">Submitted By:</span> <span className="font-medium ml-1">{viewApproval.submitted_by_name}</span></div>
              )}
              <div><span className="text-text-secondary">Date:</span> <span className="font-medium ml-1">{new Date(viewApproval.created_at).toLocaleDateString()}</span></div>
            </div>
            {viewApproval.notes && (
              <div>
                <h3 className="font-semibold text-text mb-2 text-sm">Details</h3>
                <div className="bg-surface-alt rounded-lg p-4 text-sm whitespace-pre-line">{viewApproval.notes}</div>
              </div>
            )}
            <div className="flex gap-3 justify-end pt-2">
              <button onClick={() => { setShowReject(viewApproval); setViewApproval(null) }} className="btn btn-danger">
                <X className="w-4 h-4" /> Reject
              </button>
              <button onClick={() => handleApprove(viewApproval)} disabled={acting} className="btn btn-success">
                <Check className="w-4 h-4" /> Approve
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal open={!!showReject} onClose={() => setShowReject(null)} title="Reject — Provide Reason">
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Rejecting request from <span className="font-medium text-text">{showReject?.patient_name}</span>.
            The patient will be notified with your reason.
          </p>
          <div>
            <label className="label">Reason for Rejection *</label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              className="input min-h-[100px]"
              placeholder="e.g. The requested date is fully booked. Please choose another date..."
            />
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={() => setShowReject(null)} className="btn btn-secondary">Cancel</button>
            <button
              onClick={() => handleReject(showReject)}
              disabled={acting || !rejectReason.trim()}
              className="btn btn-danger"
            >
              {acting ? 'Rejecting...' : <><X className="w-4 h-4" /> Confirm Reject</>}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

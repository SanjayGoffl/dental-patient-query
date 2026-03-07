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
        .from('approvals')
        .select('*')
        .order('created_at', { ascending: false })

      const normalizedApprovals = (data || []).map(a => {
        if (a.appointment_id) return a
        const raw = a.summary || a.notes || ''
        const match = raw.match(/Appointment ID:\s*([a-f0-9-]+)/i)
        return match ? { ...a, appointment_id: match[1] } : a
      })

      // Fallback source: pending patient appointments
      // (needed when approvals table insert is blocked by RLS/missing columns)
      const { data: pendingAppts } = await supabase
        .from('appointments')
        .select('id, patient_id, patient_name, department, appointment_date, appointment_time, appointment_type, reason, status, created_at')
        .eq('status', 'pending_approval')
        .order('created_at', { ascending: false })

      const mappedFromAppointments = (pendingAppts || []).map(appt => ({
        id: `appt-${appt.id}`,
        source: 'appointment',
        appointment_id: appt.id,
        patient_id: appt.patient_id,
        patient_name: appt.patient_name,
        approval_type: 'Appointment Request',
        submitted_by_name: appt.patient_name,
        priority: 'normal',
        status: 'pending',
        summary: [
          `Department: ${appt.department}`,
          `Date: ${appt.appointment_date} at ${appt.appointment_time}`,
          `Type: ${appt.appointment_type || 'Visit'}`,
          appt.reason ? `Reason: ${appt.reason}` : '',
        ].filter(Boolean).join('\n'),
        created_at: appt.created_at,
      }))

      const existingLinkedAppointmentIds = new Set(normalizedApprovals.map(a => a.appointment_id).filter(Boolean))
      const fallbackOnly = mappedFromAppointments.filter(a => !existingLinkedAppointmentIds.has(a.appointment_id))

      setApprovals([...normalizedApprovals, ...fallbackOnly].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)))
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
      // Update approvals row status when the source is approvals table
      if (a.source !== 'appointment') {
        const { error: aqErr } = await supabase
          .from('approvals')
          .update({ status: 'approved', reviewed_by: user?.id || null })
          .eq('id', a.id)
        if (aqErr) throw aqErr
      }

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

        // Get appointment row for downstream sync + notification
        const { data: apptRow } = await supabase
          .from('appointments')
          .select('id, patient_id, patient_name, doctor_name, department, appointment_date, appointment_time, appointment_type, reason')
          .eq('id', a.appointment_id)
          .single()

        // Mirror approved portal appointment into staff_appointments so
        // doctor/op_incharge appointment view can see the same date/time.
        if (apptRow) {
          const syncTag = `[portal_appt:${apptRow.id}]`
          const { data: existingStaffAppt } = await supabase
            .from('staff_appointments')
            .select('id')
            .ilike('notes', `%${syncTag}%`)
            .maybeSingle()

          const staffPayload = {
            patient_id: apptRow.patient_id,
            patient_name: apptRow.patient_name,
            doctor_name: apptRow.doctor_name || user?.name || 'Staff',
            department: apptRow.department,
            appointment_date: apptRow.appointment_date,
            appointment_time: apptRow.appointment_time,
            appointment_type: apptRow.appointment_type || 'New',
            status: 'scheduled',
            notes: `${syncTag} ${apptRow.reason ? `Reason: ${apptRow.reason}` : ''}`.trim(),
          }

          if (existingStaffAppt?.id) {
            await supabase
              .from('staff_appointments')
              .update(staffPayload)
              .eq('id', existingStaffAppt.id)
          } else {
            await supabase
              .from('staff_appointments')
              .insert(staffPayload)
          }
        }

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
      if (a.source !== 'appointment') {
        const { error: aqErr } = await supabase
          .from('approvals')
          .update({ status: 'rejected', feedback: (a.feedback ? a.feedback + '\n\nRejection reason: ' : 'Rejection reason: ') + rejectReason })
          .eq('id', a.id)
        if (aqErr) throw aqErr
      }

      if (a.appointment_id) {
        const { error: apptErr } = await supabase
          .from('appointments')
          .update({
            status: 'cancelled',
            rejection_reason: rejectReason,
          })
          .eq('id', a.appointment_id)
        if (apptErr) console.warn('appointments update warn:', apptErr.message)

        // Keep mirrored staff_appointments in sync on rejection.
        const syncTag = `[portal_appt:${a.appointment_id}]`
        await supabase
          .from('staff_appointments')
          .update({ status: 'cancelled' })
          .ilike('notes', `%${syncTag}%`)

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

                  {(a.summary || a.notes) && (
                    <p className="text-sm text-text-secondary whitespace-pre-line line-clamp-3">{a.summary || a.notes}</p>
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
            {(viewApproval.summary || viewApproval.notes) && (
              <div>
                <h3 className="font-semibold text-text mb-2 text-sm">Details</h3>
                <div className="bg-surface-alt rounded-lg p-4 text-sm whitespace-pre-line">{viewApproval.summary || viewApproval.notes}</div>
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
